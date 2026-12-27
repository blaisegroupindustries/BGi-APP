window.BGIt=(()=>{
const A=()=>window.BGI,q=s=>document.querySelector(s),b=(t,a="",c="")=>`<button class="gb ${c}" ${a}>${t}</button>`;
let people=[];const me=()=>people.find(p=>p.id==A().user.id)?.nome||A().user.email.split("@")[0];
const name=id=>people.find(p=>p.id==id)?.nome||"Equipa",today=()=>new Date().toISOString().slice(0,10);
const send=async(body,to,kind="aviso",ref=null)=>{const{error}=await A().sb.from("app_msgs").insert({body,to_id:to||null,kind,ref,from_nome:me()});if(error)alert("Não foi enviado: "+error.message);return !error};
async function load(){const[p,m]=await Promise.all([A().sb.rpc("app_people"),A().sb.from("app_msgs").select("*").order("id",{ascending:false}).limit(100)]);people=p.data||[];return{msgs:m.data||[],error:p.error||m.error}}
async function home(){const s=document.createElement("button");s.className="gb p";s.textContent="Equipa";s.onclick=()=>open("tarefas");q("main").appendChild(s);
const{msgs,error}=await load();if(error)return;const n=msgs.filter(x=>x.from_id!=A().user.id&&x.id>+(localStorage.bgiseen||0)).length;if(n)s.textContent=`Equipa (${n} por ler)`;
if(A().role=="admin"&&people.length){const t=people.map(p=>p.nome).join(", ");if(S.cfg.team!=t){S.cfg.team=t;save()}}}
async function open(tab){A().box("<p>A carregar...</p>");const{msgs,error}=await load();
if(error){A().box(`<h1>Equipa</h1><p>${esc(error.message)}. Corra o 7-equipa.sql.</p>${b("Voltar",'id="tv"')}`);q("#tv").onclick=A().open_;return}
const opts=`<select id="tw"><option value="">Toda a equipa</option>${people.map(p=>`<option value="${p.id}">${esc(p.nome)}</option>`).join("")}</select>`;
const when=x=>new Date(x).toLocaleString("pt-PT",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
const msg=x=>`<div class="gr"><b>${esc(x.from_nome||name(x.from_id))}</b> para ${x.to_id?esc(name(x.to_id)):"todos"} · ${when(x.created)}<br>${esc(x.body)}${x.from_id!=A().user.id&&x.kind!="chat"?b("Confirmar que vi",`data-ack="${x.id}"`):""}</div>`;
const open_=S.tasks.filter(t=>!t.done).sort((a,c)=>(a.d||"9")<(c.d||"9")?-1:1);
const task=t=>`<div class="gr"><b>${esc(t.t)}</b><br>${esc(t.own||"Equipa")}${t.d?" · "+esc(t.d)+(t.d<today()?" · EM ATRASO":""):""}${t.pr=="Alta"?" · Urgente":""}${msgs.filter(m=>m.ref==String(t.id)&&m.kind=="comentario").reverse().map(m=>`<br><i>${esc(m.from_nome)}: ${esc(m.body)}</i>`).join("")}${b("Concluir",`data-done="${t.id}"`)}${b("Comentar",`data-com="${t.id}"`)}${b("Lembrar",`data-nudge="${t.id}"`)}</div>`;
let body="";
if(tab=="tarefas"){const mine=open_.filter(t=>t.assignee==A().user.id||t.own==me()),rest=open_.filter(t=>!mine.includes(t));
body=`<h2>Delegar tarefa</h2><input id="tt" placeholder="O que há a fazer?">${opts}<input id="td" type="date"><label><input id="tu" type="checkbox" style="width:auto"> Urgente</label>${b("Delegar e notificar",'id="tg"',"p")}
<h2>Carga da equipa</h2>${people.map(p=>`<p>${esc(p.nome)}: ${open_.filter(t=>t.own==p.nome).length} abertas, ${open_.filter(t=>t.own==p.nome&&t.d&&t.d<today()).length} em atraso</p>`).join("")}
<h2>As minhas tarefas (${mine.length})</h2>${mine.map(task).join("")||"<p>Nada pendente.</p>"}<h2>Outras (${rest.length})</h2>${rest.map(task).join("")}`}
if(tab=="avisos")body=`<h2>Enviar notificação</h2>${opts}<textarea id="tt" rows="3" placeholder="Escreva o aviso"></textarea>${b("Enviar",'id="ta"',"p")}${msgs.filter(x=>x.kind!="chat").map(msg).join("")}`;
if(tab=="chat"){body=`${msgs.filter(x=>x.kind=="chat").slice(0,40).reverse().map(msg).join("")||"<p>Sem mensagens.</p>"}<textarea id="tt" rows="2" placeholder="Mensagem para a equipa"></textarea>${b("Enviar",'id="tc"',"p")}${b("Actualizar",'id="tr"')}`}
if(msgs[0])localStorage.bgiseen=msgs[0].id;
A().box(`<h1>Equipa</h1>${b("Tarefas",'data-tab="tarefas"')}${b("Avisos",'data-tab="avisos"')}${b("Conversa",'data-tab="chat"')}${body}${b("Voltar",'id="tv"')}`);
const g=q("#gate"),val=()=>q("#tt").value.trim(),on=(s,f)=>g.querySelectorAll(s).forEach(e=>e.onclick=()=>f(e));
on("#tv",()=>{A().open_();draw()});on("[data-tab]",e=>open(e.dataset.tab));on("#tr",()=>open("chat"));
on("#ta",async()=>{if(val()&&await send(val(),q("#tw").value))open("avisos")});
on("#tc",async()=>{if(val()&&await send(val(),null,"chat"))open("chat")});
on("#tg",async e=>{const to=q("#tw").value,t={id:Date.now(),t:val(),d:q("#td").value||today(),own:to?name(to):"Equipa",assignee:to||null,by:A().user.id,pr:q("#tu").checked?"Alta":"Normal"};if(!t.t)return alert("Escreva a tarefa.");e.disabled=true;S.tasks.push(t);save();await send(`${t.t} (até ${t.d})${t.pr=="Alta"?" - URGENTE":""}`,to,"tarefa",String(t.id));open("tarefas")});
const find=id=>S.tasks.find(t=>String(t.id)==id);
on("[data-done]",async e=>{const t=find(e.dataset.done);t.done=true;save();if(t.by&&t.by!=A().user.id)await send("Concluída: "+t.t,t.by);open("tarefas")});
on("[data-com]",async e=>{const t=find(e.dataset.com),c=prompt("Comentário");if(c&&await send(c,t.assignee==A().user.id?t.by:t.assignee,"comentario",String(t.id)))open("tarefas")});
on("[data-nudge]",async e=>{const t=find(e.dataset.nudge);if(await send("Lembrete: "+t.t,t.assignee,"tarefa",String(t.id)))alert("Lembrete enviado.")});
on("[data-ack]",async e=>{const m=msgs.find(x=>x.id==e.dataset.ack);if(await send("Visto: "+m.body.slice(0,80),m.from_id)){e.textContent="Confirmado";e.disabled=true}})}
return{home}})();
