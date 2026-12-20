import test from 'node:test'
import assert from 'node:assert/strict'
import {cables} from './cables.mjs'
import {catalogRating,ambientFactor,cableEstimate,bottleneck,installations,sectionChoices} from './cable-calc.mjs'
const read=id=>cables.find(c=>c.id===id)
const cable=read('010083')
const good={method:'air',count:'2',equal:'on',confirm:'on',basis:'catalog',kT:'1',kH:'0,8',kOther:'1',factorNote:'Projektprüfwert'}
test('Faber CSV-Fakten: Querschnitt und Werte bleiben variantengenau',()=>{
  assert.equal(cable.section,300)
  assert.equal(cable.air,557)
  assert.equal(cable.earth,541)
  assert.equal(read('011225').air,null)
  assert.equal(read('011225').earth,null)
  assert.equal(read('090224').air,437)
  assert.equal(read('011377').air,724)
  assert.equal(read('011475').earth,471)
})
test('Eindeutige Artikel, offizielle Links und plausible Werte',()=>{
  assert.equal(new Set(cables.map(c=>c.id)).size,cables.length)
  for(const c of cables){
    assert.match(c.url,new RegExp('^https://shop\\.faberkabel\\.de/.+/'+c.id+'\\.html$'))
    assert.match(c.sheet,/^https:\/\/shop\.faberkabel\.de\/out\/downloads\/uploads\/DE\/dbl_[a-z0-9]+\.pdf#page=\d+$/)
    for (const x of [c.air,c.earth]) assert.ok(x===null||Number.isInteger(x)&&x>=5&&x<1500)
    assert.ok(c.section>0&&c.cores>0)
  }
})
test('Grundwerte gelten nur für Faber-Referenz Luft/Erde',()=>{
  for(const code of Object.keys(installations).filter(k=>!['air','earth'].includes(k)))assert.equal(catalogRating(cable,code),null)
  assert.equal(catalogRating(cable,'air'),557)
  assert.equal(catalogRating(cable,'earth'),541)
})
test('Temperatur 1 nur bei Referenztemperatur',()=>{
 assert.equal(ambientFactor('air','30,0'),1)
 assert.equal(ambientFactor('earth',20),1)
 assert.equal(ambientFactor('earth',30),null)
 assert.equal(ambientFactor('tray',30),null)
 assert.equal(ambientFactor('air',''),null)
})
test('Zwei je 300 bei beispielhaftem Faktor: je Kabel und je Phase getrennt',()=>{
  const r=cableEstimate(cable,good)
  assert.equal(r.totalSection,600)
  assert.ok(Math.abs(r.perCable-445.6)<1e-10)
  assert.ok(Math.abs(r.total-891.2)<1e-10)
})
test('Parallel: Ohne bestätigte Stromaufteilung und passendes Einzelkabel kein Ergebnis',()=>{
  assert.throws(()=>cableEstimate(cable,{...good,equal:false}),/Stromaufteilung/)
  assert.throws(()=>cableEstimate({...cable,cores:4},good),/Einzeladern/)
})
test('Keine Werte für unbelegte Verlegeart oder leeres Faber-Feld',()=>{
  assert.throws(()=>cableEstimate(cable,{...good,method:'tray'}),/Kein Faber-Grundwert/)
  assert.throws(()=>cableEstimate(read('011225'),good),/Kein Faber-Grundwert/)
})
test('Manuelle Grundwerte und Faktoren brauchen Fundstelle',()=>{
  assert.throws(()=>cableEstimate(cable,{...good,method:'tray',basis:'manual',base:'400'}),/Fundstelle/)
  assert.equal(cableEstimate(cable,{...good,method:'tray',basis:'manual',base:'400',baseNote:'Projektprüfung'}).total,640)
  assert.throws(()=>cableEstimate(cable,{...good,factorNote:''}),/Fundstelle/)
  for(const kH of ['','0','1,2','-0.8','Infinity'])assert.throws(()=>cableEstimate(cable,{...good,kH}),/Häufungsfaktor/)
})
test('Maßgeblicher Abschnitt ist der schlechteste korrigierte Wert',()=>{
  const a={total:310,label:'Rinne'},b={total:240,label:'Rohr'},c={total:300,label:'Erde'}
  assert.equal(bottleneck([a,b,c]),b)
  assert.equal(bottleneck([a,b,{total:null}]),null)
  assert.equal(bottleneck([]),null)
})

test('NSGAFÖU: Datenblattgrößen, Luftwerte und keine Erdverlegung',()=>{
  assert.equal(read('050194').section,1.5)
  assert.equal(read('050194').air,30)
  assert.equal(read('050247').air,898)
  assert.equal(read('050472').air,1250)
  assert.equal(read('052684').air,1169)
  const items=cables.filter(c=>c.type==='NSGAFÖU')
  assert.equal(items.length,39)
  for(const item of items) {
    assert.equal(item.earth,null)
    assert.throws(()=>cableEstimate(item,{...good,method:'earth',basis:'manual'}),/keine Erdverlegung/)
  }
})
test('Querschnittsauswahl zeigt Kataloglücken ohne Rechenwerte zu erfinden',()=>{
  const sizes=sectionChoices([35,400,500])
  assert.deepEqual(sizes[0],[1.5,false])
  assert.deepEqual(sizes.at(-1),[600,false])
  assert.ok(sizes.some(([n,yes])=>n===500&&yes))
  assert.equal(read('010141').air,747)
  assert.equal(read('011379').earth,754)
})
