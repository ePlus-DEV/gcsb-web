import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs"
import { execFileSync } from "node:child_process"

const manifest = JSON.parse(readFileSync(new URL("./swag-2026-originals.json", import.meta.url), "utf8"))
const target = new URL("../public/images/swag/2026/", import.meta.url)
const seen = new Set()
const downloads = []
const hash = bytes => createHash("sha1").update(bytes).digest("hex")
const valid = (bytes, expected) => /^GIF(?:87a|89a)$/.test(bytes.subarray(0, 6).toString("ascii")) && hash(bytes) === expected
for (const item of manifest) {
  const { id, imageUrl } = item
  if (!/^[a-z0-9-]+$/.test(id) || seen.has(id)) throw new Error("Invalid or duplicate ID: " + id)
  seen.add(id)
  const expected = imageUrl.match(/^https:\/\/d2yds90mtvelsl\.cloudfront\.net\/original\/4X\/(?:[a-f0-9]\/){3}([a-f0-9]{40})\.gif$/)?.[1]
  if (!expected) throw new Error("Invalid original GIF URL: " + id)
  const path = new URL(id + ".gif", target)
  if (existsSync(path) && valid(readFileSync(path), expected)) {
    console.log("Already verified: " + id)
    continue
  }
  const bytes = execFileSync("curl", ["--fail", "--silent", "--show-error", "--location", "--retry", "3", "--max-time", "120", "--max-filesize", "52428800", imageUrl], { maxBuffer: 55 * 1024 * 1024 })
  if (!valid(bytes, expected)) throw new Error("Downloaded GIF does not match forum SHA-1: " + id)
  downloads.push({ path, bytes })
  console.log("Downloaded and verified: " + id + " (" + bytes.length + " bytes)")
}
mkdirSync(target, { recursive: true })
for (const { path, bytes } of downloads) writeFileSync(path, bytes)
console.log("Verified " + seen.size + " originals; updated " + downloads.length + " local files.")
