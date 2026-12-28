function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

export async function hashPassphrase(
  passphrase: string,
  existingSaltHex?: string
): Promise<{ saltHex: string; hashHex: string }> {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error('Tu navegador o contexto actual no permite cifrado seguro (SHA-256).');
  }
  const saltBytes = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : globalThis.crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bytesToHex(saltBytes);
  const encoder = new TextEncoder();
  const payload = encoder.encode(`${saltHex}:${passphrase}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', payload);
  return {
    saltHex,
    hashHex: bytesToHex(new Uint8Array(digest)),
  };
}

export async function verifyPassphrase(
  passphrase: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  const { hashHex } = await hashPassphrase(passphrase, saltHex);
  return hashHex === expectedHashHex;
}
