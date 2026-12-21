const $ = id => document.getElementById(id);
let settings = {url:localStorage.getItem('rag-url') || 'http://127.0.0.1:8000',key:''};
let chats = [];
try { chats=JSON.parse(localStorage.getItem('rag-conversations-v1') || '[]'); if(!Array.isArray(chats)) chats=[]; } catch {}
let active = chats[0]?.id;
let busy = false;
const getChat = () => chats.find(c => c.id === active);
function save(){ try { localStorage.setItem('rag-conversations-v1',JSON.stringify(chats)); } catch {} }
function newChat(){active=null;render();$('question').focus();}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function render(){
  const chat=getChat();
  $('welcome').hidden=!!chat?.messages.length;
  $('history').replaceChildren();
  for(const c of chats){
    const row=el('div','history-row'+(c.id===active?' active':''));
    const title=el('button','history-title',c.title);title.onclick=()=>{active=c.id;render();$('sidebar').classList.remove('open');};
    const del=el('button','delete','×');del.setAttribute('aria-label','Delete '+c.title);
    del.onclick=()=>{if(!confirm('Delete this conversation?'))return;chats=chats.filter(x=>x.id!==c.id);if(active===c.id)active=null;save();render();};
    row.append(title,del);$('history').append(row);
  }
  $('messages').replaceChildren();
  for(const m of chat?.messages||[]){
    const row=el('article','message '+m.role);
    if(m.role==='user')row.append(el('div','bubble',m.text));
    else{
      row.append(el('div','avatar','✳'));
      const content=el('div','answer'+(m.error?' error':''));
      content.append(el('div','answer-name','RAG assistant'),el('div','answer-text'+(m.pending?' loading':''),m.text));
      if(m.chunks?.length){
        const details=el('details','sources');details.append(el('summary','',m.chunks.length+' retrieved document chunks'));
        m.chunks.forEach((chunk,i)=>{const source=el('div','source');const score=m.scores?.[i];source.append(el('span','source-label','Chunk '+(i+1)+(typeof score==='number'?' · API score: '+score.toFixed(4):'')),document.createTextNode(String(chunk)));details.append(source);});content.append(details);
      }
      row.append(content);
    }
    $('messages').append(row);
  }
  $('send').disabled=busy||!$('question').value.trim();
  $('conversation').scrollTop=$('conversation').scrollHeight;
}
function status(text,kind){$('status').textContent=text;$('dot').className=kind||'';}
async function api(route,data){
  const res=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const payload=await res.json();
  if(!res.ok)throw Error(typeof payload.detail==='string'?payload.detail:'API request failed ('+res.status+')');
  return payload;
}
function openSettings(){ $('url').value=settings.url;$('key').value=settings.key;$('configStatus').textContent='';$('dialog').showModal(); }
$('settings').onclick=openSettings;
$('closeSettings').onclick=()=> $('dialog').close();
$('config').onsubmit=e=>{e.preventDefault();settings={url:$('url').value.trim().replace(/\/?docs\/?$/,'').replace(/\/$/,''),key:$('key').value.trim()};localStorage.setItem('rag-url',settings.url);status('API not checked');$('dialog').close();$('question').focus();};
$('check').onclick=async()=>{ $('configStatus').textContent='Checking…';try{await api('check',{url:$('url').value.trim()});$('configStatus').textContent='API reachable. Key will be verified when you ask a question.';status('API reachable','ok');}catch(e){$('configStatus').textContent=e.message;status('API unavailable','bad');} };
$('newChat').onclick=()=>{newChat();$('sidebar').classList.remove('open');};
$('menu').onclick=()=> $('sidebar').classList.toggle('open');
$('closeSide').onclick=()=> $('sidebar').classList.remove('open');
$('suggestions').onclick=e=>{const b=e.target.closest('button');if(b){$('question').value=b.firstChild.textContent.trim();resize();$('question').focus();}};
function resize(){const q=$('question');q.style.height='auto';q.style.height=Math.min(160,q.scrollHeight)+'px';$('send').disabled=busy||!q.value.trim();}
$('question').oninput=resize;
$('question').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!busy&&$('question').value.trim())$('form').requestSubmit();}};
$('form').onsubmit=async e=>{
  e.preventDefault();const question=$('question').value.trim();if(!question||busy)return;
  if(!settings.key){openSettings();$('configStatus').textContent='Enter your API key first.';return;}
  let chat=getChat();
  if(!chat){chat={id:crypto.randomUUID(),title:question.slice(0,55),messages:[]};chats.unshift(chat);active=chat.id;}
  chat.messages.push({role:'user',text:question});save();
  const reply={role:'assistant',text:'Searching your document…',pending:true};
  chat.messages.push(reply);busy=true;$('question').value='';resize();render();
  try{const data=await api('query',{...settings,question});reply.text=typeof data.answer==='string'?data.answer:'No answer received from API.';reply.chunks=Array.isArray(data.retrieved_chunks)?data.retrieved_chunks:[];reply.scores=Array.isArray(data.similarity_scores)?data.similarity_scores:[];status('API connected','ok');}
  catch(err){reply.text=err.message;reply.error=true;status('Request failed','bad');}
  finally{reply.pending=false;busy=false;save();render();$('question').focus();}
};
render();
