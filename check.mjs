#!/usr/bin/env node
// Tokenta • Local token bill calculator. Node 20+, no installation or network.
// The browser edition uses the same declarations up to the end marker below.
const demo = {
  usage: {prompt_tokens: 10000, prompt_tokens_details: {cached_tokens: 8000},
    completion_tokens: 500, total_tokens: 10500}
}
const demoRates = {input: "2", read: "0.50", output: "8", billed: "0.024"}
const fail = message => { throw new Error(message) }
const own = (v, k) => v && Object.hasOwn(v, k)
const object = v => v !== null && typeof v === "object" && !Array.isArray(v)
function count(v, fallback) {
  if (v === undefined && fallback !== undefined) return fallback
  if (!Number.isSafeInteger(v) || v < 0 || v > 1e11)
    fail("Use whole, nonnegative token counts. Both input and output are required.")
  return v
}
function readUsage(entry) {
  if (!object(entry)) fail("Expected one JSON response or usage object per entry.")
  const r = object(entry.response) ? entry.response : entry
  const u = r.usageMetadata ?? r.usage ?? r
  if (!object(u)) fail("Expected a usage object.")
  const gem = own(u, "promptTokenCount")
  const chat = own(u, "prompt_tokens")
  const separate = own(u, "input_tokens")
  if (Number(gem) + Number(chat) + Number(separate) !== 1)
    fail("Use one Chat, Responses, Anthropic or Gemini usage format at a time.")
  if (r.object === "chat.completion.chunk" || own(r, "delta"))
    fail("Use final consolidated counts, not streaming fragments.")
  const anthropic = separate && (r.type === "message" || own(u,"cache_read_input_tokens") || own(u,"cache_creation_input_tokens") || own(u,"cache_creation"))
  const d = (chat ? u.prompt_tokens_details : u.input_tokens_details) ?? {}
  const o = (chat ? u.completion_tokens_details : u.output_tokens_details) ?? {}
  const unsupported = [d.audio_tokens, d.image_tokens, d.video_tokens, o.audio_tokens,
    o.image_tokens, o.video_tokens, u.toolUsePromptTokenCount, ...Object.values(u.server_tool_use ?? {})]
  const tokens = [u.promptTokensDetails, u.candidatesTokensDetails, u.cacheTokensDetails].flat()
  if (!object(d) || !object(o) || unsupported.some(v => v != null && v !== 0) ||
      tokens.some(v => v?.modality && v.modality !== "TEXT") ||
      [r.content, r.output].some(a => Array.isArray(a) &&
        a.some(x => ["server_tool_use","web_search_call","file_search_call","image_generation_call","code_interpreter_call"].includes(x?.type))))
    fail("Separate tools, audio and other non-text charges before comparing.")
  if (anthropic && ["cached_tokens","cache_write_tokens"].some(k => own(d,k)))
    fail("Cache counts mix inclusive and separate formats.")
  const regularOrTotal = count(gem ? u.promptTokenCount : chat ? u.prompt_tokens : u.input_tokens)
  const cached = count(gem ? u.cachedContentTokenCount : anthropic ? u.cache_read_input_tokens :
    d.cached_tokens !== undefined ? d.cached_tokens : u.prompt_cache_hit_tokens, 0)
  const written = count(anthropic ? u.cache_creation_input_tokens : d.cache_write_tokens, 0)
  const fresh = regularOrTotal - (anthropic ? 0 : cached + written)
  const out = count(gem ? u.candidatesTokenCount : chat ? u.completion_tokens : u.output_tokens) +
    (gem ? count(u.thoughtsTokenCount, 0) : 0)
  const split = u.cache_creation
  if (split != null) {
    if (!object(split)) fail("Invalid cache-write breakdown.")
    const a = count(split.ephemeral_1h_input_tokens, 0)
    const b = count(split.ephemeral_5m_input_tokens, 0)
    if (a && b) fail("Check the two cache-write durations separately.")
    if (a + b !== written) fail("Confirm the total cache-write count.")
  }
  const total = gem ? u.totalTokenCount : u.total_tokens
  if (fresh < 0 || (total !== undefined && count(total) !== fresh + cached + written + out) ||
      (chat && own(u,"prompt_cache_hit_tokens") && count(u.prompt_cache_hit_tokens) !== cached) ||
      (chat && own(u,"prompt_cache_miss_tokens") && count(u.prompt_cache_miss_tokens) !== fresh))
    fail("Token counts disagree. Confirm the cache split and reported total.")
  return {
    usage: {input:fresh, read:cached, write:written, output:out},
    format: gem ? "Gemini" : chat ? "Chat" : anthropic ? "Anthropic" : "Responses",
    model: r.modelVersion ?? r.model ?? ""
  }
}
function parseUsage(text) {
  if (typeof text !== "string" || !text.trim()) fail("Paste a redacted response or usage object first.")
  if (new TextEncoder().encode(text).length > 1048576) fail("File exceeds 1 MiB.")
  if (/["'](?:api[-_]?key|authorization|x-api-key|access_token|secret|password)["']\s*:|(?:\bsk-[\w-]{15,}|\bBearer\s+[\w.-]{12,}|\bAIza[\w-]{28,})/i.test(text))
    fail("Possible credential. Remove secrets before continuing.")
  let entries
  try { entries = JSON.parse(text) }
  catch {
    try { entries = text.trim().split(/\r?\n/).filter(l => l.trim()).map(l => JSON.parse(l)) }
    catch { fail("Invalid JSON or JSONL. Check commas and quotation marks.") }
  }
  const list = Array.isArray(entries) ? entries : [entries]
  if (!list.length || list.length > 200) fail("Use 1–200 final responses.")
  const rows = list.map(readUsage)
  if (rows.length > 1 && (rows.some(r => typeof r.model !== "string" || !r.model.trim()) ||
      new Set(rows.map(r => r.model)).size !== 1 || new Set(rows.map(r => r.format)).size !== 1))
    fail("Batches need one format and the same explicit model on every response.")
  return rows
}
function scaled(value, digits, name) {
  const s = String(value ?? "").trim()
  if (!/^(?:\d{1,8}(?:\.\d*)?|\.\d+)$/.test(s))
    fail("Enter a nonnegative USD amount for " + name + ".")
  const [head, tail=""] = s.split(".")
  if (tail.length > digits) fail("Too many decimals for " + name + ". Maximum " + digits + ".")
  return BigInt((head || "0") + tail.padEnd(digits, "0"))
}
function usd(v) {
  const s = (v < 0n ? -v : v).toString().padStart(13,"0")
  return (v < 0n ? "-" : "") + s.slice(0,-12) + "." + s.slice(-12).replace(/0+$/,"").padEnd(2,"0")
}
function compare(text, rates) {
  const rows = parseUsage(text)
  const lines = []
  let estimate = 0n
  const labels = {input:"Uncached input", read:"Cache reads", write:"Cache writes", output:"Output"}
  for (const key of Object.keys(labels)) {
    const tokens = rows.reduce((n, row) => n + row.usage[key], 0)
    const rate = String(rates[key] ?? "").trim()
    if (!tokens && !rate) continue
    const perM = scaled(rate, 6, labels[key])
    const cost = BigInt(tokens) * perM
    estimate += cost
    if (tokens) lines.push({item:labels[key], tokens, usdPerMillion:rate, usd:usd(cost)})
  }
  const charge = String(rates.billed ?? "").trim()
  const billed = charge ? scaled(charge, 12, "billed amount") : null
  const reads = lines.find(l => l.item === labels.read)?.tokens ?? 0
  const standard = String(rates.input ?? "").trim()
  const other = reads && standard ? estimate +
    BigInt(reads) * (scaled(standard,6,"Uncached input") - scaled(rates.read,6,"Cache reads")) : null
  const delta = billed === null ? null : billed - estimate
  let question = "Can you confirm the rate card, time window and minimum charges?"
  if (billed === null) question = "Add the charge for these same calls to compare."
  else if (delta === 0n) question = "The arithmetic matches these rates. Confirm any separate fees on the invoice."
  else if (other !== null && other === billed)
    question = "The charge matches full-price input. Did the cached rate apply to this usage?"
  return {calls:rows.length, format:rows[0].format, lines, estimateUSD:usd(estimate),
    billedUSD:billed === null ? null : usd(billed), differenceUSD:delta === null ? null : usd(delta),
    fullRateReadsUSD:other === null ? null : usd(other), next:question}
}
// End of shared calculator
import {readFileSync, statSync} from "node:fs"
import {pathToFileURL} from "node:url"
export {compare, demo, demoRates}
function main(args) {
  if (!args.length || args.includes("--help")) {
    console.log([
      "Tokenta Check • Node 20+ • local only",
      "node check.mjs --example [--json]",
      "node check.mjs usage.json --input 2 --read 0.50 --output 8 --billed 0.024 [--json]",
      "Use --write for cache writes. Rates are USD per million tokens.",
      "Use the total billed USD for the same records. Omit --billed for an estimate.",
      "Use a redacted, local JSON or JSONL file. Do not supply credentials."
    ].join("\n"))
    return
  }
  const file = args.shift()
  const rates = file === "--example" ? {...demoRates} : {}
  let json = false
  while (args.length) {
    const k = args.shift()
    if (k === "--json") { json = true; continue }
    if (!["--input","--output","--read","--write","--billed"].includes(k) || !args.length)
      fail("Unknown or incomplete argument. Run node check.mjs --help.")
    rates[k.slice(2)] = args.shift()
  }
  let raw
  if (file === "--example") raw = JSON.stringify(demo)
  else {
    if (file.startsWith("-") || /^[/\\]{2}/.test(file) || !/\.jsonl?$/i.test(file))
      fail("Use a local .json or .jsonl file.")
    try {
      const info = statSync(file)
      if (info.isFile() && info.size <= 1048576) raw = readFileSync(file, "utf8")
    } catch {}
    if (raw === undefined) fail("Cannot read a local JSON file of 1 MiB or less.")
  }
  const result = compare(raw.replace(/^\uFEFF/, ""), rates)
  if (json) return console.log(JSON.stringify(result,null,2))
  console.log("\nTokenta   /   " + (file === "--example" ? "Fictional example" : "Local estimate"))
  for (const line of result.lines)
    console.log(line.item.padEnd(17) + String(line.tokens).padStart(9) + "  ×  $" + line.usdPerMillion + "/M   →   $" + line.usd)
  console.log("\nEstimated USD      " + result.estimateUSD)
  if (result.billedUSD !== null) {
    console.log("Billed USD         " + result.billedUSD)
    console.log("Billed − estimate  " + result.differenceUSD)
  }
  console.log("\n" + result.next + "\n")
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(process.argv.slice(2)) }
  catch (e) { console.error("Tokenta · " + e.message); process.exitCode = 2 }
}
