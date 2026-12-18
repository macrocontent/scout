import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'crypto';
import { describe, it } from 'node:test';
import { readVerifiedOfflineLicense } from './licenseOfflineJwt';

function token(alg: string, payload: Record<string, unknown>, signature = 'not-a-signature'): string {
  const header = Buffer.from(JSON.stringify({ alg, typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.${signature}`;
}

const future = {
  type: 'scout_license',
  tier: 'business',
  max_workers: 999,
  exp: Math.floor(Date.now() / 1000) + 3600,
};

describe('readVerifiedOfflineLicense', () => {
  it('rejects a payload signed by a different RSA key', () => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(future)).toString('base64url');
    const data = `${header}.${body}`;
    const signature = sign('RSA-SHA256', Buffer.from(data), privateKey).toString('base64url');
    assert.equal(readVerifiedOfflineLicense(`${data}.${signature}`), null);
  });

  it('rejects alg none and an expired token', () => {
    assert.equal(readVerifiedOfflineLicense(token('none', future, '')), null);
    assert.equal(
      readVerifiedOfflineLicense(token('RS256', { ...future, exp: Math.floor(Date.now() / 1000) - 10 })),
      null,
    );
  });
});
