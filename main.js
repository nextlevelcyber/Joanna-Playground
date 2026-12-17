import '@fontsource/nunito/700.css'
import '@fontsource/nunito/900.css'
import './style.css'

const main=document.querySelector('main')
const lang=document.querySelector('#lang')
let zh=false
const t=(en,cn)=>zh?cn:en
const token=document.querySelector('meta[name=journal]')?.content
const banner=document.createElement('div')
main.before(banner)
let state,failed=false,queue=Promise.resolve()
async function request(body){
 const response=await fetch('/data',{headers:{'X-Journal':token},method:body?'POST':'GET',body})
 if(!response.ok)throw Error()
 return response.json()
}
function update(key,data){
 state.data[key]=data
 const snapshot=JSON.stringify(state.data)
 banner.textContent='Saving…'
 queue=queue.then(async()=>{
  if(failed)return
  const result=await request('{"revision":'+state.revision+',"data":'+snapshot+'}')
  state.revision=result.revision
  banner.textContent=result.status
 }).catch(()=>{
  failed=true
  banner.textContent='Save failed. Copy recent notes before reloading.'
 })
}
const read=key=>token?(state.data[key]||[]):JSON.parse(localStorage.getItem('vet:'+key)||'[]')
function save(key,data){
 if(token){if(failed)return false;update(key,data);return true}
 try{localStorage.setItem('vet:'+key,JSON.stringify(data));return true}
 catch{alert(t('Could not save. Copy your notes first.','無法儲存，請先複製筆記。'));return false}
}
const missions=[
 ['Read an animal book for 15 minutes','讀十五分鐘動物書'],
 ['Learn five new animal words','學五個動物英文單字'],
 ['Draw an animal and label its parts','畫動物並標出身體部位'],
 ['Ask a science question','問一個科學問題'],
 ['Watch a short animal documentary','看一段動物紀錄片'],
 ['Explore nature with family','和家人一起觀察大自然'],
 ['Write 3–5 sentences in your journal','寫三到五句日記']
]
function render(){
 const page=location.hash.slice(1)||'home'
 document.documentElement.lang=zh?'zh-Hant':'en'
 lang.textContent=zh?'English':'中文'
 document.querySelectorAll('nav a').forEach((a,i)=>{
  a.classList.toggle('active',a.hash==='#'+page)
  a.textContent=t(['Home','My Journal','Animals','My Dream'][i],['首頁','我的日記','動物圖鑑','我的夢想'][i])
 })
 if(page==='dream'){
 main.innerHTML='<h1>'+t('My path to becoming a vet','我的獸醫夢')+'</h1>'
 for(const [age,en,cn] of [
 ['8–10','Watch animals from a distance. Draw what they do.','遠遠觀察動物，畫下牠們的動作。'],
 ['11–12','Make a book of animal facts. What still puzzles me?','製作動物小百科，記下還想知道的事。'],
 ['13–16','Explore biology and chemistry. Save my favourite science projects.','探索生物和化學，收藏喜歡的科學作品。'],
 ['17–18','Compare study paths and visit an open day.','比較升學選擇，參加大學開放日。'],
 ['19–24','Explore veterinary degrees and supervised animal care.','探索獸醫學位，學習在指導下照顧動物。'],
 ['23–25','Check Singapore’s current licensing rules before practising.','執業前確認新加坡最新的獸醫執照規定。'],
 ['25+','Could I care for pets, farm animals or wildlife?','我想照顧寵物、農場動物還是野生動物？']
 ])main.innerHTML+='<article><b>'+age+'</b> · '+t(en,cn)+'</article>'
 main.innerHTML+='<aside>💌 '+t('Dear Joanna, stay curious and kind. It’s okay if your dream changes.','親愛的 Joanna，保持好奇和善良。夢想改變了也沒關係。')+'</aside>'
 return
 }
 if(page==='animals'||page==='journal'){
 const animal=page==='animals'
 const items=read(page)
 main.innerHTML='<h1>'+ (animal?t('My animal book','動物圖鑑'):t('My journal','我的日記'))+'</h1><article><form><input type="text" required pattern=".*\\S.*" placeholder="'+(animal?t('Animal name','動物名稱'):t('Entry title','日記標題'))+'"><textarea rows="5" required placeholder="'+(animal?t('Where does it live? What does it eat?','牠住在哪裡？吃什麼？'):t('Today I noticed… I wonder…','今天我發現… 我想知道…'))+'"></textarea><button>'+t('Save','儲存')+'</button></form><p>'+(token?'Local journal · private backup status above':t('Saved only in this browser on this device.','只儲存在這台裝置的這個瀏覽器。'))+'</p></article>'
 const form=main.querySelector('form')
 form.onsubmit=e=>{
 e.preventDefault()
 const [title,note]=form.elements
 if(!note.value.trim())return note.focus()
 if(save(page,[[title.value,note.value,new Date().toLocaleDateString()],...items]))render()
 }
 items.forEach(([title,note,date],i)=>{
 const card=document.createElement('article')
 card.innerHTML='<small></small><h2></h2><p></p><button>'+t('Delete','刪除')+'</button>'
 ;[date,title,note].forEach((v,j)=>card.children[j].textContent=v)
 card.lastChild.onclick=()=>{if(confirm(t('Delete this page?','刪除這一頁？'))&&save(page,items.filter((_,j)=>i!==j)))render()}
 main.append(card)
 })
 return
 }
 const monday=new Date()
 monday.setDate(monday.getDate()-(monday.getDay()+6)%7)
 const week='week'+monday.toDateString()
 const checks=read(week)
 const count=checks.filter(Boolean).length
 main.innerHTML=`<section><small>✦ ${t('FUTURE VET CLUB','未來獸醫俱樂部')}</small><h1>${t('Joanna’s Little<br>Vet Journal','Joanna 的<br>小獸醫日記')}</h1><p>${t('One little discovery at a time.','每天都有一個小發現。')}</p><button id="write">✎  ${t('Write a new entry','寫新日記')}</button></section>
 <div class="grid"><article><div class="row"><h2>${t('Weekly missions','每週任務')}</h2><b>${count}/7</b></div><progress max="7" value="${count}"></progress>
 ${missions.map((m,i)=>'<label><input type="checkbox" '+(checks[i]?'checked':'')+'><b>'+t('Mon Tue Wed Thu Fri Sat Sun'.split(' ')[i],'週'+'一二三四五六日'[i])+'</b>'+t(...m)+'</label>').join('')}
 <small>${t('A fresh list every Monday','每週一自動更新')}</small></article>
 <div><aside><em>🦦</em><h2>${t('Otter fact','水獺小知識')}</h2>${t('Smooth-coated otters live in Singapore. Their webbed feet help them swim. Can you draw one?','新加坡的滑獺用有蹼的腳游泳。你能畫一隻嗎？')}</aside>
 <aside><h2>${t('My badges','我的徽章')}</h2>${[[count===7,'⭐','Super week','任務達人'],[read('journal').length,'📖','First entry','第一篇日記'],[read('animals').length,'🐾','Animal explorer','動物探索家']].map(([ok,icon,en,cn])=>'<p>'+(ok?icon:'○')+' '+t(en,cn)+'</p>').join('')}</aside></div></div>`
 document.querySelector('#write').onclick=()=>location.hash='journal'
 main.querySelectorAll('input').forEach((box,i)=>box.onchange=()=>{checks[i]=box.checked;save(week,checks);render();main.querySelectorAll('input')[i].focus({preventScroll:true})})
}
async function boot(){
 if(token){
  try{
   state=await request()
   banner.textContent=state.status
   if(!state.data)return
   setInterval(async()=>{
    const pending=queue
    await pending
    if(failed)return
    try{
     const result=await request()
     if(queue===pending)banner.textContent=result.revision===state.revision?result.status:'Another tab changed this journal. Reload before editing.'
    }catch{banner.textContent='Local server disconnected'}
   },4000)
  }catch{banner.textContent='Start the local journal server and reload.';return}
 }
lang.onclick=()=>{zh=!zh;render()}
window.onhashchange=()=>{render();scrollTo(0,0)}
render()

}
boot()
