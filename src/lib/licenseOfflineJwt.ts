import { createVerify } from 'crypto';
import { SCOUT_LICENSE_JWT_PUBLIC_KEY } from './licenseJwtPublicKey';

export type OfflineLicenseClaims = {
  tier?: string;
  max_workers?: number;
  max_deployments?: number;
};

/**
 * Accept only an RS256 token signed by the platform key baked into this image.
 * A rewritten payload or a token signed by any other key is rejected.
 */
export function readVerifiedOfflineLicense(token: string): OfflineLicenseClaims | null {
  try {
    const parts = token.trim().split('.');
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as { alg?: string };
    if (header.alg !== 'RS256') return null;
    const verifier = createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    if (!verifier.verify(SCOUT_LICENSE_JWT_PUBLIC_KEY, Buffer.from(parts[2], 'base64url'))) return null;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as Record<string, unknown>;
    if (payload.type !== 'scout_license') return null;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) return null;
    return {
      tier: typeof payload.tier === 'string' ? payload.tier : undefined,
      max_workers: typeof payload.max_workers === 'number' ? payload.max_workers : undefined,
      max_deployments: typeof payload.max_deployments === 'number' ? payload.max_deployments : undefined,
    };
  } catch {
    return null;
  }
}
