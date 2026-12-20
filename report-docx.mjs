const encoder=new TextEncoder()
export const wordType='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const xml=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF\uD800-\uDFFF]/gu,'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'})[c])
const prolog='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const wordNS='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const officeNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const relNS='http://schemas.openxmlformats.org/package/2006/relationships'
const formatted=new Intl.NumberFormat('de-DE',{maximumFractionDigits:2})
const fmt=x=>formatted.format(x)
const factorFmt=new Intl.NumberFormat('de-DE',{maximumSignificantDigits:12})
const factor=x=>factorFmt.format(x)
const down=x=>Math.floor(x*100)/100
const amps=x=>fmt(down(x))+' A'
const field=(v)=>String(v??'').trim()||'Nicht angegeben'
const withUnit=(value,unit)=>String(value??'').trim()?field(value)+' '+unit:'Nicht angegeben'
function targetValue(x){
  const n=String(x??'').trim().replace(',','.')
  return /^\d+(?:\.\d{1,2})?$/.test(n)&&Number(n)>0&&Number.isFinite(Number(n))?Number(n):null
}
export function reportModel({cable,result,data},project={},segments=[]){
  const target=targetValue(project.required)
  const status=target===null?'Offen':down(result.total)>=target?'Rechnerisch erreicht':'Rechnerisch unterschritten'
  const scope='je Phase'
  const source=[{text:'Faber-Artikel '+cable.id,href:cable.url},{text:'Faber-Datenblatt · '+cable.edition,href:cable.sheet}]
  const extent=segments.length?(segments.some(s=>!Number.isFinite(s.total))?'Offen (mindestens ein Abschnitt ungeprüft)':amps(Math.min(...segments.map(s=>s.total)))+' '+scope):null
  return {
    project:field(project.title), file:reportFileName(project.number||project.title),
    cable:cable.type+' · '+cable.spec,
    computed:amps(result.total)+' '+scope,
    target:target===null?(String(project.required??'').trim()?'Ungültige Eingabe':'Nicht angegeben'):fmt(target)+' A'+' '+scope,
    status,
    sections:[
      {title:'Projekt und Leitungsweg',rows:[
        ['Projekt / Kennzeichen',field(project.title)+' · '+field(project.number)],
        ['Bearbeitet von / Stand',field(project.author)+' · '+field(project.date)+' · Rev. '+field(project.revision)],
        ['Leitungsweg',field(project.route)],
        ['Länge / Netzform / Spannung',withUnit(project.length,'m')+' · '+field(project.system)+' · '+withUnit(project.voltage,'V')],
        ['Betriebsstrom / Schutzorgan',withUnit(project.operating,'A')+' · '+field(project.protection)]
      ]},
      {title:'Leitung und Berechnungsgrundlagen',rows:[
        ['Kabel / Nennspannung',cable.type+' · '+cable.spec+' · '+cable.voltage],
        ['Leitermaterial / Querschnitt',(cable.metal==='Cu'?'Kupfer (Cu)':'Aluminium (Al)')+' · '+result.count+' × '+fmt(cable.section)+' mm² = '+fmt(result.totalSection)+' mm² je Leiterposition'],
        ['Verlegung / Temperatur',data.installation+' · '+withUnit(data.temperature,'°C')],
        ['Gruppen / Ebenen',field(data.groups)+' Gruppe(n) · '+field(data.layers)+' Ebene(n)'+(cable.cores===1?' · '+(data.layout==='trefoil'?'Dreieck':'Flach'):'')+(data.spacing?' · Abstand '+withUnit(data.spacing,'mm'):'')],
        ['Grundwert / Korrekturfaktoren',fmt(result.base)+' A × '+factor(result.kT)+' × '+factor(result.kH)+' × '+factor(result.kOther)+' × '+result.count],
        ['Quellen',source],
        ['Grundwert: Fundstelle',data.basis==='catalog'?'Faber-Datenblatt · Luft oder Erde laut gewählter Referenz':field(data.baseNote)],
        ['Faktoren: Fundstelle',field(data.factorNote)]
      ]},
      {title:'Ergebnisse und offene Nachweise',rows:[
        ['Strombelastbarkeit · aktueller Abschnitt',amps(result.total)+' '+scope+' · '+amps(result.perCable)+' je Kabel'],
        ['Anforderung · aktueller Abschnitt',target===null?'Nicht angesetzt':fmt(target)+' A'+' '+scope],
        ['Thermischer Vergleich · aktueller Abschnitt',status],
        ['Spannungsfall','Offen · separat berechnen oder in Word ergänzen'],
        ['Abschaltbedingungen / Kurzschlussschutz','Offen · separat nachweisen']
      ]},
      ...(extent?[{title:'Erfasste Streckenabschnitte',rows:[
        ...segments.map(s=>[s.label,Number.isFinite(s.total)?amps(s.total)+' '+scope:'Offen']),
        ['Maßgeblicher Wert der erfassten Abschnitte',extent]
      ]}]:[])
    ],
    notes:['Die thermische Abschätzung ist keine Freigabe zur Dimensionierung. Nicht berechnete Nachweise bleiben offen.',
      ...(result.count>1?['Parallele Einzeladern: Die Rechnung setzt die bestätigte gleichmäßige Stromaufteilung voraus.']:[]),
      ...(extent?['Die Streckenübersicht enthält nur die gespeicherten Abschnitte. Der thermische Vergleich oben bezieht sich ausschließlich auf den aktuellen Abschnitt.']:[])]
  }
}
function reportFileName(raw){
  const safe=String(raw??'').trim().replace(/[^\p{L}\p{N}-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,55)
  return 'E-Toolbox-Ergebnisblatt'+(safe?'-'+safe:'')+'.docx'
}
function run(s,style=''){
  return '<w:r>'+(style?'<w:rPr>'+style+'</w:rPr>':'')+'<w:t xml:space="preserve">'+xml(s)+'</w:t></w:r>'
}
function para(runs,{after=75,before=0,keep=false}={}){
  return '<w:p><w:pPr>'+(keep?'<w:keepNext/>':'')+'<w:spacing w:before="'+before+'" w:after="'+after+'"/></w:pPr>'+runs+'</w:p>'
}
const look=(size,color,bold=false)=>(bold?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/>'
function cell(width,fill,body){
  return '<w:tc><w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/><w:shd w:val="clear" w:fill="'+fill+'"/></w:tcPr>'+para(body,{after:30})+'</w:tc>'
}
function docFiles(model){
  const rels=[]
  function value(v){
    if(!Array.isArray(v))return run(v,look(20,'172E2B'))
    return v.map(l=>{
      if(!/^https:\/\/shop\.faberkabel\.de\//.test(l.href))return run(l.text)
      const id='rId'+(rels.length+1)
      rels.push('<Relationship Id="'+id+'" Type="'+officeNS+'/hyperlink" Target="'+xml(l.href)+'" TargetMode="External"/>')
      return '<w:hyperlink r:id="'+id+'">'+run(l.text,look(20,'176453')+'<w:u w:val="single"/>')+'</w:hyperlink>'
    }).join(run('  ·  '))
  }
  const lines=[
    para(run('E-TOOLBOX   /   LEITUNGSBERECHNUNG',look(19,'176453',true)),{keep:true}),
    para(run('Ergebnisblatt',look(52,'172E2B',true)),{keep:true,after:110}),
    para(run(model.project,look(25,'176453',true)),{keep:true}),
    para(run(model.computed+'  ·  '+model.status,look(25,'176453',true)),{after:180}),
  ]
  const borders=['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="5" w:color="CBDCD7"/>').join('')
  for(const s of model.sections){
    lines.push(para(run(s.title,look(24,'176453',true)),{keep:true,before:130}))
    lines.push('<w:tbl><w:tblPr><w:tblW w:w="9950" w:type="dxa"/><w:tblBorders>'+borders+'</w:tblBorders><w:tblCellMar><w:top w:w="55" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="55" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="3050"/><w:gridCol w:w="6900"/></w:tblGrid>'+s.rows.map(([k,v])=>'<w:tr><w:trPr><w:cantSplit/></w:trPr>'+cell(3050,'E2F2EB',run(k,look(20,'172E2B',true)))+cell(6900,'FFFFFF',value(v))+'</w:tr>').join('')+'</w:tbl>')
  }
  lines.push(...model.notes.map((s,i)=>para(run(s,look(18,'4B625D')),{before:i===0?160:0})))
  const page='<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="950" w:right="970" w:bottom="950" w:left="970"/></w:sectPr>'
  const doc=prolog+'<w:document xmlns:w="'+wordNS+'" xmlns:r="'+officeNS+'"><w:body>'+lines.join('')+page+'</w:body></w:document>'
  return {
    '[Content_Types].xml':prolog+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':prolog+'<Relationships xmlns="'+relNS+'"><Relationship Id="rId1" Type="'+officeNS+'/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':doc,
    'word/_rels/document.xml.rels':prolog+'<Relationships xmlns="'+relNS+'">'+rels.join('')+'</Relationships>'
  }
}
// Minimal ZIP store encoding for browser-local DOCX, without third-party scripts.
function crc32(data){
  let c=0xffffffff
  for(const b of data){
    c^=b
    for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
  }
  return (c^0xffffffff)>>>0
}
function buffer(n){const data=new Uint8Array(n);const v=new DataView(data.buffer);return {data,u16:(o,x)=>v.setUint16(o,x,true),u32:(o,x)=>v.setUint32(o,x,true)}}
export function makeDocx(model){
  const files=Object.entries(docFiles(model))
  const local=[], central=[]
  let offset=0,cdSize=0
  for(const [path,content] of files){
    const name=encoder.encode(path), bytes=encoder.encode(content), crc=crc32(bytes)
    const head=buffer(30), cd=buffer(46)
    head.u32(0,0x04034b50);head.u16(4,20);head.u16(12,33);head.u32(14,crc);head.u32(18,bytes.length);head.u32(22,bytes.length);head.u16(26,name.length)
    cd.u32(0,0x02014b50);cd.u16(4,20);cd.u16(6,20);cd.u16(14,33);cd.u32(16,crc);cd.u32(20,bytes.length);cd.u32(24,bytes.length);cd.u16(28,name.length);cd.u32(42,offset)
    local.push(head.data,name,bytes);central.push(cd.data,name)
    offset+=30+name.length+bytes.length
    cdSize+=46+name.length
  }
  const tail=buffer(22)
  tail.u32(0,0x06054b50);tail.u16(8,files.length);tail.u16(10,files.length);tail.u32(12,cdSize);tail.u32(16,offset)
  const result=new Uint8Array(offset+cdSize+22)
  let pos=0
  for(const part of [...local,...central,tail.data]){result.set(part,pos);pos+=part.length}
  return result
}

