import {createServer} from 'node:http'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {randomUUID} from 'node:crypto'

const repo='nextlevelcyber/Joanna-Journal-Data'
const api='repos/'+repo
const path=api+'/contents/journal.json'
const folder=join(homedir(),'.joanna-journal')
mkdirSync(folder,{recursive:true,mode:0o700})
const file=join(folder,'state.json')
const run=promisify(execFile)
async function gh(...args){
 const {stdout}=await run('gh',args,{timeout:15000,maxBuffer:4000000})
 return stdout.trim()
}
async function verify(){
 const info=JSON.parse(await gh('api',api))
 if(info.visibility!=='private'||info.full_name!==repo) throw Error('Private repository required')
 return info
}
if(process.argv.includes('--setup')){
 if(await gh('api','user','--jq','.login')!=='nextlevelcyber') throw Error('Sign in as the repository owner')
 try{await verify()}catch{
  await gh('repo','create',repo,'--private','--add-readme')
 }
 await verify()
 console.log('Private repository verified.')
 process.exit(0)
}
let state=existsSync(file)?JSON.parse(readFileSync(file)):null
function persist(next){
 writeFileSync(file+'.new',JSON.stringify(next),{mode:0o600})
 renameSync(file+'.new',file)
 state=next
}
let status='Checking backup…', busy=false
async function sync(){
 if(busy)return
 busy=true
 try{
  await verify()
  if(!state){
   const files=JSON.parse(await gh('api',api+'/contents'))
   const item=files.find(f=>f.name==='journal.json')
   const data=item?JSON.parse(await gh('api',path,'-H','Accept: application/vnd.github.raw+json')):{}
   persist({data,sha:item?.sha,revision:0,dirty:false})
  }
  if(state.dirty){
   const snapshot=state
   const body={message:'Save journal',sha:snapshot.sha,content:Buffer.from(JSON.stringify(snapshot.data)).toString('base64')}
   const request=run('gh',['api',path,'-X','PUT','--input','-'],{timeout:20000})
   request.child.stdin.on('error',()=>{})
   request.child.stdin.end(JSON.stringify(body))
   const result=JSON.parse((await request).stdout)
   persist({...state,sha:result.content.sha,dirty:state.revision!==snapshot.revision})
  }
  status=state.dirty?'Backup pending':'Private backup connected'
 }catch{
  status=state?'Saved locally · backup paused':'Run npm run setup and check GitHub access'
 }finally{busy=false}
}
await sync()
setInterval(sync,60000)
const host='127.0.0.1:4387'
const token=randomUUID()
const assets=new Map()
function add(name,type){assets.set('/'+name,[type,readFileSync('dist/'+name)])}
import {readdirSync} from 'node:fs'
for(const name of readdirSync('dist/assets')){
 const type={js:'text/javascript',css:'text/css',woff:'font/woff',woff2:'font/woff2',svg:'image/svg+xml'}[name.split('.').pop()]
 if(type)add('assets/'+name,type)
}
const html=readFileSync('dist/index.html','utf8').replace('<header>', '<meta name="journal" content="'+token+'"><header>')
assets.set('/',['text/html; charset=utf-8',html])
let timer
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 const fail=code=>res.writeHead(code).end()
 if(req.headers.host!==host)return fail(403)
 if(assets.has(req.url)){
  const [type,body]=assets.get(req.url)
  return res.writeHead(200,{'Content-Type':type}).end(body)
 }
 if(req.url!=='/data'||req.headers['x-journal']!==token)return fail(403)
 try{
  if(req.method==='POST'){
   if(!state||req.headers.origin!=='http://'+host)return fail(403)
   let raw=''
   req.setEncoding('utf8')
   for await(const part of req){raw+=part;if(raw.length>2000000)return fail(413)}
   const {revision,data}=JSON.parse(raw)
   if(revision!==state.revision)return fail(409)
   persist({...state,data,revision:revision+1,dirty:true})
   status='Saved locally · backup pending'
   clearTimeout(timer)
   timer=setTimeout(sync,1500)
  }
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify({data:state?.data,revision:state?.revision,status}))
 }catch{fail(500)}
}).listen(4387,'127.0.0.1',()=>console.log('Open http://'+host))
