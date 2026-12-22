// PINs are a family convenience lock, not strong security. We still never store them in clear text.
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const randomSalt = () => hex(crypto.getRandomValues(new Uint8Array(8)));

export async function hashPin(pin, salt) {
  const data = enc.encode(`${salt}:${pin}`);
  if (crypto.subtle) return hex(await crypto.subtle.digest('SHA-256', data));
  let h = 5381; for (const b of data) h = ((h << 5) + h + b) | 0; return String(h);
}
export async function makePin(pin) { const salt = randomSalt(); return { salt, hash: await hashPin(pin, salt) }; }
export async function checkPin(pin, rec) { if (!rec) return true; return (await hashPin(pin, rec.salt)) === rec.hash; }
export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-3)}`;
