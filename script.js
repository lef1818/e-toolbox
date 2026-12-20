import {mountCable} from './cable-ui.mjs'
import {tools,fields,prefixes,calculate,format} from './math.mjs'
const $=s=>document.querySelector(s)
const nav=$('nav'), form=$('form'), out=$('output')
let mode
function choice(label,name,list){
  return `<label>${label}<select name="${name}">${list.map(v=>`<option>${v}</option>`).join('')}</select></label>`
}
const panel=$('#cable-panel')
function render(i){
  const showCable=i===tools.length
  panel.hidden=!showCable
  const navButtons=Array.from(nav.children)
  navButtons.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.tool)===i))
  if(showCable){
    $('h1').textContent='Leitungen'
    $('#note').textContent='Faber-Kabeldaten und thermische Abschätzung mit nachvollziehbaren Faktoren.'
    form.hidden=true
    $('#reference').innerHTML=''
    if(!panel.firstChild)mountCable(panel)
    return
  }
  const [name,,note,modes]=tools[i]||['Formelübersicht','','c = cos φ · U in V · I in A · R in Ω · L in m · A in mm² · ρ in Ω·mm²/m']
  $('h1').textContent=name
  $('#note').textContent=note
  form.hidden=!modes
  $('#reference').innerHTML=modes?'':tools.map(([title,,hint,items],j)=>
    `<article><h2>${title}</h2><p>${hint}</p>${items.slice(0,j===5?1:undefined).map(([label,s,u,,f])=>
      `<p>${j===5?'SI-Präfixe':label+' ('+u+')'}<br><strong>${s} = ${f}</strong></p>`).join('')}</article>`).join('')
  if(!modes)return
  $('#options').innerHTML=choice(i===5?'Einheit':'Berechnung','variant',modes.map(m=>m[0]))
  const select=form.querySelector('select')
  function display(){
    mode=modes[select.selectedIndex]
    $('#inputs').innerHTML=[...mode[3]].map(k=>{
      if(k==='r')return '<label>Widerstände (Ω)<textarea name="r" rows="4">10\n30</textarea></label>'
      if(k==='x')return '<label>Wert<input name="x" inputmode="decimal" value="1500"></label>'+['von','nach'].map(n=>choice('Präfix '+n+' (– ohne)',n,Object.keys(prefixes))).join('')
      const [label,unit,value]=fields[k]
      return `<label>${label} ${k==='c'?'':k}<span><input name="${k}" inputmode="decimal" value="${i===2&&k==='U'?400:value}"><b>${unit}</b></span></label>`
    }).join('')
    if(i===5)form.elements.nach.value='k'
    solve()
  }
  select.onchange=display
  form.onreset=e=>{e.preventDefault();display()}
  display()
}
function solve(){
  const raw=Object.fromEntries(new FormData(form))
  const [,symbol,,,formula]=mode
  try{
    const {result,target,step}=calculate(mode,raw,raw.von,raw.nach)
    out.innerHTML='<small>ERGEBNIS</small><strong></strong><div></div><p></p>'
    $('output strong').textContent=format(result)+' '+target
    $('output div').textContent=symbol+' = '+formula
    $('output p').textContent=step
  }catch(error){out.textContent=error.message}
}
form.oninput=()=>{out.textContent='Eingaben geändert · Bitte neu berechnen.'}
form.onsubmit=e=>{e.preventDefault();solve()}
for(const [i,[name,icon]] of [...tools,['Leitungen','▤'],['Formelübersicht','ƒ']].entries()){
  if(name==='Schaltungen')continue
  const button=document.createElement('button')
  button.dataset.tool=i
  button.innerHTML=`<em>${icon}</em>${name}`
  button.onclick=()=>render(i)
  nav.append(button)
}
render(0)
if('serviceWorker' in navigator){
  const hadController=!!navigator.serviceWorker.controller
  navigator.serviceWorker.oncontrollerchange=()=>{if(hadController)location.reload()}
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
    function offer(){
      if(!reg.waiting||!navigator.serviceWorker.controller)return
      $('#update').hidden=false
      $('#update').onclick=()=>reg.waiting?.postMessage('activate')
    }
    offer()
    reg.onupdatefound=()=>{reg.installing.onstatechange=offer}
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)reg.update().catch(()=>{})
    })
    return navigator.serviceWorker.ready
  }).then(()=>$('#status').textContent='Offline bereit').catch(()=>$('#status').textContent='Nur online')
}
