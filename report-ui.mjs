import {makeDocx,reportModel,wordType} from './report-docx.mjs'

const field=(key,label,type='text',mode='text')=>'<label>'+label+'<input autocomplete="off" type="'+type+'" name="'+key+'" inputmode="'+mode+'" maxlength="140"></label>'
const element=(tag,cls,text)=>{
  const e=document.createElement(tag)
  if(cls)e.className=cls
  if(text)e.textContent=text
  return e
}
export function mountReport(host){
  host.innerHTML='<header class="report-heading"><span>05 · DOKUMENTATION</span><h2>Ergebnisblatt</h2><p>Projektdaten ergänzen, Ergebnis prüfen und als bearbeitbare Word-Datei speichern.</p></header>'+
    '<details class="report-details"><summary>Projektdaten ergänzen (optional)</summary><form class="report-fields">'+
    field('title','Projekt / Titel')+field('number','Projektnummer')+field('author','Bearbeitet von')+field('date','Datum','date')+field('revision','Revision')+field('route','Leitungsweg')+
    field('length','Länge (m)','text','decimal')+field('system','Netzform')+field('voltage','Betriebsspannung (V)','text','decimal')+field('operating','Betriebsstrom (A)','text','decimal')+field('protection','Schutzorgan')+field('required','Erforderliche Strombelastbarkeit je Phase (A)','text','decimal')+
    '</form></details><div class="report-actions"><button type="button" class="report-toggle" aria-expanded="false" aria-controls="word-preview" disabled>Vorschau anzeigen</button>'+
    '<button type="button" class="primary report-download" disabled>Word herunterladen (.docx)</button></div><p class="report-state" role="status">Berechne zuerst den aktuellen Leitungsabschnitt.</p><div id="word-preview" hidden></div>'
  const get=s=>host.querySelector(s)
  const form=get('form'), toggle=get('.report-toggle'), download=get('.report-download'), preview=get('#word-preview'), state=get('.report-state')
  form.onsubmit=e=>e.preventDefault()
  let snapshot=null, route=[], model=null
  function render(){
    model=snapshot?reportModel(snapshot,Object.fromEntries(new FormData(form)),route):null
    toggle.disabled=download.disabled=!model
    state.textContent=model?(model.target==='Ungültige Eingabe'?'Die Stromanforderung ist ungültig. Der Vergleich bleibt offen.':'Bereit zum Export. Nicht berechnete Nachweise bleiben offen.'):'Berechne zuerst den aktuellen Leitungsabschnitt.'
    form.elements.required.setAttribute('aria-invalid',model?.target==='Ungültige Eingabe'?'true':'false')
    preview.replaceChildren()
    if(!model || preview.hidden)return
    const sheet=element('article','report-sheet')
    const summary=element('div','report-overview')
    summary.append(element('p','report-kicker','E-TOOLBOX / LEITUNGSBERECHNUNG'), element('h3','','Ergebnisblatt'), element('p','report-project',model.project))
    const tiles=element('div','report-tiles')
    for(const [label,value] of [['Berechnet',model.computed],['Anforderung',model.target],['Thermischer Vergleich',model.status]]){
      const tile=element('div','report-tile')
      tile.append(element('small','',label),element('strong','',value))
      tiles.append(tile)
    }
    summary.append(tiles)
    sheet.append(summary)
    for(const s of model.sections){
      sheet.append(element('h4','',s.title))
      const list=element('dl','report-rows')
      for(const [key,value] of s.rows){
        const row=element('div','report-row')
        const dd=element('dd','',Array.isArray(value)?'':value)
        if(Array.isArray(value))for(const item of value){
          if(!/^https:\/\/shop\.faberkabel\.de\//.test(item.href))continue
          const link=element('a','',item.text)
          link.href=item.href
          link.target='_blank'
          link.rel='noopener noreferrer'
          dd.append(link)
        }
        row.append(element('dt','',key),dd)
        list.append(row)
      }
      sheet.append(list)
    }
    for(const note of model.notes)sheet.append(element('p','report-note',note))
    preview.append(sheet)
  }
  toggle.onclick=()=>{
    preview.hidden=!preview.hidden
    toggle.setAttribute('aria-expanded',String(!preview.hidden))
    toggle.textContent=preview.hidden?'Vorschau anzeigen':'Vorschau schließen'
    render()
  }
  form.oninput=render
  download.onclick=()=>{
    if(!model)return
    const url=URL.createObjectURL(new Blob([makeDocx(model)],{type:wordType}))
    const a=element('a');a.href=url;a.download=model.file
    host.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    state.textContent='Word-Download gestartet. Auf iPhone und iPad findest du die Datei in deinen Downloads.'
  }
  return (value,segments)=>{
    snapshot=value
    route=segments
    if(!value){
      preview.hidden=true
      toggle.setAttribute('aria-expanded','false')
      toggle.textContent='Vorschau anzeigen'
    }
    render()
  }
}

