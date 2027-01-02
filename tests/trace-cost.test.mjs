import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compare,money,example} from '../docs/trace-cost/ledger.mjs'
const parse=(v,b)=>compare('call,layer,usd\n'+v,b)
test('sample leaves six cents to reconcile',()=>{
 const r=compare(example,'0.30')
 assert.deepEqual([r.paired,r.conflicts,r.items.length],[2,0,3])
 assert.deepEqual([r.total,r.overlap,r.once,r.gap].map(money),['$0.66','$0.30','$0.36','$0.06'])
})
test('zero, blank and negative variance stay distinct',()=>{
 const raw='C1,sdk,0\nC1,framework,0'
 assert.equal(parse(raw).gap,null)
 assert.equal(parse(raw,'0').gap,0n)
 assert.equal(money(parse(raw,'0.000000000001').gap),'−$0.000000000001')
 assert.equal(parse(raw).paired,1)
})
test('no cross-call merge and no rounding',()=>{
 const r=parse('C1,sdk,0.1\nC2,framework,0.1\nC3,framework,0.1\nC3,sdk,0.100000000001')
 assert.equal(r.paired,0)
 assert.equal(r.conflicts,1)
 assert.equal(money(r.once),'$0.400000000001')
})
test('tabular paste works in either order',()=>{
 const r=compare('call\tlayer\tusd\r\nC2\tsdk\t1.0\r\nC2\tframework\t1.00')
 assert.equal(r.paired,1)
 assert.equal(money(r.overlap),'$1.00')
})
for (const v of ['C1,sdk,','C1,framework,-1','C1,sdk,1e6','C1,sdk,$1','C1,sdk,1,000','C1,sdk,0.0000000000011','C1,sdk,NaN','C1,sdk,01','C0,sdk,0','C1,constructor,0','C1,sdk,1\nC1,sdk,1','secret-id,sdk,1','C1,sdk,1\n\nC2,sdk,1']) test('reject bad input '+v.length+' '+v.slice(-3),()=>assert.throws(()=>parse(v)))
test('redaction errors never echo data',()=>{
 assert.throws(()=>parse('private,sdk,2'),err=>!err.message.includes('private'))
 assert.throws(()=>compare('call,layer,usd'))
 assert.throws(()=>compare(example,'-1'))
 assert.throws(()=>compare('call,layer\tusd\nC1,sdk,0'))
})
test('500 rows with precise amounts',()=>{
 const a=Array.from({length:250},(_,i)=>['sdk','framework'].map(k=>'C'+(i+1)+','+k+',999999999.999999999999').join('\n')).join('\n')
 const r=parse(a)
 assert.equal(r.paired,250)
 assert.equal(money(r.once),'$249999999999.99999999975')
 assert.throws(()=>parse(a+'\nC251,sdk,1'))
})
