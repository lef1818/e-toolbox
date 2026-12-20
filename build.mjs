import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
mkdirSync('dist',{recursive:true})
const hash=createHash('sha256')
for(const name of ['index.html','script.js','math.mjs','cables.mjs','cable-ui.mjs','cable-calc.mjs','report-docx.mjs','report-ui.mjs','style.css','manifest.webmanifest','180.png','192.png','512.png']){
  const data=readFileSync(name)
  hash.update(name).update(data)
  writeFileSync('dist/'+name,data)
}
const worker=readFileSync('sw.js','utf8')
const version=hash.update(worker).digest('hex')
writeFileSync('dist/sw.js',worker.replace("prefix+'3'", "prefix+'"+version+"'"))
