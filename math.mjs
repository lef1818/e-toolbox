export function parse(raw, min = 0, max = Infinity) {
  const s = String(raw).trim()
  const n = Number(s.replace(',', '.'))
  if (!/^\d{1,15}(,\d{1,15})?$/.test(s) || n < min || n > max)
    throw Error('Dezimalzahl mit Komma ohne Tausenderpunkte eingeben (max. je 15 Stellen).')
  return n
}
export function format(n) {
  return n.toLocaleString('de-DE', {
    maximumSignificantDigits: 10,
    notation: n && (n < 1e-6 || n >= 1e12) ? 'scientific' : 'standard'
  })
}
export const fields = {
  U:['Spannung','V','230'], I:['Stromstärke','A','10'], R:['Widerstand','Ω','46'],
  L:['Leitungslänge (einfach)','m','25'], A:['Querschnitt','mm²','2,5'],
  ρ:['Spezifischer Widerstand','Ω·mm²/m','0,0178'],
  c:['Leistungsfaktor cos φ','','0,9']
}
export const tools = [
 ['Ohmsches Gesetz','Ω','Linearer Widerstand · Beträge',[
  ['Stromstärke','I','A','UR','U / R',(u,r)=>u/r],
  ['Spannung','U','V','IR','I · R',(i,r)=>i*r],
  ['Widerstand','R','Ω','UI','U / I',(u,i)=>u/i]
 ]],
 ['Leistung','P','Gleichstrom oder sinusförmiger Wechselstrom mit Effektivwerten',[
  ['Gleichstrom','P','W','UI','U · I',(u,i)=>u*i],
  ['Wirkleistung AC','P','W','UIc','U · I · c',(u,i,c)=>u*i*c],
  ['Scheinleistung','S','VA','UI','U · I',(u,i)=>u*i]
 ]],
 ['Drehstrom','3~','Symmetrisch, sinusförmig · Außenleiterspannung und Leiterstrom (Effektivwerte)',[
  ['Wirkleistung','P','W','UIc','√3 · U · I · c',(u,i,c)=>Math.sqrt(3)*u*i*c],
  ['Scheinleistung','S','VA','UI','√3 · U · I',(u,i)=>Math.sqrt(3)*u*i]
 ]],
 ['Spannungsfall','ΔU','Rein ohmsch · cos φ = 1 bei AC · ρ bei Betriebstemperatur einsetzen',[
  ['DC / einphasig','ΔU','V','ILρA','2 · I · L · ρ / A',(i,l,p,a)=>2*i*l*p/a],
  ['Drehstrom symmetrisch','ΔU','V','ILρA','√3 · I · L · ρ / A',(i,l,p,a)=>Math.sqrt(3)*i*l*p/a]
 ]],
 ['Schaltungen','∥','Positive Widerstände · je ein Wert pro Zeile',[
  ['Reihe','Rges','Ω','r','R₁ + … + Rₙ',(...rs)=>rs.reduce((a,b)=>a+b)],
  ['Parallel','Rges','Ω','r','1 / (1/R₁ + … + 1/Rₙ)',(...rs)=>1/rs.reduce((a,b)=>a+1/b,0)]
 ]],
 ['Umrechnung','⇄','Umrechnung über die Basiseinheit', ['V','A','Ω','W','Wh','F','H'].map(unit=>
  [unit,'Zielwert',unit,'x','Wert · Faktor von / Faktor nach',(x,a,b)=>x*a/b])]
]
export const prefixes = {'–':1,n:1e-9,µ:1e-6,m:1e-3,k:1e3,M:1e6,G:1e9}
export function calculate(mode, raw, from='–', to='k') {
  const [,symbol,unit,keys,formula,fn] = mode
  const values = [...keys].map(k=>{
    if(k==='r'){
      const rs=raw.r.trim().split(/\r?\n/)
      if(rs.length<2 || rs.length>100) throw Error('2 bis 100 Widerstände eingeben.')
      return rs.map(s=>positive(parse(s),'Widerstand'))
    }
    const n=parse(raw[k])
    if(k==='c' && n>1) throw Error('cos φ muss zwischen 0 und 1 liegen.')
    return 'RAρ'.includes(k) || (symbol==='R' && k==='I') ?
      positive(n,fields[k][0]) : n
  }).flat()
  let target=unit
  let step
  if(keys==='x'){
    values.push(prefixes[from],prefixes[to])
    target=(to==='–'?'':to)+unit
    step=raw.x+' '+(from==='–'?'':from)+unit+' · '+format(values[1])+' / '+format(values[2])
  } else if(keys==='r'){
    step=symbol==='Rges' && formula.startsWith('1') ?
      '1 / ('+values.map(v=>'1/'+format(v)+' Ω⁻¹').join(' + ')+')' :
      values.map(v=>format(v)+' Ω').join(' + ')
  } else {
    step=formula.replace(/[UIRLρAc]/g,k=>'('+format(values[keys.indexOf(k)])+(fields[k][1]?' '+fields[k][1]:'')+')')
  }
  const result=fn(...values)
  if(!Number.isFinite(result)) throw Error('Wertebereich überschritten.')
  return {result,target,step}
}
function positive(n,name){
  if(!n) throw Error(name+' muss größer als null sein.')
  return n
}
