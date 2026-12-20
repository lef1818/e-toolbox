import {mountReport} from './report-ui.mjs'
import {cables} from './cables.mjs'
import {installations,catalogRating,ambientFactor,cableEstimate,bottleneck,sectionChoices} from './cable-calc.mjs'
import {format} from './math.mjs'
const vde='https://www.dke.de/de/normen-standards/dokument?id=7161768&type=dke%7Cdokument'
const lapp='https://www.lapp.com/de/de/produkte/eigenschaften-und-technologien/elektrische-eigenschaften/strombelastbarkeit/e/071001'
const iec='https://webstore.iec.ch/en/publication/68121'
const thermal='https://webstore.iec.ch/en/publication/68118'
const nums=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(n)
const safeAmps=n=>nums(Math.floor(n*100)/100)
const link=(url,caption)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+caption+'</a>'
const opt=(k,v=k,disabled=false)=>'<option value="'+k+'"'+(disabled?' disabled':'')+'>'+v+'</option>'
const select=(key,label,values)=>'<label>'+label+'<select name="'+key+'">'+values+'</select></label>'
const input=(key,label,mode='decimal',value='')=>'<label>'+label+'<input autocomplete="off" name="'+key+'" inputmode="'+mode+'" value="'+value+'"></label>'
const unique=arr=>[...new Set(arr)]
function svgDraw(count,layout,method,spacing,multicore) {
  const group=index=>{
    const x=58+index*98
    if(multicore)return '<circle cx="'+x+'" cy="45" r="20" class="wire"/><text x="'+x+'" y="46">Kabel</text>'
    const points=layout==='flat' ? [[-22,53],[0,53],[22,53]] : [[0,31],[-11,51],[11,51]]
    return points.map(([dx,y],i)=>'<circle cx="'+(x+dx)+'" cy="'+y+'" r="10" class="wire"/><text x="'+(x+dx)+'" y="'+(y+0.5)+'">L'+(i+1)+'</text>').join('')
  }
  const floor=['tray','ladder'].includes(method)?'<path class="metal" d="M7 51v19h302v-19 M10 76h296"/>':
    ['earth','earthduct'].includes(method)?'<path class="metal" stroke-dasharray="6 4" d="M5 10h306 M5 74h306"/>':
    '<path class="metal" d="M8 70h300"/>'
  return '<svg viewBox="0 0 316 98" role="img" aria-label="Schematische Verlegung, nicht maßstabsgetreu">'+floor+
    Array.from({length:count},(_,i)=>group(i)).join('')+'<text x="158" y="87">'+
    (multicore?'Mehradriges Kabel':count+' Dreiphasen-'+(count===1?'Gruppe':'Gruppen'))+
    (spacing?' · '+nums(spacing)+' mm Abstand':'')+'</text></svg>'
}
export function mountCable(host) {
  host.innerHTML='<form class="cable-form" novalidate><fieldset><legend>01 · Kabel aus Faber-Katalog</legend><div class="cable-grid">'+
    select('level','Spannungsebene',opt('ns','Niederspannung')+opt('ms','Mittelspannung'))+
    select('metal','Leitermaterial',opt('Cu','Kupfer (Cu)')+opt('Al','Aluminium (Al)'))+
    select('type','Kabeltyp','')+select('voltage','Nennspannung','')+
    select('cores','Aderzahl','')+select('section','Querschnitt je Ader','')+select('id','Ausführung / Faber-Artikel','')+
    '</div><p class="section-note">1,5 bis 600 mm². Nicht im Faber-Katalog belegte Größen sind ausgegraut.</p><div class="source-card"></div></fieldset><fieldset><legend>02 · Verlegung</legend><div class="cable-grid">'+
    select('method','Verlegeart',Object.entries(installations).map(([k,v])=>opt(k,v)).join(''))+
    select('count','Einzeladern parallel je Phase',opt('1','1×')+opt('2','2×')+opt('3','3×'))+
    select('layout','Anordnung der Einzeladern',opt('trefoil','Dreieck')+opt('flat','Flach nebeneinander'))+
    input('spacing','Abstand zwischen Gruppen (mm)')+
    input('groups','Belastete Gruppen / Kabel inkl. eigener', 'numeric','1')+
    input('layers','Ebenen / Rinnen übereinander','numeric','1')+input('temperature','Umgebung / Erdboden (°C)','decimal','30')+
    '</div><figure class="cable-sketch"></figure><label class="cable-check equal" hidden><input type="checkbox" name="equal">Gleichmäßige Stromaufteilung fachlich bestätigt</label></fieldset>'+
    '<fieldset><legend>03 · Grundwert und Faktoren</legend><div class="cable-grid">'+
    select('basis','Grundwert',opt('catalog','Faber passend zur Referenzverlegung')+opt('manual','Geprüften Grundwert eingeben'))+
    '<div class="manual">'+input('base','Geprüfter Grundwert (A)')+input('baseNote','Quelle zum Grundwert (Tabelle / Nachweis)','text')+'</div>'+
    input('kT','Faktor Umgebungstemperatur')+input('kH','Faktor Häufung / Anordnung')+input('kOther','Weitere Faktoren zusammen (1 falls keine)','decimal','1')+
    input('factorNote','Fundstelle der Faktoren (Tabelle / Nachweis)','text')+
    '</div><p class="cable-help"></p><label class="cable-check"><input type="checkbox" name="confirm">Grundwert, Verlegebedingungen und Faktoren passen zu diesem Fall. Kein Faktor wurde doppelt angesetzt.</label></fieldset>'+
    '<button class="primary" type="submit">Strombelastbarkeit berechnen</button><output aria-live="polite"></output>'+
    '<fieldset class="cable-route"><legend>04 · Engpass der Strecke</legend><p class="cable-help">Jeden tatsächlich vorhandenen Abschnitt aufnehmen. Sind alle geprüft, zählt der kleinste korrigierte Wert. Ein offener Abschnitt sperrt das Gesamtergebnis.</p><div class="cable-route-actions"><button type="button" class="save-segment">Berechneten Abschnitt merken</button><button type="button" class="open-segment">Ungeprüften Abschnitt merken</button></div><div class="segments" aria-live="polite"></div></fieldset>'+
    '<p class="cable-warning">Thermische Abschätzung, keine Freigabe zur Dimensionierung. Spannungsfall, Überlast- und Kurzschlussschutz sowie Anschlussbedingungen separat prüfen. Bei unklarer Stromaufteilung oder fehlenden Kennwerten nicht als Bemessungswert verwenden.</p></form><section class="cable-report" aria-label="Word-Ergebnisblatt"></section>'
  const form=host.querySelector('form'),e=form.elements
  const get=selector=>host.querySelector(selector)
  let cable, currentMethod, lastResult, snapshot=null, sectionNumber=0; const segments=[]
  const syncReport=mountReport(get('.cable-report'))
  function set(key,values) {
    const field=e[key], previous=field.value
    field.innerHTML=values.map(([k,label,disabled])=>opt(k,label,disabled)).join('')
    const active=values.find(([k,,disabled])=>!disabled&&String(k)===previous) ?? values.find(([, ,disabled])=>!disabled)
    if(active)field.value=String(active[0])
  }
  function catalog(field) {
    let list=cables.filter(r=>r.level===e.level.value&&r.metal===e.metal.value)
    for(const [key,values,label] of [
      ['type','type'],['voltage','voltage'],['cores','cores',n=>n===1?'Einadrig':'Mehradrig · '+n+' Adern'],['section','section',n=>nums(n)+' mm²']
    ]) {
      const vals=unique(list.map(x=>x[values]))
      if (key==='cores'||key==='section') vals.sort((a,b)=>a-b)
      if(field!==key) set(key,key==='section' ? sectionChoices(vals).map(([n,available])=>[n,label(n)+(available?'':' · nicht im Katalog'),!available]) : vals.map(val=>[val,label?label(val):val]))
      list=list.filter(r=>String(r[values])===e[key].value)
    }
    set('id',list.map(r=>[r.id,r.spec+' · Art. '+r.id+(r.air===null&&r.earth===null?' · ohne Amperewerte':'')]))
    cable=list.find(r=>r.id===e.id.value)
  }
  function route(){
    const out=get('.segments')
    out.replaceChildren()
    syncReport(snapshot,segments)
    const result=bottleneck(segments)
    if(!segments.length)return
    const list=document.createElement('ol')
    for(const segment of segments){
      const li=document.createElement('li')
      li.className=segment===result?'limit':''
      li.textContent=segment.label+' · '+(segment.total===null?'Wert offen':safeAmps(segment.total)+' A je Phase')
      const remove=document.createElement('button')
      remove.type='button';remove.textContent='Entfernen'
      remove.onclick=()=>{segments.splice(segments.indexOf(segment),1);route()}
      li.append(remove);list.append(li)
    }
    out.append(list)
    const p=document.createElement('p')
    p.textContent=result?'Maßgeblich: '+result.label+' · '+safeAmps(result.total)+' A je Phase':
      'Kein Streckenwert: Mindestens ein Abschnitt ist noch ungeprüft.'
    out.append(p)
  }
  function remember(open){
    if(!cable||(!open&&!lastResult)){
      get('.segments').textContent='Zuerst den aktuellen Abschnitt berechnen.'
      return
    }
    const key=cable.id+'-'+e.count.value
    if(segments.length&&segments[0].key!==key){
      const note=document.createElement('p')
      note.textContent='Die Streckenliste vergleicht dieselbe Kabelausführung und Anzahl. Alte Abschnitte zuerst entfernen.'
      get('.segments').append(note)
      return
    }
    segments.push({key,label:'Abschnitt '+(++sectionNumber)+': '+installations[e.method.value],total:open?null:lastResult.total})
    route()
  }
  get('.save-segment').onclick=()=>remember(false)
  get('.open-segment').onclick=()=>remember(true)
  function update(onChange='') {
    if(!cable)return
    const special=cable.type==='NSGAFÖU'
    for(const option of e.method.options) option.disabled=special&&['earth','earthduct'].includes(option.value)
    if(e.method.selectedOptions[0]?.disabled)e.method.value='air'
    if(currentMethod!==e.method.value) {
      currentMethod=e.method.value
      e.temperature.value=currentMethod==='air'?'30':currentMethod==='earth'?'20':''
    }
    const method=e.method.value, multi=cable.cores>1
    e.count.disabled=multi
    if(multi)e.count.value='1'
    const count=Number(e.count.value)
    e.groups.min=count
    if(Number(e.groups.value)<count)e.groups.value=count
    e.layout.disabled=multi
    get('.equal').hidden=count===1
    const base=catalogRating(cable,method)
    get('.manual').hidden=e.basis.value!=='manual'
    const rating=x=>x===null?'nicht angegeben':format(x)+' A'
    get('.source-card').innerHTML='<div><strong>'+cable.type+' · '+cable.spec+'</strong><small>Faber · Art. '+cable.id+' · Ausgabe '+cable.edition+'</small></div>'+
      '<dl><div><dt>Luft · 30 °C</dt><dd>'+rating(cable.air)+'</dd></div><div><dt>Erde · 20 °C</dt><dd>'+rating(cable.earth)+'</dd></div></dl>'+
      '<p>'+link(cable.url,'Faber-Artikel öffnen')+' · '+link(cable.sheet,'Datenblatt · Tabellenzeile nach Artikelnummer')+'</p>'+
      '<small>Referenzwerte laut Datenblatt, nicht automatisch auf Rinne, Wand oder Rohr übertragbar.</small>'+
      (special?'<p class="special-note">Für trockene Räume. Laut Faber in Schaltanlagen und Verteilern bis 1 kV kurzschluss- und erdschlusssicher. Der Luftwert ist eine Dauerstromangabe, kein Kurzschlussnachweis.</p>':'')
    const spacing=Number(e.spacing.value.trim().replace(',','.'))
    get('.cable-sketch').innerHTML=svgDraw(count,e.layout.value,method,spacing>0?spacing:0,multi)+
      '<figcaption>Prinzipdarstellung · kein Verlegeplan · '+count+' × '+nums(cable.section)+' mm² = '+nums(count*cable.section)+' mm² je Leiterposition</figcaption>'
    if(['method','temperature','level','metal','type','voltage','cores','section','id','basis',''].includes(onChange)){
      e.kT.value=e.basis.value==='catalog'&&ambientFactor(method,e.temperature.value)===1?'1':''
      e.kH.value=''
    }
    if (['layout','groups','count','layers','spacing'].includes(onChange)) e.kH.value=''
    const kind=['tray','ladder'].includes(method)?(multi?'mehradrig auf Rinne/Leiter':'einadrig auf Rinne/Leiter'):'für gewählte Verlegeart'
    get('.cable-help').innerHTML=(e.basis.value==='catalog'&&base===null?'<strong>Kein Faber-Grundwert für diese Kombination. Nur mit einem geprüften Grundwert weiterrechnen.</strong><br>':'')+
      (cable.level==='ns'?link(vde,'DIN VDE 0298-4')+' · '+link(lapp,'LAPP: Temperatur & Häufung ('+kind+')'):
      link(thermal,'IEC 60287 – Strombelastbarkeit')+' · '+link(iec,'IEC 60287-1-3 – Stromaufteilung'))+
      '<br>Faktoren aus der für den Grundwert und die reale Anordnung passenden Quelle übernehmen. Bei abweichender Temperatur nicht schätzen. 1 nur eingeben, wenn keine Korrektur erforderlich ist. Bodenwärmewiderstand, Schirmbehandlung oder Einbauten können eigene Nachweise erfordern.'
  }
  catalog();update()
  for(const name of ['level','metal','type','voltage','cores','section','id','method','count','layout','groups','layers','spacing','temperature','basis']){
    e[name].addEventListener('change',()=>{
      if(['level','metal','type','voltage','cores','section','id'].includes(name))catalog(name)
      e.confirm.checked=false;e.equal.checked=false
      update(name)
      invalidate()
    })
  }
  function invalidate(){
    lastResult=null; snapshot=null
    get('output').textContent=''
    syncReport(null,segments)
  }
  form.oninput=event=>{
    if(!['confirm','equal'].includes(event.target.name))e.confirm.checked=false
    invalidate()
  }
  form.onsubmit=event=>{
    event.preventDefault()
    if(!cable)return
    const out=get('output')
    invalidate()
    try{
      const data=Object.fromEntries(new FormData(form))
      if(e.count.disabled)data.count='1'
      const groups=Number(data.groups)
      if(!Number.isInteger(groups)||groups<Number(data.count)||!Number.isInteger(Number(data.layers))||Number(data.layers)<1)throw Error('Gruppen und Ebenen prüfen.')
      if(!String(data.temperature??'').trim()||!Number.isFinite(Number(data.temperature.replace(',','.'))))throw Error('Umgebungs- oder Bodentemperatur angeben.')
      const r=cableEstimate(cable,data)
      lastResult=r
      snapshot={cable,result:r,data:{...data,installation:installations[data.method]}}
      syncReport(snapshot,segments)
      out.innerHTML='<small>THERMISCHE ABSCHÄTZUNG</small><strong>'+safeAmps(r.total)+' A je Phase</strong><p>'+
        safeAmps(r.perCable)+' A je Kabel · '+r.count+' × '+nums(cable.section)+' mm² · '+nums(r.totalSection)+' mm² gesamt je Phase</p><p>'+
        nums(r.base)+' A × '+format(r.kT)+' × '+format(r.kH)+' × '+format(r.kOther)+' × '+r.count+'</p>'+
        (r.count>1?'<p>Gilt nur für die bestätigte gleichmäßige Stromaufteilung.</p>':'')
    }catch(error){out.textContent=error.message}
  }
}
