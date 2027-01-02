import {test} from "node:test"
import assert from "node:assert/strict"
import {spawnSync} from "node:child_process"
import {fileURLToPath} from "node:url"
import {compare, demo, demoRates} from "../check.mjs"
const cli = fileURLToPath(new URL("../check.mjs", import.meta.url))
const run = (obj, rates=demoRates) => compare(JSON.stringify(obj), rates)
const a = {model:"demo", usage:{input_tokens:2000,output_tokens:500,cache_read_input_tokens:8000,cache_creation_input_tokens:0}}
const g = {modelVersion:"demo",usageMetadata:{promptTokenCount:10000,cachedContentTokenCount:8000,candidatesTokenCount:400,thoughtsTokenCount:100,totalTokenCount:10500}}
const r = {model:"demo",usage:{input_tokens:10000,input_tokens_details:{cached_tokens:8000},output_tokens:500}}
const c = {model:"demo",...demo}
for (const [key,data] of Object.entries({Chat:c,Anthropic:a,Responses:r,Gemini:g})) {
  test(key + " reproduces the same cache example",()=>{
    const out=run(data)
    assert.equal(out.format,key)
    assert.equal(out.estimateUSD,"0.012")
    assert.equal(out.billedUSD,"0.024")
    assert.equal(out.differenceUSD,"0.012")
    assert.equal(out.fullRateReadsUSD,"0.024")
    assert.deepEqual(out.lines.map(i=>i.tokens),[2000,8000,500])
    assert.deepEqual(out.lines.map(i=>i.usd),["0.004","0.004","0.004"])
    assert.match(out.next,/cached rate/)
  })
}
test("separate cache writes",()=>{
  const raw={...a.usage,cache_creation_input_tokens:1000,cache_creation:{ephemeral_1h_input_tokens:1000}}
  assert.equal(run(raw,{...demoRates,write:"4"}).estimateUSD,"0.016")
})
test("exact to one trillionth and no insignificant zero loss",()=>{
  const x=run({input_tokens:1,output_tokens:0},{input:".000001",billed:"0"})
  assert.equal(x.estimateUSD,"0.000000000001")
  assert.equal(x.differenceUSD,"-0.000000000001")
  assert.equal(x.billedUSD,"0.00")
})
test("a missing bill is not a zero dollar bill",()=>assert.equal(run(c,{...demoRates,billed:""}).differenceUSD,null))
test("combine JSONL",()=>{
  const x=compare([c,c].map(x=>JSON.stringify(x)).join("\n"),demoRates)
  assert.equal(x.estimateUSD,"0.024")
  assert.equal(x.differenceUSD,"0.00")
})
test("no model, content or identifiers in a saved summary",()=>{
  const x=run({...c, choices:[{message:{content:"private-value"}}],model:"private-model",id:"request-id"})
  assert.doesNotMatch(JSON.stringify(x),/private|request-id/)
})
test("each item must have counts even at zero rates",()=>assert.throws(()=>run({input_tokens:2},{input:"0",output:"0"})))
test("rates for unused items are optional",()=>assert.equal(run({input_tokens:2,output_tokens:0},{input:"0"}).estimateUSD,"0.00"))
test("reference charge can match a lower estimate",()=>assert.equal(run(c,{...demoRates,billed:"0.012"}).differenceUSD,"0.00"))
for (const [label,bad] of Object.entries({
  negative:{input_tokens:-1,output_tokens:2}, decimal:{input_tokens:0.5,output_tokens:2},
  contradictory:{...demo.usage,total_tokens:40}, multiple:[c,{...c,model:"another"}],
  streams:{...c,object:"chat.completion.chunk"},zero:[], null:null, mixed:[a,g],
  unknown:[demo,demo], excess:Array(201).fill(a), suspicious:{...c,authorization:"removed"},
  malformed:{...demo.usage,prompt_tokens_details:"20"},invalid:{...demo.usage,total_tokens:null},
  cache:{...demo.usage,prompt_tokens:1}, audio:{...demo.usage,completion_tokens_details:{audio_tokens:1}},
  mismatch:{...demo.usage,prompt_cache_hit_tokens:100}, image:{...g.usageMetadata,promptTokensDetails:[{modality:"IMAGE"}]},
  duration:{...a.usage,cache_creation_input_tokens:2,cache_creation:{ephemeral_1h_input_tokens:1,ephemeral_5m_input_tokens:1}},
  tools:{...a.usage,server_tool_use:{web_search_requests:1}}, split:{...a.usage,cache_creation:{ephemeral_5m_input_tokens:3}}
})) test("refuse "+label,()=>assert.throws(()=>run(bad)))
for(const b of ["",null,"1e2","0.0000001","-1","12,345"]) test("reject missing or bad read rate "+JSON.stringify(b),()=>assert.throws(()=>run(c,{...demoRates,read:b})))
test("error does not copy content",()=>assert.throws(()=>compare("private-data{",demoRates),e=>!/private-data/.test(e.message)))
test("size limit",()=>assert.throws(()=>compare("[]".padEnd(1048577),demoRates)))
test("CLI errors exit with a nonzero code and no private text",()=>{
  const bad=spawnSync(process.execPath,[cli,"private-name.json"],{encoding:"utf8"})
  assert.equal(bad.status,2)
  assert.doesNotMatch(bad.stderr,/private-name/)
})
test("CLI JSON",()=>{
  const p=spawnSync(process.execPath,[cli,"--example","--json"],{encoding:"utf8"})
  assert.equal(p.status,0)
  assert.deepEqual(JSON.parse(p.stdout),run(c))
})

test("30 minute writes once",()=>{
 const s=run({input_tokens:1000,input_tokens_details:{cache_write_tokens_details:{ttl_30m_tokens:800}},output_tokens:0},{input:"2",write:"3"})
 assert.equal(s.estimateUSD,"0.0028")
})
test("duplicate fields including escaped names",()=>{
 assert.throws(()=>compare('{"input_tokens":2,"input_\\u0074okens":3,"output_tokens":0}',demoRates),/Duplicate/)
})
test("escaped keys",()=>{
 assert.throws(()=>compare('{"input_tokens":2,"api_\\u006bey":"sensitive","output_tokens":0}',demoRates),/credentials/)
})
const life=(a,b)=>({model:"test",usage:{input_tokens:1000,input_tokens_details:{cache_write_tokens_details:{ttl_30m_tokens:a,ttl_12h_tokens:b}},output_tokens:50}})
for(const [name,v] of Object.entries({
 "multiple TTLs":life(2,8),"mixed tier batch":[life(0,900),life(20,0)],
 "unknown tier":{input_tokens:10,output_tokens:1,input_tokens_details:{cache_write_tokens_details:{unknown:2}}},
 "reasoning exceeds output":{input_tokens:10,output_tokens:1,output_tokens_details:{reasoning_tokens:2}},
 "two usage formats":{...c,...g},"model name conflict":{...c,modelVersion:"other"},
 "priority":{...c,service_tier:"priority"},"batch pricing":{...c,service_tier:"batch"},
 "nested null":{...demo.usage,prompt_tokens_details:null},
 "response media":{...c,choices:[{message:{audio:{id:"unpriced"}}}]},
 "two read types":{...c.usage,cache_read_input_tokens:22},
 "two detail fields":{...c.usage,input_tokens_details:{cached_tokens:0}},
 "Gemini image":{...g,candidates:[{content:{parts:[{inlineData:{mimeType:"image/png"}}]}}]}
}))test("decline "+name,()=>assert.throws(()=>run(v,{...demoRates,write:"2.50"})))

const mix=(billed,over={}) => run(demo,{...demoRates,billed,...over}).cacheScenario
test("show one exact hypothesis, without editing reported reads",()=>{
 assert.equal(mix("0.018").eligibleReads,4000)
 assert.equal(mix("0.0179985").eligibleReads,4001)
 assert.equal(mix("0.0179985").reportedReads,8000)
 assert.equal(mix("0.0179985").hypothesisOnly,true)
 assert.equal(mix("0.012").eligibleReads,8000)
 assert.equal(mix("0.024").eligibleReads,0)
})
test("fractional reads keep their adjacent bounds",()=>{
 const x=mix("0.0180001")
 assert.equal(x.kind,"between");assert.equal(x.low,3999);assert.equal(x.high,4000)
})
test("outside the range, equal rates and missing bills",()=>{
 assert.equal(mix(".0300").direction,"above");assert.equal(mix("0").direction,"below")
 assert.equal(mix("0.01",{read:"2"}),null);assert.equal(mix(""),null)
})
test("general solution accounts for expensive cache reads",()=>{
 assert.equal(mix(".032",{read:"4"}).eligibleReads,4000)
 assert.equal(mix(".03200001",{read:"4"}).low,4000)
})
test("smallest USD amount keeps a one-token solution",()=>{
 const raw={input_tokens:1,output_tokens:0,input_tokens_details:{cached_tokens:1}}
 const rates={input:".000001",read:"0",billed:".000000000001"}
 assert.equal(run(raw,rates).cacheScenario.eligibleReads,0)
 assert.equal(run(raw,{...rates,billed:"0"}).cacheScenario.eligibleReads,1)
})
const gw=(values,fmt="responses")=>fmt==="responses"?{object:"response",usage:{input_tokens:10000,output_tokens:500,input_tokens_details:values}}:{usage:{prompt_tokens:10000,completion_tokens:500,prompt_tokens_details:values}}
const rate={input:"2",output:"8",read:"0.5",write:"6",billed:"0.034"}
for(const fmt of ["responses","chat"]){
 for(const values of [{cache_creation_tokens:2500},{cache_write_tokens:2500},{cache_creation_tokens:2500,cache_write_tokens:2500},{cache_creation_tokens:2500,cache_write_tokens_details:{ttl_30m_tokens:2500}}]){
  test(fmt+" cache writes counted once "+JSON.stringify(values),()=>{
   const t=run(gw(values,fmt),rate)
   assert.equal(t.estimateUSD,"0.034");assert.deepEqual(t.lines.map(x=>x.tokens),[7500,2500,500])
  })
 }
 for(const values of [{cache_creation_tokens:2500,cache_write_tokens:0},{cache_creation_tokens:0,cache_write_tokens:2500},{cache_creation_tokens:2500,cache_write_tokens:null},{cache_creation_tokens:"2500"},{cache_creation_tokens:null},{cache_creation_tokens:0.5},{cache_creation_tokens:2500,cache_write_tokens_details:{ttl_12h_tokens:2250}},{cache_creation_tokens:2500,cached_tokens:7900},{cache_creation_input_tokens:80},{cache_write_tokens_details:{}},{cacheCreationTokens:50}])
  test(fmt+" refuse unsafe cache split "+JSON.stringify(values),()=>assert.throws(()=>run(gw(values,fmt),rate)))
}
test("deduce separate writes only from recognized subtotals",()=>{
 const x=run({usage:{input_tokens:7500,output_tokens:500,cache_creation:{ephemeral_1h_input_tokens:2500}}},rate)
 assert.equal(x.estimateUSD,"0.034")
})
test("CLI declines duplicate rates",()=>{
 const p=spawnSync(process.execPath,[cli,"--example","--input","2","--input","3"],{encoding:"utf8"})
 assert.equal(p.status,2);assert.match(p.stderr,/Duplicate/)
})
test("all 8,001 cache eligibility counts round-trip",()=>{
 const raw=JSON.stringify(demo)
 for(let i=0;i<=8000;i++){
  const billed="0."+String(24000000000-1500000*i).padStart(12,"0")
  const r=compare(raw,{...demoRates,billed})
  assert.equal(r.cacheScenario.eligibleReads,i)
  assert.equal(r.estimateUSD,"0.012")
 }
})
