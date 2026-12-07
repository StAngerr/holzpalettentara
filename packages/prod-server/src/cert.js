// @ts-check
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { generate } from "selfsigned";

/**
 * Self-signed certificate for localhost / 127.0.0.1 / ::1, generated once and
 * reused until a week before it expires. Browsers show a warning for it (proceed
 * once per browser profile); headless Chrome in `measure` ignores it.
 * @param {string} cacheDir
 * @returns {Promise<{ key: string, cert: string }>}
 */
export async function localhostCertificate(cacheDir) {
  const keyFile = path.join(cacheDir, "localhost-key.pem");
  const certFile = path.join(cacheDir, "localhost-cert.pem");
  try {
    const [key, cert] = await Promise.all([fs.readFile(keyFile, "utf8"), fs.readFile(certFile, "utf8")]);
    const validTo = new Date(new crypto.X509Certificate(cert).validTo);
    if (validTo.getTime() - Date.now() > 7 * 86400000) return { key, cert };
  } catch {
    // missing or unreadable → generate a new one
  }

  const pems = await generate([{ name: "commonName", value: "localhost" }], {
    keySize: 2048,
    algorithm: "sha256",
    notAfterDate: new Date(Date.now() + 365 * 86400000),
    extensions: [
      { name: "basicConstraints", cA: false },
      { name: "keyUsage", digitalSignature: true, keyEncipherment: true },
      { name: "extKeyUsage", serverAuth: true },
      {
        name: "subjectAltName",
        altNames: [
          { type: 2, value: "localhost" },
          { type: 7, ip: "127.0.0.1" },
          { type: 7, ip: "::1" },
        ],
      },
    ],
  });
  await fs.mkdir(cacheDir, { recursive: true });
  await Promise.all([fs.writeFile(keyFile, pems.private), fs.writeFile(certFile, pems.cert)]);
  return { key: pems.private, cert: pems.cert };
}
