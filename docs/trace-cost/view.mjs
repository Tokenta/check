import {compare,example,money} from './ledger.mjs'
const el=id=>document.getElementById(id)
const put=(key,value)=>{el(key).textContent=value}
const fmt=n=>n==null?'—':money(n)
const ask='Does our dashboard sum the framework and SDK entries for the same provider request? Could you check one matched pair, confirm that each retry has its own request, and compare the result with the provider usage export for the same period?'
const check='Do the framework and SDK entries use the same units, rate card and billing window? Could you check which entries belong to separate requests and whether any parent amount already includes a child cost?'
let question='',generation=0
function render(){
  generation++
  question=''
  put('copied','')
  el('body').replaceChildren()
  el('breakdown').hidden=el('evidence').hidden=true
  for(const key of ['total','overlap','actual','gap','count','advice'])put(key,'')
  const raw=el('rows').value
  if(!raw.trim() || raw.trim()==='call,layer,usd'){
    put('result','Add redacted rows to start.')
    return
  }
  let data
  try{data=compare(raw,el('bill').value)}
  catch(e){put('result',e.message);return}
  const {items,paired,conflicts,total,overlap,once,bill,gap}=data
  const n=document.createElement('strong')
  n.textContent=money(once)
  const summary=document.createElement('span')
  summary.textContent=paired+' exact '+(paired===1?'pair':'pairs')+' / '+conflicts+' with different amounts'
  el('result').replaceChildren(n,summary)
  for(const [k,v] of Object.entries({total,overlap,actual:bill,gap}))put(k,fmt(v))
  const variance=gap===null?'Add the comparable provider charge to check the remaining gap.':gap===0n?'The amounts align under these assumptions.':('The estimate is '+money(gap<0n?-gap:gap)+(gap<0n?' below':' above')+' the provider charge.')
  put('advice',conflicts?'Both entries remain in the total for each unequal pair. Resolve those amounts before interpreting the gap.':(paired?'If your dashboard sums both layers, check how it handles the matched calls. ':'No exact matches in these rows. ')+variance)
  put('count',items.length+' call '+(items.length===1?'label':'labels'))
  question=conflicts||!paired?check:ask
  const fragment=document.createDocumentFragment()
  for(const r of items){
    const row=document.createElement('tr')
    for(const value of [r.id,fmt(r.framework),fmt(r.sdk),r.status]){
      const cell=document.createElement('td')
      cell.textContent=value
      row.append(cell)
    }
    fragment.append(row)
  }
  el('body').append(fragment)
  el('breakdown').hidden=el('evidence').hidden=false
}
function preset(load){
  el('rows').value=load?example:''
  el('bill').value=load?'0.30':''
  put('mode',load?'Example':'Your check')
  render()
  if(!load)el('rows').focus()
}
for(const id of ['rows','bill'])el(id).addEventListener('input',()=>{
  if(id==='rows' && el('mode').textContent==='Example')el('bill').value=''
  put('mode','Your check')
  render()
})
el('copy').addEventListener('click',async()=>{
  if(!question)return
  const before=generation
  try{
    await navigator.clipboard.writeText(question)
    if(before===generation)put('copied','Question copied. It contains no amounts or labels.')
  }catch{
    if(before===generation)put('copied',question)
  }
})
el('demo').addEventListener('click',()=>preset(true))
el('clear').addEventListener('click',()=>preset(false))
preset(true)
