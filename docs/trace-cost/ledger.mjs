// Count only exact pairs. No prompt text, identifiers or network calls.
export const example = `call,layer,usd
C1,framework,0.18
C1,sdk,0.18
C2,framework,0.12
C2,sdk,0.12
C3,sdk,0.06`
const scale = 1000000000000n
function usd(raw, location) {
  const s = raw.trim()
  if (!/^(0|[1-9][0-9]{0,8})([.][0-9]{1,12})?$/.test(s)) {
    throw Error(location + ' needs a nonnegative USD amount with up to 9 whole digits and 12 decimal places. Use 0 for a known zero.')
  }
  const [whole, fraction=''] = s.split('.')
  return BigInt(whole)*scale+BigInt(fraction.padEnd(12,'0'))
}
export function money(n){
  const a = n < 0n ? -n : n
  const fraction = String(a%scale).padStart(12,'0').replace(/0+$/,'').padEnd(2,'0')
  return (n < 0n ? '−$' : '$')+String(a/scale)+'.'+fraction
}
export function compare(raw,invoice=''){
  if(raw.length>32000) throw Error('Use up to 500 redacted rows. Leave out real IDs, keys and logs.')
  const lines=raw.trim().split(/\r\n?|\n/)
  const header=lines.shift().trim().toLowerCase()
  if(!/^call([,\t])layer\1usd$/.test(header)) throw Error('Start with call,layer,usd. Use commas or tabs and only three columns.')
  if(!lines.length||lines.length>500)throw Error('Enter between 1 and 500 data rows after the header.')
  const calls=new Map()
  let total=0n, paired=0, overlap=0n, conflicts=0
  for(const [i,line] of lines.entries()){
    const fields=line.split(header[4]).map(s=>s.trim())
    const [id,layer,amount]=fields
    const row='Line '+(i+2)
    if(fields.length!==3 || !/^C[1-9][0-9]{0,5}$/.test(id))throw Error(row+' needs three fields and a made-up label like C1. Replace real IDs first.')
    if(layer!=='sdk' && layer!=='framework') throw Error(row+' needs sdk or framework as the second field.')
    const value=usd(amount,row)
    const pair=calls.get(id)||{id}
    if(Object.hasOwn(pair,layer)) throw Error(row+' repeats a layer for the same call. Assign each retry a unique label and one row per layer.')
    pair[layer]=value
    calls.set(id,pair)
    total+=value
  }
  const items=[...calls.values()]
  for(const item of items){
    const {sdk,framework}=item
    if(sdk===undefined||framework===undefined)item.status='One layer'
    else if(sdk!==framework){conflicts++;item.status='Different amounts'}
    else {paired++;overlap+=sdk;item.status='Exact pair'}
  }
  const once=total-overlap
  const bill=invoice.trim()===''?null:usd(invoice,'Provider amount')
  return {items,total,paired,overlap,once,conflicts,bill,gap:bill===null?null:once-bill}
}
