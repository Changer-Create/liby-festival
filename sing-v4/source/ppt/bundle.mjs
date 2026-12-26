// Rebuild only when updating the vendored parser. No npm install at app build or runtime.
// node bundle.mjs <temporary npm project> [path to esbuild executable]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve, join } from 'node:path'
const cwd=resolve(process.argv[2]||'.'), exe=process.argv[3]||'esbuild'
const read=(lib,file)=>readFileSync(join(cwd,'node_modules',lib,file),'utf8')
const libraries={'@web-ppt/core':'0.8.0',fflate:'0.8.2'}
const notices=Object.entries(libraries).map(([lib,version])=>{
 const meta=JSON.parse(read(lib,'package.json'))
 if(meta.version!==version||meta.license!=='MIT')throw Error('Check dependency '+lib)
 return lib+' '+version+'\n'+read(lib,'LICENSE').trim()
})
const version=spawnSync(exe,['--version'],{cwd,encoding:'utf8'})
if(version.stdout?.trim()!=='0.28.2')throw Error('Expected esbuild 0.28.2')
const input="export {parse,layoutText,renderElementToSvg,renderSlideToSvg,placeGroupChild,readImageMetadata} from '@web-ppt/core'"
const job=spawnSync(exe,['--bundle','--platform=browser','--target=es2022','--format=iife',
 '--global-name=engine','--minify','--charset=utf8','--legal-comments=none'],{cwd,encoding:'utf8',input,maxBuffer:4e6})
if(job.status!==0)throw Error(job.stderr)
const dir=new URL('../../console/ppt/',import.meta.url)
mkdirSync(dir,{recursive:true})
// The trusted factory is loaded only for import. Only the isolated worker runs the parser.
const source='/* Built with source/ppt/bundle.mjs\n'+notices.join('\n\n')+'\n*/\nfunction eventStagePptEngine(){\n'+job.stdout.trim()+'\nreturn engine\n}\n'
if(/<\/script\b/i.test(source))throw Error('Not safe for inline desktop bundle')
writeFileSync(new URL('engine-0.8.0.js',dir),source)
