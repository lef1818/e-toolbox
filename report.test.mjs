import test from 'node:test'
import assert from 'node:assert/strict'
import {reportModel,makeDocx} from './report-docx.mjs'
import {cables} from './cables.mjs'
import {cableEstimate,installations} from './cable-calc.mjs'
const cable=cables.find(c=>c.id==='050245')
const data={method:'air',count:'2',equal:'on',confirm:'on',basis:'catalog',kT:'1',kH:'0,8',kOther:'1',factorNote:'Beispiel, keine Planung',groups:'2',layers:'1',temperature:'30',installation:installations.air}
const snapshot={cable,data,result:cableEstimate(cable,data)}
test('Word report copies the actual corrected calculation and leaves other checks open',()=>{
  const model=reportModel(snapshot,{title:'Muster',required:'1000'})
  assert.equal(model.computed,'1.030,4 A je Phase')
  assert.equal(model.status,'Rechnerisch erreicht')
  assert.ok(model.sections.at(-1).rows.some(([k,v])=>k==='Spannungsfall'&&v.startsWith('Offen')))
  assert.equal(reportModel(snapshot,{required:'1030,41'}).status,'Rechnerisch unterschritten')
  assert.equal(reportModel(snapshot,{required:'300A'}).status,'Offen')
})
test('An unchecked route section cannot acquire a total',()=>{
  const model=reportModel(snapshot,{},[{label:'Abschnitt 1',total:null}])
  assert.match(model.sections.at(-1).rows.at(-1)[1],/^Offen/)
})
test('Docx is a ZIP with generated Word XML and safe project input',()=>{
  const model=reportModel(snapshot,{title:'<Trafo> & Süd',number:' ../ Muster: 12 '})
  assert.equal(model.file,'E-Toolbox-Ergebnisblatt-Muster-12.docx')
  const bytes=makeDocx(model)
  assert.deepEqual([...bytes.slice(0,4)],[80,75,3,4])
  const text=new TextDecoder().decode(bytes)
  assert.ok(text.includes('&lt;Trafo&gt; &amp; Süd'))
  assert.ok(!text.includes('<Trafo>'))
  assert.ok(text.includes('TargetMode="External"'))
})
