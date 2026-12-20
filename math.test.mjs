import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calculate,tools,format,parse} from './math.mjs'
const data={U:'230',I:'10',R:'46',c:'0,9',L:'25',ρ:'0,0178',A:'2,5',r:'10\n30',x:'1500'}
const expected=[[5,460,23],[2300,2070,2300],[3585.34517167,3983.71685741],[3.56,3.08305043747],[40,7.5],Array(7).fill(1.5)]
tools.forEach(([name,,,modes],i)=>modes.forEach((mode,j)=>test(name+' '+mode[0],()=>{
  const actual=calculate(mode,data).result
  assert.ok(Math.abs(actual-expected[i][j])<1e-7,String(actual))
  for(const key of mode[3]) assert.throws(()=>calculate(mode,{...data,[key]:''}))
})))
test('Grenzen und Schreibweise',()=>{
  for(const s of ['-2','1.000','NaN','Infinity','1e9','1,2,3']) assert.throws(()=>parse(s))
  assert.equal(format(1234.56),'1.234,56')
  for(const [i,j,k,v] of [[0,0,'R','0'],[0,2,'I','0'],[1,1,'c','1,01'],[3,0,'A','0'],[4,1,'r','1\n0'],[4,0,'r','2']])
    assert.throws(()=>calculate(tools[i][3][j],{...data,[k]:v}))
  assert.equal(calculate(tools[2][3][0],{...data,c:'0'}).result,0)
  assert.equal(calculate(tools[5][3][1],{x:'1'},'m','µ').result,1000.0000000000001)
})
