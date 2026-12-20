export const installations = {
  air: 'Frei in Luft',
  wall: 'Auf Wand / Decke',
  channel: 'Im Rohr / Kanal',
  insulated: 'In wärmegedämmter Wand',
  tray: 'Auf Kabelrinne',
  ladder: 'Auf Kabelleiter',
  earth: 'Direkt im Erdreich',
  earthduct: 'Im Erdschutzrohr'
}
export const sectionChoices = (available) => {
  const scale=[1.5,2.5,4,6,10,16,25,35,50,70,95,120,150,185,240,300,400,500,600]
  return [...new Set([...scale,...available])].sort((a,b)=>a-b).map(section=>[section,available.includes(section)])
}
export function catalogRating(cable, method) {
  return ['air','earth'].includes(method) ? cable?.[method] ?? null : null
}
export function ambientFactor(method, temperature) {
  if (!['air','earth'].includes(method) || !String(temperature).trim()) return null
  return Number(String(temperature).replace(',','.')) === (method==='air'?30:20) ? 1 : null
}
function number(raw, label, min, max) {
  const text=String(raw??'').trim().replace(',','.')
  const n=Number(text)
  if (!/^\d+(?:\.\d+)?$/.test(text)||!Number.isFinite(n)||n<min||n>max) {
    throw Error(label+' prüfen.')
  }
  return n
}
export function cableEstimate(cable, raw) {
  if(cable.type==='NSGAFÖU'&&['earth','earthduct'].includes(raw.method))throw Error('NSGAFÖU: Faber nennt trockene Räume; keine Erdverlegung berechnen.')
  const count=number(raw.count,'Anzahl Parallelkabel',1,3)
  if(!Number.isInteger(count)||!Object.hasOwn(installations,raw.method))throw Error('Verlegung und Anzahl wählen.')
  if(count>1&&cable.cores!==1)throw Error('Parallelrechnung nur für Einzeladern.')
  if(count>1&&!raw.equal)throw Error('Gleichmäßige Stromaufteilung je Phase zuerst fachlich bestätigen.')
  if(!raw.confirm)throw Error('Anwendbarkeit von Grundwert und Faktoren bestätigen.')
  const base=raw.basis==='catalog' ? catalogRating(cable,raw.method) : number(raw.base,'Grundwert in Ampere',0.001,100000)
  if(base===null)throw Error('Kein Faber-Grundwert für diese Kombination.')
  if(raw.basis!=='catalog' && (raw.baseNote??'').trim().length<5)throw Error('Fundstelle oder Berechnungsnachweis zum Grundwert angeben.')
  const kT=number(raw.kT,'Temperaturfaktor (größer 0 bis 1)',0.001,1)
  const kH=number(raw.kH,'Häufungsfaktor (größer 0 bis 1)',0.001,1)
  const kOther=number(raw.kOther,'Weiterer Faktor (größer 0 bis 1)',0.001,1)
  if((raw.factorNote??'').trim().length<5) throw Error('Fundstelle für die Korrekturfaktoren angeben.')
  const perCable=base*kT*kH*kOther
  return {base,kT,kH,kOther,perCable,total:perCable*count,count,totalSection:cable.section*count}
}
export function bottleneck(segments) {
  if(!segments.length||segments.some(x=>!Number.isFinite(x.total)||x.total<=0))return null
  return segments.reduce((lowest,x)=>x.total<lowest.total?x:lowest)
}
