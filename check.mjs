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
  if (own(r,"usageMetadata") && own(r,"usage")) fail("Two sets of usage totals in one record.")
  if (own(r,"model") && own(r,"modelVersion") && r.model !== r.modelVersion)
    fail("Two different returned model labels. Confirm your rate card first.")
  const u = r.usageMetadata ?? r.usage ?? r
  if (!object(u)) fail("Expected a usage object.")
  if ([r.service_tier,u.service_tier,u.traffic_type].some(t=>["flex","priority","batch","scale"].includes(String(t).toLowerCase())))
    fail("This service tier requires its own calculation.")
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
  if (chat && (own(u,"input_tokens_details") || ["cache_read_input_tokens","cache_creation_input_tokens","cache_creation"].some(k=>own(u,k))) ||
      separate && own(u,"prompt_tokens_details") || gem && (own(u,"input_tokens_details") || own(u,"prompt_tokens_details")))
    fail("Use the cache fields from a single provider format.")
  if (gem && r.candidates?.some?.(c=>c.content?.parts?.some?.(p=>p.inlineData||p.fileData)) ||
      r.choices?.some?.(c=>c.message?.audio) || r.output?.some?.(o=>o.type==="image_generation_call"))
    fail("Separate media and non-text charges first.")
  if (["prompt_tokens_details","input_tokens_details","completion_tokens_details","output_tokens_details"].some(k=>own(u,k)&&!object(u[k])))
    fail("Token details must be an object.")
  const unsupported = [d.audio_tokens, d.image_tokens, d.video_tokens, o.audio_tokens,
    o.image_tokens, o.video_tokens, u.toolUsePromptTokenCount, ...Object.values(u.server_tool_use ?? {})]
  const tokens = [u.promptTokensDetails, u.candidatesTokensDetails, u.cacheTokensDetails].flat()
  if (!object(d) || !object(o) || unsupported.some(v => v != null && v !== 0) ||
      tokens.some(v => v?.modality && v.modality !== "TEXT") ||
      [r.content, r.output].some(a => Array.isArray(a) &&
        a.some(x => ["server_tool_use","web_search_call","file_search_call","image_generation_call","code_interpreter_call"].includes(x?.type))))
    fail("Separate tools, audio and other non-text charges before comparing.")
  const unknownCache=(obj,allowed)=>Object.keys(obj).some(k=>/cach(?:e|ing)/i.test(k)&&!allowed.includes(k))
  if (unknownCache(u,gem?["cachedContentTokenCount","cacheTokensDetails"]:anthropic?["cache_creation","cache_creation_input_tokens","cache_read_input_tokens"]:chat?["prompt_cache_hit_tokens","prompt_cache_miss_tokens"]:[]) ||
      unknownCache(d,(anthropic||gem)?[]:["cached_tokens","cache_write_tokens","cache_creation_tokens","cache_write_tokens_details"]) ||
      unknownCache(o,[]) || (r.object==="response" && anthropic) || (chat && own(u,"output_tokens_details")) ||
      (!chat && own(u,"completion_tokens_details")) || (own(u,"cache_creation")&&!object(u.cache_creation)))
    fail("Unknown or mixed cache format. Confirm which counts are included in input.")
  if (anthropic && ["cached_tokens","cache_write_tokens","cache_creation_tokens"].some(k => own(d,k)))
    fail("Cache counts mix inclusive and separate formats.")
  const regularOrTotal = count(gem ? u.promptTokenCount : chat ? u.prompt_tokens : u.input_tokens)
  const cached = count(gem ? u.cachedContentTokenCount : anthropic ? u.cache_read_input_tokens :
    d.cached_tokens !== undefined ? d.cached_tokens : u.prompt_cache_hit_tokens, 0)
  const lifetime = d.cache_write_tokens_details
  if (own(d,"cache_write_tokens_details") && (!object(lifetime)||anthropic||gem||
      Object.keys(lifetime).some(k=>!["ttl_30m_tokens","ttl_12h_tokens"].includes(k))))
    fail("Unrecognized cache-write duration.")
  const fast = count(lifetime?.ttl_30m_tokens,0)
  const slow = count(lifetime?.ttl_12h_tokens,0)
  if (fast && slow) fail("Separate cache-write durations before pricing.")
  if (own(d,"cache_write_tokens") && own(d,"cache_creation_tokens") && d.cache_write_tokens!==d.cache_creation_tokens)
    fail("Cache write and creation counts disagree. Check the original usage.")
  const writeCount = own(d,"cache_write_tokens") ? d.cache_write_tokens : d.cache_creation_tokens
  if (lifetime && !Object.keys(lifetime).length && writeCount===undefined)
    fail("Empty cache-write breakdown. Confirm the total.")
  const split = u.cache_creation
  const a = count(split?.ephemeral_1h_input_tokens, 0)
  const b = count(split?.ephemeral_5m_input_tokens, 0)
  if (split && !Object.keys(split).length && u.cache_creation_input_tokens===undefined)
    fail("Empty cache-write breakdown. Confirm the total.")
  const written = count(anthropic ? u.cache_creation_input_tokens : writeCount, anthropic?a+b:fast+slow)
  if (lifetime && fast+slow!==written) fail("Cache-write subtotals do not add up.")
  let tier=written ? (fast?"30m":slow?"12h":"unspecified") : ""
  const fresh = regularOrTotal - (anthropic ? 0 : cached + written)
  const out = count(gem ? u.candidatesTokenCount : chat ? u.completion_tokens : u.output_tokens) +
    (gem ? count(u.thoughtsTokenCount, 0) : 0)
  if (split != null) {
    if (!object(split) || Object.keys(split).some(k=>!["ephemeral_1h_input_tokens","ephemeral_5m_input_tokens"].includes(k))) fail("Invalid cache-write breakdown.")
    if (a && b) fail("Check the two cache-write durations separately.")
    if (a||b) tier=a?"1h":"5m"
    if (a + b !== written) fail("Confirm the total cache-write count.")
  }
  if (o.reasoning_tokens!==undefined && count(o.reasoning_tokens)>out) fail("Reasoning tokens exceed output.")
  const total = gem ? u.totalTokenCount : u.total_tokens
  if (fresh < 0 || (total !== undefined && count(total) !== fresh + cached + written + out) ||
      (chat && own(u,"prompt_cache_hit_tokens") && count(u.prompt_cache_hit_tokens) !== cached) ||
      (chat && own(u,"prompt_cache_miss_tokens") && count(u.prompt_cache_miss_tokens) !== fresh))
    fail("Token counts disagree. Confirm the cache split and reported total.")
  return {
    tier, usage: {input:fresh, read:cached, write:written, output:out},
    format: gem ? "Gemini" : chat ? "Chat" : anthropic ? "Anthropic" : "Responses",
    model: r.modelVersion ?? r.model ?? ""
  }
}
// Check names after JSON parsing. Duplicate fields are inherently ambiguous.
// Bound nesting and refuse escaped credential field names before any export.
function checkNames(s){
  const keys=[]
  for(let i=0;i<s.length;i++){
    if(s[i]==="{"){if(keys.length>=96)fail("Too many nested objects.");keys.push(new Set());continue}
    if(s[i]==="}"){keys.pop();continue}
    if(s[i]!=='"')continue
    const a=i
    while(++i<s.length){if(s[i]==="\\")i++;else if(s[i]==='"')break}
    let p=i+1;while(p<s.length && /\s/.test(s[p]))p++
    const value=JSON.parse(s.slice(a,i+1))
    if(s[p]!==":" || !keys.length){
      if(/(?:\bsk-[\w-]{15,}|\bBearer\s+[\w.-]{12,}|\bAIza[\w-]{28,})/i.test(value))fail("Remove credentials before comparing.")
      continue
    }
    if(/^(?:api[-_]?key|authorization|x-api-key|access_token|secret|password|private_key|refresh_token|client_secret|x-goog-api-key)$/i.test(value))fail("Remove credentials before comparing.")
    if(keys.at(-1).has(value))fail("Duplicate JSON field. Check the original record.")
    keys.at(-1).add(value)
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
  checkNames(text)
  const list = Array.isArray(entries) ? entries : [entries]
  if (!list.length || list.length > 200) fail("Use 1–200 final responses.")
  const rows = list.map(readUsage)
  if (rows.length > 1 && (rows.some(r => typeof r.model !== "string" || !r.model.trim()) ||
      new Set(rows.map(r => r.model)).size !== 1 || new Set(rows.map(r => r.format)).size !== 1))
    fail("Batches need one format and the same explicit model on every response.")
  const tiers=rows.map(r=>r.tier).filter(Boolean)
  if (new Set(tiers).size>1 || (tiers.length>1 && tiers.includes("unspecified")))
    fail("Confirm all cache writes use the same duration.")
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
// Calculate which whole number of cache reads would match the charge.
// Inputs are integer trillionths of USD, so we never round a fractional match.
function eligibility(reads, all, full, bill) {
  if (!reads || full===null || bill===null || full===all) return null
  const n = BigInt(reads)
  const base = {hypothesisOnly:true,reportedReads:reads}
  if ((bill<full && bill<all) || (bill>full && bill>all)) {
    const direction = bill>full ? "above" : "below"
    return {...base, kind:"outside",direction,
      note:"The charge is "+direction+" both estimates. Changing cache eligibility alone cannot explain it."}
  }
  const delta=full-all, steps=(full-bill)*n
  const low=Number(steps/delta)
  const text=v=>v.toLocaleString("en-US")
  if (steps%delta!==0n) return {...base, kind:"between",low,high:low+1,
    note:"The charge falls between "+text(low)+" and "+text(low+1)+" eligible reads. Check rounding on the bill."}
  return {...base,kind:"exact",eligibleReads:low,
    note:"Pricing "+text(low)+" of "+text(reads)+" reads at the cache rate would match this charge. Confirm eligibility with the provider."}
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
    fullRateReadsUSD:other === null ? null : usd(other), next:question,
    cacheScenario:eligibility(reads,estimate,other,billed)}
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
  const used=new Set()
  while (args.length) {
    const k = args.shift()
    if (used.has(k)) fail("Duplicate argument. Specify each rate or flag only once.")
    used.add(k)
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
  console.log("\n" + result.next)
  if (result.cacheScenario) console.log("Hypothesis: " + result.cacheScenario.note)
  console.log()
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(process.argv.slice(2)) }
  catch (e) { console.error("Tokenta · " + e.message); process.exitCode = 2 }
}
