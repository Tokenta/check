"use strict"
const one=s=>document.querySelector(s)
const query=new URL(location.href).searchParams
const zh=query.get("lang")==="zh"
const source=["video","qr","github","linkedin","x"].includes(query.get("utm_source")) ? query.get("utm_source") : "github"
const lang=one(".lang")
lang.href="?lang="+(zh?"en":"zh")+"&utm_source="+source
for(const link of document.querySelectorAll("[data-web]")){
 const params=new URL(link.href)
 params.searchParams.set("utm_source",source)
 if(zh)params.searchParams.set("lang","zh")
 link.href=params.toString()
}
if(zh){
 document.documentElement.lang="zh-Hans"
 document.title="Tokenta Check · 复算 API 缓存费用"
 lang.textContent="English"
 lang.lang="en"
 lang.setAttribute("aria-label","English")
 one(".intro h1").innerHTML="同一次调用，<br>两种<span>价格。</span>"
 one(".intro .primary").innerHTML='检查我的响应 <span aria-hidden="true">↗</span>'
 const strings=[
  [".skip","跳到示例"],[".hide","运行示例"],[".intro .lead","命中的缓存是否按缓存价计费？输入你的实际单价，在本地复算一条 API 响应的费用。"],
  [".secondary","试用示例"],[".safety span","浏览器内免费使用，无需 API 密钥。"],[".chip span","缓存 token"],[".amount span","示例估算"],
  ["#example h2","缓存单价如何影响账单？"],["#example .lead","这笔示例包含 10,000 个输入 token，其中 8,000 个命中缓存，另外还有 500 个输出 token。切换折扣，对比两种计价结果。"],
  [".aside","单价均为虚构示例，单位是每百万 token 的美元价格。能否享受折扣取决于你和服务商的约定。"],["#example .link","打开完整示例报告 ↗"],["h3","示例账单"],
  ["#switch span","缓存折扣"],["th:first-child","类别"],["th:nth-child(2)","用量 × 单价"],["th:last-child","美元"],["tbody tr:first-child td:first-child","普通输入"],
  ["tbody tr:nth-child(2) td:first-child","缓存读取"],["tbody tr:last-child td:first-child","输出"],[".cost span","预估总价"],
  [".offline h2","离线检查下一笔调用。"],[".offline .lead","将 HTML 文件保存到本机，双击即可打开。也可用 Node.js 脚本读取脱敏用量文件。"],
  [".offline .primary","下载英文离线工具 ↓"],[".offline .link","所有版本 ↗"],["#copy","复制命令"],
  [".reading h2","如何解读这笔费用"],["#docs","使用说明 ↗"],["footer nav a:last-child","反馈问题 ↗"],
  [".movie .play","观看 40 秒英文演示"],[".movie .link","查看示例 ↓"],[".movie h2","从一条响应，到一个值得核实的问题。"]
 ]
 for(const [selector,s] of strings){const e=one(selector);if(e)e.textContent=s}
 one("#docs").href="https://github.com/Tokenta/check/blob/main/docs/zh.md"
 const notes=[
  ["为什么同一笔调用可能有两个价格？","若全部输入按每百万 2 美元计价，输入费用为 0.020 美元，输出另计 0.004 美元。若缓存读取单价为每百万 0.50 美元，输入合计 0.008 美元，输出费用不变。应向服务商核实折扣条款、适用数量、舍入规则和附加费用。"],
  ["能检查哪些记录？","使用 OpenAI Chat、Responses、Anthropic Messages 或 Gemini 的最终用量。多条文本记录需要同一格式、同一模型和同一计价时段。请拆分不同阶梯、工具和多模态费用。"],
  ["能让数据留在本地吗？","能。先去掉密钥和个人信息。离线版不发起网络请求，网页版也在设备内处理响应。网页版会汇总不含响应内容的操作次数，可在隐私设置中关闭。"],
  ["本地 AI 可以帮我做什么？","完整网页版使用两个小型本地分类器识别疑似错误消息，并将你的问题匹配到报告内的解释。费用由独立公式计算。单看模型标识无法确认真实上游模型。"]
 ]
 document.querySelectorAll(".reading details").forEach((d,i)=>{
  d.querySelector("summary").textContent=notes[i][0]
  d.querySelector("p").textContent=notes[i][1]
 })
}
let applied=true
one("#switch").onclick=()=>{
 applied=!applied
 one("#switch").setAttribute("aria-checked",String(applied))
 one("#cache").textContent=applied?"$0.004":"$0.016"
 one("#rate").textContent=applied?"8,000 × $0.50":"8,000 × $2"
 one("#total").textContent=applied?"$0.012":"$0.024"
}
one("#copy").onclick=async()=>{
 try{await navigator.clipboard.writeText(one("#commands").textContent)
 one("#copy").textContent=zh?"已复制":"Copied"}
 catch{
 const r=new Range()
 r.selectNodeContents(one("#commands"))
 const s=getSelection()
 s.removeAllRanges()
 s.addRange(r)
 one("#copy").textContent=zh?"已选中，请复制":"Selected · copy now"
 }
 setTimeout(()=>one("#copy").textContent=zh?"复制命令":"Copy commands",2400)
}

const film=one("#film")
if (zh) {
 one("#filmName").textContent="Tokenta · 同一次调用，两种价格"
 one(".exit").setAttribute("aria-label","关闭")
 one(".movie .link").textContent="试用示例 ↓"
} else one(".movie .link").textContent="Try the example ↓"
const video=film.querySelector("video")
one(".watch").onclick=()=>{
 film.showModal()
 video.play().catch(()=>{})
}
film.addEventListener("close",()=>{video.pause()})
film.addEventListener("click",e=>{
 if(e.target!==film)return
 const r=film.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)film.close()
})
one("#film .link").onclick=()=>film.close()
one(".exit").onclick=()=>film.close()

if(zh)one("#hd").setAttribute("aria-label","新标签页中打开 1080p 高清演示")
one("#hd").addEventListener("click",()=>video.pause())
