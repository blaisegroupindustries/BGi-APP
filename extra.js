window.BGIx=(()=>{
const A=()=>window.BGI,q=s=>document.querySelector(s),v=i=>q("#"+i).value.trim(),n=x=>Number(x).toLocaleString("pt-PT"),gate=()=>q("#gate .gin");
const add=(where,html)=>{const d=document.createElement("div");d.innerHTML=html;where.appendChild(d);return d};
const b=(t,c="")=>`<button class="gb ${c}">${t}</button>`;
const fail=r=>r.error&&(alert("Falhou: "+r.error.message),true);
/* painel do administrador */
async function home(){if(A().role!="admin")return;const main=q("main");const s=document.createElement("section");s.className="box";s.id="dash";s.innerHTML="<h2>Este mês</h2><p>A carregar...</p>";main.appendChild(s);
const sb=A().sb,R=await Promise.all([sb.from("invoices").select("*"),sb.from("deliverables").select("status"),sb.from("messages").select("process_id,from_admin,created").order("created"),sb.from("app_expenses").select("*")]);
const[I,D,M,E]=R.map(r=>r.data||[]),now=new Date().toISOString(),m=now.slice(0,7),sum=a=>a.reduce((t,x)=>t+ +x.amount,0);
const got=sum(I.filter(i=>i.status=="pago"&&i.paid_at?.startsWith(m)&&(i.currency||"MZN")=="MZN")),out=sum(E.filter(e=>e.day.startsWith(m))),last={};M.forEach(x=>last[x.process_id]=x.from_admin);
s.innerHTML=`<h2>Este mês</h2><p>Recebido: <b>${n(got)} MT</b><br>Despesas: <b>${n(out)} MT</b><br>Lucro: <b>${n(got-out)} MT</b></p><p>Facturas em atraso: <b>${I.filter(i=>i.status!="pago"&&i.due&&i.due<now.slice(0,10)).length}</b><br>Comprovativos por confirmar: <b>${I.filter(i=>i.status=="em verificação").length}</b><br>Entregas por aprovar: <b>${D.filter(d=>d.status=="pendente").length}</b><br>Conversas por responder: <b>${Object.values(last).filter(a=>!a).length}</b></p>${R[3].error?"<p>Falta correr o 6-novidades.sql.</p>":""}`;
const x=add(s,b("Propostas")+b("Despesas"));const[p,d]=x.querySelectorAll("button");p.onclick=proposals;d.onclick=expenses}
async function list(title,table,form,row,save){A().box("<p>A carregar...</p>");const r=await A().sb.from(table).select("*").order("id",{ascending:false});
A().box(`<h1>${title}</h1>${r.error?`<p>${esc(r.error.message)}</p>`:""}${form}${b("Guardar","p")}${(r.data||[]).map(x=>`<div class="gr">${row(x)}<button class="gb" data-del="${x.id}">Apagar</button></div>`).join("")}${b("Voltar")}`);
const all=gate().querySelectorAll(":scope>button");all[0].onclick=async()=>{const o=save();if(!o)return alert("Preencha os campos.");if(!fail(await A().sb.from(table).insert(o)))list(title,table,form,row,save)};all[all.length-1].onclick=A().open_;
gate().querySelectorAll("[data-del]").forEach(e=>e.onclick=async()=>{if(confirm("Apagar?")&&!fail(await A().sb.from(table).delete().eq("id",e.dataset.del)))list(title,table,form,row,save)})}
const proposals=()=>list("Propostas","app_proposals",`<input id="pe" type="email" placeholder="E-mail do cliente"><input id="pt" placeholder="Serviço"><textarea id="pd" rows="3" placeholder="O que está incluído"></textarea><input id="pa" type="number" placeholder="Valor em MZN">`,x=>`<b>${esc(x.title)}</b> · ${n(x.amount)} MT · ${esc(x.status)}<br>${esc(x.client_email)}`,()=>v("pe")&&v("pt")&&+v("pa")>0&&{client_email:v("pe").toLowerCase(),title:v("pt"),descr:v("pd"),amount:+v("pa")});
const expenses=()=>list("Despesas","app_expenses",`<input id="ed" placeholder="Descrição"><input id="ea" type="number" placeholder="Valor em MZN">`,x=>`${esc(x.descr)} · ${n(x.amount)} MT<br>${esc(x.day)}`,()=>v("ed")&&+v("ea")>0&&{descr:v("ed"),amount:+v("ea")});
/* cliente */
async function client(){const r=await A().sb.from("app_proposals").select("*").eq("status","enviada"),g=gate();
(r.data||[]).forEach(p=>{const d=add(g,`<div class="gr"><h2>Proposta: ${esc(p.title)}</h2><p>${esc(p.descr||"")}<br><b>${n(p.amount)} MT</b></p>${b("Aceitar","p")}${b("Recusar")}</div>`);
d.querySelectorAll("button").forEach((e,i)=>e.onclick=async()=>{if(confirm(i?"Recusar a proposta?":"Aceitar a proposta? Será criado o projecto e a factura.")&&!fail(await A().sb.rpc("app_answer",{p_id:p.id,p_ok:!i})))A().client()});g.prepend(d)});
const m=add(g,`<h2>Marcar reunião</h2><input id="md" type="datetime-local">${b("Pedir reunião")}`);m.querySelector("button").onclick=async()=>{if(!v("md"))return alert("Escolha o dia e a hora.");if(!fail(await A().sb.from("app_requests").insert({texto:"Pedido de reunião: "+v("md").replace("T"," às ")})))A().client()}}
/* projecto */
function project(x,inv,id){const g=gate(),adm=A().role=="admin",sb=A().sb,again=()=>A().project(id,A().open_);
const top=document.createElement("div");top.innerHTML=`<div style="height:12px;background:var(--l);border-radius:6px"><div style="height:12px;border-radius:6px;background:#2563eb;width:${Math.min(100,+x.progress||0)}%"></div></div><p>Fase actual: <b>${esc(x.stage||"Briefing")}</b></p>`;g.children[1].after(top);
const say=async body=>{if(!fail(await sb.from("messages").insert({process_id:id,body,from_admin:adm})))again()};
if(adm){const late=inv.find(i=>i.status=="pendente");const d=add(g,(late?b("Lembrar o cliente do pagamento"):"")+b("Criar tarefas do modelo"));const k=d.querySelectorAll("button");
if(late)k[0].onclick=()=>say(`Lembrete: há um pagamento de ${late.amount} ${late.currency||"MZN"} por fazer.`);
k[k.length-1].onclick=()=>{const t=prompt("Modelo: 1 Logótipo, 2 Website, 3 Redes sociais");const list={1:["Briefing","Propostas de logótipo","Revisões","Entrega dos ficheiros"],2:["Briefing e conteúdos","Desenho","Construção","Testes","Publicação"],3:["Calendário do mês","Criar publicações","Aprovação","Publicar","Relatório"]}[t];if(!list)return;
list.forEach((s,i)=>S.tasks.push({id:Date.now()+i,t:`${s} - ${x.title}`,d:new Date(Date.now()+(i+1)*3*864e5).toISOString().slice(0,10),own:"Equipa",pr:"Normal"}));save();alert(list.length+" tarefas criadas, uma de 3 em 3 dias.")};return}
inv.filter(i=>i.status!="pago").forEach(i=>{const d=add(g,`<div class="gr"><b>Comprovativo: ${esc(i.amount)} ${esc(i.currency||"MZN")}</b><input type="file" accept="image/*,.pdf"><input placeholder="Referência M-Pesa ou e-Mola">${b("Enviar comprovativo","p")}</div>`);
const[f,ref]=d.querySelectorAll("input");d.querySelector("button").onclick=async()=>{const file=f.files[0];if(!file||!ref.value.trim())return alert("Escolha o ficheiro e escreva a referência.");const path=`${id}/${Date.now()}-${file.name.replace(/[^\w.-]/g,"_")}`;
if(fail(await sb.storage.from("files").upload(path,file))||fail(await sb.from("files").insert({process_id:id,name:"Comprovativo - "+file.name,path,from_admin:false}))||fail(await sb.rpc("submit_payment",{i:i.id,r:ref.value.trim()})))return;again()}});
const br=add(g,`<h2>Briefing</h2><textarea rows="2" placeholder="O que faz a sua empresa?"></textarea><textarea rows="2" placeholder="Para quem vende?"></textarea><textarea rows="2" placeholder="O que espera deste projecto?"></textarea>${b("Enviar briefing")}`);
br.querySelector("button").onclick=()=>{const a=[...br.querySelectorAll("textarea")].map(t=>t.value.trim());if(!a.join(""))return;say(`Briefing\nEmpresa: ${a[0]}\nPúblico: ${a[1]}\nObjectivo: ${a[2]}`)};
if(+x.progress>=100){const r=add(g,`<h2>Avalie o nosso trabalho</h2><select>${[5,4,3,2,1].map(i=>`<option value="${i}">${i} de 5</option>`).join("")}</select><textarea rows="2" placeholder="Comentário"></textarea>${b("Enviar avaliação")}`);r.querySelector("button").onclick=()=>say(`Avaliação: ${r.querySelector("select").value} de 5. ${r.querySelector("textarea").value}`)}}
return{home,client,project,proposals,expenses}})();
