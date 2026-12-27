window.BGIw=(()=>{
const A=()=>window.BGI,q=s=>document.querySelector(s),each=(s,f)=>q("#gate").querySelectorAll(s).forEach(f);
const toast=t=>{const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),4000)};
window.alert=toast;
const ICON={casa:"M3 11l9-8 9 8M5 10v10h14V10",pasta:"M3 6h6l2 2h10v11H3z",mais:"M12 5v14M5 12h14",eu:"M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-5 15-5 16 0"};
const ic=n=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[n]}"/></svg>`;
const SERV=[["Site","Um site rápido no telemóvel, para os clientes o encontrarem.","hero-laptop"],["Logótipo","Uma marca que se reconhece em qualquer lado.","logo"],["Redes sociais","Publicações certas, que trazem contactos.","hero-phone"]];
const WORK=[["CW_ex","Casa Windows"],["REI_ex","Residencial Indelével"],["ZAV_ex","Zavanna Build"],["AJ_ex","AJ Serviços"]];
const STEPS=[["Diga-nos o que precisa","Faça o pedido na app, em poucas palavras."],["Aceite a proposta","Pague o sinal e começamos."],["Acompanhe e aprove","Veja o progresso, peça ajustes e aprove."]];
const img=(f,a)=>`<img src="${f}.webp" alt="${a}" loading="lazy">`;
const steps=()=>STEPS.map(([t,d],i)=>`<div class="step"><b>${i+1}</b><div><strong>${t}</strong><br><span>${d}</span></div></div>`).join("");
const TOUR=[["hero-phone","Bem-vindo à BGI","Ajudamos negócios a ter uma presença digital que traz clientes: sites, logótipos e redes sociais."],["hero-laptop","Tudo num só sítio","Peça serviços, aceite propostas, envie comprovativos e fale connosco."],["CW_ex","Sempre a par","Veja em que fase está o seu projecto, sem precisar de perguntar."]];
function tour(i){const[f,t,d]=TOUR[i];A().box(`<div class="tour">${img(f,"")}<h1>${t}</h1><p>${d}</p><div class="dots">${TOUR.map((_,j)=>`<i class="${j==i?"on":""}"></i>`).join("")}</div><button class="cta" id="nx">${i<2?"Continuar":"Começar"}</button><button class="ghost" id="sk">Saltar</button></div>`);
const end=()=>{localStorage.bgitour=1;client()};q("#nx").onclick=()=>i<2?tour(i+1):end();q("#sk").onclick=end}
async function client(tab="inicio",chosen=""){if(!localStorage.bgitour)return tour(0);const sb=A().sb,user=A().user;
const[P,R]=await Promise.all([sb.from("processes").select("*").order("created"),sb.from("app_requests").select("*").eq("user_id",user.id).order("id",{ascending:false})]);
const pr=P.data||[],name=(user.user_metadata?.full_name||user.email.split("@")[0]).split(" ")[0];
const card=x=>`<button class="proj" data-o="${esc(x.id)}"><strong>${esc(x.title||x.service||"Projecto")}</strong><span>${esc(x.stage||"Briefing")} · ${+x.progress||0}%</span><i><u style="width:${Math.min(100,+x.progress||0)}%"></u></i></button>`;
const none=`<div class="card">Ainda não tem projectos.<button class="cta" data-t="pedir">Pedir o primeiro serviço</button></div>`;
const V={inicio:`<div class="hero"><img src="icon-192.png" alt="BGI"><h1>Olá, ${esc(name)}</h1><p>O que vamos fazer crescer hoje?</p><button class="cta light" data-t="pedir">Pedir um serviço</button></div>
${pr.length?`<h2>Em andamento</h2>${pr.slice(-2).map(card).join("")}`:""}<h2>O que fazemos</h2><div class="rail">${SERV.map(([t,d,f])=>`<button class="serv" data-s="${t}">${img(f,t)}<strong>${t}</strong><span>${d}</span></button>`).join("")}</div>
<h2>Como funciona</h2>${steps()}<h2>Trabalhos nossos</h2><div class="rail">${WORK.map(([f,n])=>`<figure>${img(f,n)}<figcaption>${n}</figcaption></figure>`).join("")}</div>
<a class="cta wa" href="https://wa.me/258864400354" target="_blank" rel="noopener">Falar pelo WhatsApp</a>`,
projectos:`<h1>Os meus projectos</h1>${pr.map(card).join("")||none}`,
pedir:`<h1>Pedir um serviço</h1><div class="chips">${SERV.map(s=>s[0]).concat("Outro").map(s=>`<button data-c="${s}" aria-pressed="${s==chosen}">${s}</button>`).join("")}</div><textarea id="gt" rows="5" maxlength="900" placeholder="Conte-nos sobre o seu negócio e o que precisa"></textarea><button class="cta" id="sd">Enviar pedido</button><h2>Pedidos enviados</h2>${(R.data||[]).map(r=>`<div class="card"><b class="tag">${esc(r.estado)}</b><br>${esc(r.texto)}</div>`).join("")||"<p>Nenhum ainda.</p>"}`,
conta:`<h1>A minha conta</h1><div class="card">${esc(user.email)}</div><button class="ghost" id="tr">Rever a apresentação</button><button class="ghost" id="nf">Activar notificações</button><button class="ghost" id="out">Sair</button>`};
A().box(`<div class="cli">${V[tab]}<p id="gm"></p></div><nav class="bar">${[["inicio","casa","Início"],["projectos","pasta","Projectos"],["pedir","mais","Pedir"],["conta","eu","Conta"]].map(([k,i,l])=>`<button data-t="${k}" aria-current="${k==tab}">${ic(i)}<span>${l}</span></button>`).join("")}</nav>`);
if(tab=="inicio")window.BGIx?.client();
each("[data-t]",e=>e.onclick=()=>client(e.dataset.t));each("[data-s]",e=>e.onclick=()=>client("pedir",e.dataset.s));
each("[data-o]",e=>e.onclick=()=>A().project(e.dataset.o,()=>client("projectos")));
each("[data-c]",e=>e.onclick=()=>{chosen=e.dataset.c;each("[data-c]",c=>c.setAttribute("aria-pressed",c==e))});
const on=(s,f)=>{const e=q(s);if(e)e.onclick=f};
on("#sd",async()=>{const t=q("#gt").value.trim();if(t.length<3)return toast("Conte-nos um pouco mais.");const{error}=await sb.from("app_requests").insert({texto:(chosen?chosen+": ":"")+t});if(error)return toast("Não foi enviado.");toast("Pedido enviado. Vamos responder em breve.");client("pedir")});
on("#tr",()=>tour(0));on("#out",A().logout);on("#nf",A().ask)}
/* painel do administrador */
async function people(){A().box("<p>A carregar...</p>");const{data,error}=await A().sb.rpc("app_accounts");
A().box(`<div class="cli"><h1>Pessoas e acessos</h1>${error?`<p>${esc(error.message)}. Corra o 9-pessoas.sql.</p>`:""}<p>Administrador vê tudo, incluindo o dinheiro. Equipa trabalha sem ver o dinheiro.</p>${(data||[]).map(p=>`<div class="card"><strong>${esc(p.nome)}</strong><br><span>${esc(p.email)}</span>${p.dono?'<br><b class="tag">Dono</b>':`<div class="chips">${[["admin","Administrador"],["equipa","Equipa"],["cliente","Cliente"]].map(([k,l])=>`<button data-u="${esc(p.id)}" data-r="${k}" aria-pressed="${p.papel==k}">${l}</button>`).join("")}</div>`}</div>`).join("")}<button class="ghost" id="bk">Voltar</button></div>`);
q("#bk").onclick=()=>{A().open_();draw()};each("[data-u]",e=>e.onclick=async()=>{if(e.getAttribute("aria-pressed")=="true"||!confirm(`Mudar o acesso para ${e.textContent}?`))return;const r=await A().sb.rpc("app_set_role",{p_user:e.dataset.u,p_role:e.dataset.r});r.error?toast(r.error.message):people()})}
const home=()=>{if(A().role!="admin")return;const e=document.createElement("button");e.className="gb p";e.textContent="Pessoas e acessos";e.onclick=people;q("main").appendChild(e)};
return{client,home,people}})();
