/* NutriMeal · lógica de la aplicación (taquilla, administración, reportes) */
const K='nutrimeal_v1',$=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dk=t=>{const d=new Date(t);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()};
const hh=t=>new Date(t).toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'});
const ff=t=>new Date(t).toLocaleString('es',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const COL=['#0f6e56','#534ab7','#993c1d','#185fa5','#854f0b','#993556'];
let S,view='t',tab='r',logged=false,foto='',per='hoy',busq='',lastRes='',editId=0,gf='',rt='res',rd='';

function seed(){
 const G=['Ventas','Administración','Limpieza','Operaciones','Finanzas'];
 const W=[['EMP-101','Juan Pérez',0,'Vendedor'],['EMP-102','María Gómez',1,'Analista'],['EMP-103','Luis Hernández',2,'Supervisor de limpieza'],['EMP-104','Ana Rojas',3,'Operaria'],['EMP-105','Carlos Díaz',4,'Contador'],['EMP-106','Laura Medina',0,'Ejecutiva de ventas'],['EMP-107','Pedro Silva',3,'Operario'],['EMP-108','Sofía Ramos',1,'Asistente']]
 .map((w,i)=>({id:i+1,carnet:w[0],nombre:w[1],gerencia:G[w[2]],cargo:w[3],activo:i!=6,foto:''}));
 let r=7;const rnd=()=>(r=(r*9301+49297)%233280)/233280,n=new Date(),A=[];
 for(let d=6;d>=0;d--)W.forEach(w=>{
  if(!w.activo||(d==0&&w.id>3)||(d>0&&rnd()>.7))return;
  const t=new Date(n.getFullYear(),n.getMonth(),n.getDate()-d,11+Math.floor(rnd()*3),Math.floor(rnd()*60)).getTime();
  A.push({id:A.length+1,wid:w.id,gerencia:w.gerencia,ts:t,out:t+(15+Math.floor(rnd()*20))*6e4});
 });
 return {workers:W,gerencias:G,accesos:A,rechazos:[],config:{limite:1,ini:'00:00',fin:'23:59'},cambios:[]};
}
function load(){try{const j=localStorage.getItem(K);if(j)return JSON.parse(j)}catch(e){}return seed()}
function save(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
S=load();S.tema=S.tema||{ac:'',bg:'',modo:'auto'};
function applyTema(){
 const r=document.documentElement,t=S.tema,st=r.style;
 t.modo==='auto'?r.removeAttribute('data-theme'):r.setAttribute('data-theme',t.modo);
 t.ac?st.setProperty('--ac',t.ac):st.removeProperty('--ac');
 const dark=t.modo==='dark'||(t.modo==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches);
 t.bg&&!dark?st.setProperty('--bg',t.bg):st.removeProperty('--bg');
 const h=getComputedStyle(r).getPropertyValue('--ac').trim().replace('#',''),c=h.length===6?[0,2,4].map(i=>parseInt(h.substr(i,2),16)):[255,255,255];
 st.setProperty('--on',(.299*c[0]+.587*c[1]+.114*c[2])>150?'#1a1a18':'#fff');
 document.body.style.backgroundImage=t.img?`url("${t.img}")`:'';document.body.classList.toggle('bgimg',!!t.img);
}
applyTema();

const hoyN=id=>S.accesos.filter(a=>a.wid===id&&dk(a.ts)===dk(Date.now())).length;
function enHorario(){const d=new Date(),m=d.getHours()*60+d.getMinutes(),p=h=>{const x=h.split(':');return +x[0]*60+ +x[1]};return m>=p(S.config.ini)&&m<=p(S.config.fin)}
const ini=n=>n.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
const av=(w,c)=>w.foto?`<img class="av ${c||''}" src="${w.foto}" alt="Foto de ${esc(w.nombre)}">`:`<div class="av ${c||''}" style="background:${COL[w.id%COL.length]}">${esc(ini(w.nombre))}</div>`;

function show(ok,w,msg){
 lastRes=`<div class="res ${ok?'ok':'bad'}">${w?av(w):''}<div><h2>${ok?'ACCESO PERMITIDO':'ACCESO RECHAZADO'}</h2><div>${esc(msg)}</div>${w?`<div class="muted">${esc(w.nombre)} · ${esc(w.gerencia)} · ${esc(w.cargo)}<br>Comidas hoy: ${hoyN(w.id)} de ${S.config.limite}</div>`:''}</div></div>`;
 $('#res').innerHTML=lastRes;aforo();
}
function aforo(){
 const a=S.accesos.filter(x=>!x.out),el=$('#af');if(!el)return;
 el.textContent=a.length;
 $('#afl').textContent=a.length?a.map(x=>S.workers.find(w=>w.id===x.wid).nombre).join(', '):'Nadie en este momento.';
}
function entrada(){
 const c=$('#c').value.trim().toUpperCase(),w=S.workers.find(x=>x.carnet===c),now=Date.now();let m='';
 if(!c)return;
 if(!w)m='Carnet inválido: no existe en el sistema';
 else if(!w.activo)m='Carnet inactivo';
 else if(!enHorario())m='Fuera del horario de atención';
 else if(S.accesos.some(a=>a.wid===w.id&&!a.out))m='Ya tiene una visita abierta: registre su salida';
 else if(hoyN(w.id)>=S.config.limite)m='Límite diario de comidas superado';
 if(m){S.rechazos.push({ts:now,carnet:c,motivo:m});save();show(false,w,m)}
 else{S.accesos.push({id:S.accesos.length+1,wid:w.id,gerencia:w.gerencia,ts:now,out:0});save();show(true,w,'Entrada registrada a las '+hh(now))}
 $('#c').value='';$('#c').focus();
}
function salida(){
 const c=$('#c').value.trim().toUpperCase(),w=S.workers.find(x=>x.carnet===c);if(!c)return;
 const a=w&&S.accesos.find(x=>x.wid===w.id&&!x.out);
 if(!a){show(false,w,w?'No tiene una entrada abierta':'Carnet inválido: no existe en el sistema');}
 else{a.out=Date.now();save();show(true,w,'Salida registrada a las '+hh(a.out))}
 $('#c').value='';$('#c').focus();
}
function vTaq(){return `<section class="card"><h2>Control de acceso</h2><label for="c">Número de carnet</label>
<div class="row"><input id="c" autocomplete="off" placeholder="Ej.: EMP-102"><button class="btn p" data-a="in">Registrar entrada</button><button class="btn" data-a="out">Registrar salida</button></div>
<p class="hint">Para probar: EMP-101 a EMP-108. EMP-101 ya comió hoy (sirve para ver un rechazo) y EMP-107 está inactivo.</p></section>
<div id="res">${lastRes}</div>
`}

function vLogin(){return `<section class="card" style="max-width:380px"><h2>Acceso administrativo</h2>
<label for="u">Usuario</label><input id="u" autocomplete="off"><label for="p">Contraseña</label><input id="p" type="password">
<div class="row" style="margin-top:12px"><button class="btn p" data-a="login">Iniciar sesión</button></div><div id="lm" class="msg e"></div>
<p class="hint">Demostración: usuario «admin» y contraseña «admin123».</p></section>`}

const pad=n=>String(n).padStart(2,'0'),dstr=t=>{const d=new Date(t);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()};
function rep(){
 const p=per==='hoy'?dk(Date.now()):null,lim=per==='7'?Date.now()-7*864e5:0,f=t=>p?dk(t)===p:t>=lim;
 const A=S.accesos.filter(a=>f(a.ts)&&(!gf||a.gerencia===gf)),
  R=S.rechazos.filter(r=>{const w=S.workers.find(x=>x.carnet===r.carnet);return f(r.ts)&&(!gf||(w&&w.gerencia===gf))}),tot=A.length;
 const porG=S.gerencias.filter(g=>!gf||g===gf).map(g=>{const x=A.filter(a=>a.gerencia===g);return [g,new Set(x.map(a=>a.wid)).size,x.length,(tot?Math.round(x.length/tot*100):0)+' %']});
 const dm={};A.forEach(a=>{const k=dstr(a.ts);dm[k]=dm[k]||{n:0,u:new Set(),t:a.ts};dm[k].n++;dm[k].u.add(a.wid)});
 const dias=Object.entries(dm).sort((x,y)=>x[1].t-y[1].t).map(([k,v])=>[k,v.n,v.u.size]);
 const cnt=S.workers.filter(w=>w.activo&&(!gf||w.gerencia===gf)).map(w=>[w.nombre,w.gerencia,A.filter(a=>a.wid===w.id).length]).sort((x,y)=>y[2]-x[2]);
 const hs=[];for(let h=6;h<=21;h++)hs.push(A.filter(a=>new Date(a.ts).getHours()===h).length);
 return {A,R,tot,uniq:new Set(A.map(a=>a.wid)).size,porG,dias,top:cnt.slice(0,5),low:cnt.slice(-5).reverse(),hs};
}
const sec=(h,c,rows,w)=>({h,c,rows,w});
function secs(r){return [
 sec('Consumo por gerencia',['Gerencia','Trabajadores únicos','Comidas','% del total'],r.porG,[190,130,90,90]),
 sec('Consumo por día',['Fecha','Comidas','Trabajadores únicos'],r.dias,[190,130,130]),
 sec('Trabajadores con mayor uso',['Nombre','Gerencia','Comidas'],r.top,[190,130,90]),
 sec('Trabajadores con menor uso',['Nombre','Gerencia','Comidas'],r.low,[190,130,90]),
 Object.assign(sec('Horas de mayor afluencia',['Hora','Accesos'],r.hs.map((n,i)=>[(i+6)+':00',n]),[190,130]),{hs:r.hs}),
 sec('Accesos rechazados',['Fecha','Carnet','Motivo'],r.R.map(x=>[ff(x.ts),x.carnet,x.motivo]),[110,90,310])]}
const perT=()=>({hoy:'Hoy','7':'Últimos 7 días',todo:'Todo el historial'}[per]);
const resumen=r=>[['Período',perT()],['Gerencia',gf||'Todas'],['Comidas servidas',r.tot],['Trabajadores únicos',r.uniq],['Accesos rechazados',r.R.length],['Generado',ff(Date.now())]];
const tbl=s=>`<section class="card"><h2>${s.h}</h2><div class="tw"><table><tr>${s.c.map(h=>`<th>${h}</th>`).join('')}</tr>${s.rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${s.c.length}" class="muted">Sin datos en este período.</td></tr>`}</table></div></section>`;
const hoyISO=()=>{const t=new Date();return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())},WK=id=>S.workers.find(w=>w.id===id)||{};
function build(){
 const now=ff(Date.now());
 if(rt==='trab'){const W=S.workers;return {t:'Todos los trabajadores',f:'trabajadores',res:[['Total de trabajadores',W.length],['Activos',W.filter(w=>w.activo).length],['Inactivos',W.filter(w=>!w.activo).length],['Generado',now]],
  secs:[sec('Datos de los trabajadores',['Carnet','Nombre','Gerencia','Cargo','Cédula','Teléfono','Estado','Correo','Sede','Fecha de ingreso','Comidas totales','Notas'],W.map(w=>[w.carnet,w.nombre,w.gerencia,w.cargo,w.cedula||'',w.tel||'',w.activo?'Activo':'Inactivo',w.correo||'',w.sede||'',w.ingreso||'',S.accesos.filter(a=>a.wid===w.id).length,w.notas||'']),[52,100,80,90,62,66,44])]}}
 if(rt==='dia'){
  const iso=rd||hoyISO(),d=new Date(iso+'T12:00:00'),k=dk(d),A=S.accesos.filter(a=>dk(a.ts)===k).sort((x,y)=>x.ts-y.ts),R=S.rechazos.filter(x=>dk(x.ts)===k);
  const ger=S.gerencias.map(g=>{const x=A.filter(a=>a.gerencia===g);return [g,new Set(x.map(a=>a.wid)).size,x.length]}).filter(x=>x[2]),un=new Set(A.map(a=>a.wid)).size;
  return {t:'Reporte detallado del día '+dstr(d),f:'dia_'+iso,res:[['Fecha',dstr(d)],['Comidas servidas',A.length],['Trabajadores únicos',un],['Gerencias que asistieron',ger.length],['Accesos rechazados',R.length],['Generado',now]],
   secs:[sec('Gerencias que asistieron y comidas servidas',['Gerencia','Trabajadores únicos','Comidas servidas'],[...ger,['TOTAL',un,A.length]],[190,150,150]),
   sec('Detalle de accesos del día',['Entrada','Salida','Carnet','Nombre','Gerencia'],A.map(a=>[hh(a.ts),a.out?hh(a.out):'-',WK(a.wid).carnet||'',WK(a.wid).nombre||'',a.gerencia]),[55,55,70,170,140]),
   sec('Accesos rechazados del día',['Hora','Carnet','Motivo'],R.map(x=>[hh(x.ts),x.carnet,x.motivo]),[55,80,330])]}}
 if(rt==='ger'){
  if(!gf)gf=S.gerencias[0];
  const g=gf,r=rep(),W=S.workers.filter(w=>w.gerencia===g);
  return {t:'Reporte de la gerencia '+g,f:'gerencia_'+g,res:[['Gerencia',g],['Período',perT()],['Trabajadores registrados',W.length],['Trabajadores activos',W.filter(w=>w.activo).length],['Comidas servidas',r.tot],['Trabajadores que usaron el comedor',r.uniq],['Generado',now]],
   secs:[sec('Trabajadores de la gerencia',['Nombre','Cargo','Estado','Comidas en el período'],W.map(w=>[w.nombre,w.cargo,w.activo?'Activo':'Inactivo',r.A.filter(a=>a.wid===w.id).length]),[170,150,70,110]),
   sec('Consumo por día',['Fecha','Comidas','Trabajadores únicos'],r.dias,[190,130,130]),
   sec('Detalle de accesos',['Fecha','Entrada','Nombre'],r.A.slice().sort((x,y)=>x.ts-y.ts).map(a=>[dstr(a.ts),hh(a.ts),WK(a.wid).nombre||'']),[110,80,250])]}}
 const r=rep();return {t:'Reporte general',f:'general_'+per,res:resumen(r),secs:secs(r)}}
const chart=x=>{const hm=Math.max(1,...x.hs);return `<section class="card"><h2>${x.h}</h2><div class="chart">${x.hs.map((n,i)=>`<div class="bc" title="${n} accesos"><i style="height:${Math.round(n/hm*100)}%"></i><small>${i+6}</small></div>`).join('')}</div></section>`};
function vRep(){
 const b=build(),K=[['res','Resumen general'],['trab','Todos los trabajadores'],['dia','Detallado del día'],['ger','Por gerencia']],
  pS=`<label for="per" style="margin:0">Período:</label><select id="per"><option value="hoy"${per==='hoy'?' selected':''}>Hoy</option><option value="7"${per==='7'?' selected':''}>Últimos 7 días</option><option value="todo"${per==='todo'?' selected':''}>Todo</option></select>`,
  gS=all=>`<label for="gf" style="margin:0">Gerencia:</label><select id="gf">${all?'<option value="">Todas</option>':''}${S.gerencias.map(g=>`<option${g===gf?' selected':''}>${esc(g)}</option>`).join('')}</select>`,
  st=b.res.filter(x=>typeof x[1]==='number');
 return `<div class="row" style="margin-bottom:12px"><label for="tr" style="margin:0">Reporte:</label><select id="tr">${K.map(x=>`<option value="${x[0]}"${rt===x[0]?' selected':''}>${x[1]}</option>`).join('')}</select>`
 +(rt==='dia'?`<label for="rd" style="margin:0">Fecha:</label><input id="rd" type="date" value="${rd||hoyISO()}">`:'')
 +(rt==='res'||rt==='ger'?pS:'')+(rt==='res'?gS(1):rt==='ger'?gS(0):'')
 +`<span style="flex:1"></span><button class="btn p" data-a="xls">Descargar Excel</button><button class="btn p" data-a="pdf">Descargar PDF</button></div>
<h2 style="margin:0 0 10px">${esc(b.t)}</h2><div class="stats">${st.map(x=>`<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>`
 +b.secs.map(x=>x.hs?chart(x):tbl(x)).join('')}

// ---- exportación (sin librerías externas)
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)}
function crc(b){let t=crc.t;if(!t){t=crc.t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}}let r=-1;for(const x of b)r=t[(r^x)&255]^(r>>>8);return(r^-1)>>>0}
function zip(files){
 const e=new TextEncoder(),ch=[],cd=[];let off=0;const u16=n=>[n&255,n>>8&255],u32=n=>[n&255,n>>8&255,n>>16&255,n>>>24&255];
 files.forEach(([n,t])=>{const nb=e.encode(n),d=e.encode(t),c=crc(d),
  h=Uint8Array.from([0x50,0x4b,3,4,20,0,0,0,0,0,0,0,0,0,...u32(c),...u32(d.length),...u32(d.length),...u16(nb.length),0,0]);
  ch.push(h,nb,d);
  cd.push(Uint8Array.from([0x50,0x4b,1,2,20,0,20,0,0,0,0,0,0,0,0,0,...u32(c),...u32(d.length),...u32(d.length),...u16(nb.length),0,0,0,0,0,0,0,0,0,0,0,0,...u32(off)]),nb);
  off+=h.length+nb.length+d.length});
 const cs=cd.reduce((a,b)=>a+b.length,0);
 return new Blob([...ch,...cd,Uint8Array.from([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cs),...u32(off),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const ex=v=>String(v).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',RL='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
function xlsx(sh){
 const col=n=>String.fromCharCode(65+n);
 return zip([
 ['[Content_Types].xml',XH+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sh.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>'],
 ['_rels/.rels',XH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
 ['xl/workbook.xml',XH+`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${RL}"><sheets>`+sh.map((s,i)=>`<sheet name="${ex(s.n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'],
 ['xl/_rels/workbook.xml.rels',XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sh.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${RL}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+'</Relationships>'],
 ...sh.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,XH+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+s.r.map((r,y)=>`<row r="${y+1}">`+r.map((v,x)=>typeof v==='number'?`<c r="${col(x)}${y+1}"><v>${v}</v></c>`:`<c r="${col(x)}${y+1}" t="inlineStr"><is><t>${ex(v)}</t></is></c>`).join('')+'</row>').join('')+'</sheetData></worksheet>'])]);
}
function pdf(title,secs){
 const pg=[];let c='',y=800;
 const T=(s,x,yy,b,z)=>`BT /F${b?2:1} ${z||9} Tf ${x} ${yy} Td (${String(s).replace(/[\\()]/g,'\\$&').replace(/[^\x20-\xff]/g,'?')}) Tj ET\n`;
 const nl=n=>{y-=n;if(y<50){pg.push(c);c='';y=800}};
 c+=T(title,40,y,1,16);nl(28);
 secs.forEach(s=>{nl(6);c+=T(s.h,40,y,1,11);nl(16);
  [s.c,...s.rows].forEach((r,i)=>{let x=40;r.slice(0,s.w.length).forEach((v,j)=>{c+=T(String(v).slice(0,Math.floor(s.w[j]/4.6)),x,y,i===0,9);x+=s.w[j]});nl(13)})});
 pg.push(c);
 const o=[];o[1]='<</Type/Catalog/Pages 2 0 R>>';
 o[2]=`<</Type/Pages/Kids[${pg.map((_,i)=>(5+i*2)+' 0 R').join(' ')}]/Count ${pg.length}>>`;
 o[3]='<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>';
 o[4]='<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>';
 pg.forEach((t,i)=>{o[5+i*2]=`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${6+i*2} 0 R>>`;o[6+i*2]=`<</Length ${t.length}>>\nstream\n${t}endstream`});
 let f='%PDF-1.4\n';const off=[];
 for(let i=1;i<o.length;i++){off[i]=f.length;f+=`${i} 0 obj\n${o[i]}\nendobj\n`}
 const xr=f.length;f+=`xref\n0 ${o.length}\n0000000000 65535 f \n`+off.slice(1).map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${o.length}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`;
 return new Blob([Uint8Array.from(f,ch=>ch.charCodeAt(0)&255)],{type:'application/pdf'});
}

function trRows(){
 const q=busq.toLowerCase();
 return S.workers.filter(w=>(w.nombre+w.carnet+w.gerencia).toLowerCase().includes(q)).map(w=>`<tr><td>${av(w,'sm')}</td><td>${esc(w.carnet)}</td><td>${esc(w.nombre)}</td><td>${esc(w.gerencia)}</td><td>${esc(w.cargo)}</td><td><span class="tag ${w.activo?'':'off'}">${w.activo?'Activo':'Inactivo'}</span></td><td><button class="btn s" data-a="edit" data-id="${w.id}">Editar</button> <button class="btn s" data-a="tog" data-id="${w.id}">${w.activo?'Desactivar':'Activar'}</button></td></tr>`).join('')}
function vEdit(w){
 const f=(id,l,v,t)=>`<div><label for="${id}">${l}</label><input id="${id}" type="${t||'text'}" value="${esc(v||'')}" style="width:100%"></div>`;
 return `<section class="card"><h2>Perfil de ${esc(w.nombre)} (${esc(w.carnet)})</h2><div class="row" style="margin-bottom:8px">${av(w)}<div><label for="nf" style="margin:0">Cambiar foto</label><input id="nf" type="file" accept="image/*"></div></div>
<div class="grid">${f('en','Nombre completo',w.nombre)}<div><label for="eg">Gerencia</label><select id="eg" style="width:100%">${S.gerencias.map(g=>`<option${g===w.gerencia?' selected':''}>${esc(g)}</option>`).join('')}</select></div>${f('ek','Cargo',w.cargo)}${f('ec','Cédula',w.cedula)}${f('et','Teléfono',w.tel,'tel')}${f('em','Correo',w.correo,'email')}${f('es','Sede',w.sede)}${f('ei','Fecha de ingreso',w.ingreso,'date')}${f('eo','Notas',w.notas)}</div>
<div class="row" style="margin-top:12px"><button class="btn p" data-a="saveEd">Guardar perfil</button><button class="btn" data-a="cancelEd">Cancelar</button></div><div id="tm" class="msg"></div></section>`}
const AC=['#0f6e56','#185fa5','#534ab7','#c2571a','#a32d2d','#444441'],BGS=['','#f6f5f1','#eef3f8','#f3eefa','#fdf2ec'];
function vAp(){const t=S.tema;return `<section class="card" style="max-width:520px"><h2>Apariencia de la página</h2>
<label>Color principal</label><div class="row">${AC.map(c=>`<button class="sw${t.ac===c?' on':''}" style="background:${c}" data-a="ac" data-c="${c}" aria-label="Color ${c}"></button>`).join('')}<input id="acp" type="color" value="${t.ac||'#0f6e56'}" aria-label="Elegir otro color"></div>
<label>Color de fondo (modo claro)</label><div class="row">${BGS.map(c=>`<button class="sw${t.bg===c?' on':''}" style="background:${c||'var(--sf)'}" data-a="bg" data-c="${c}" aria-label="Fondo ${c||'predeterminado'}"></button>`).join('')}</div>
<label for="bgf">Imagen de fondo</label><div class="row"><input id="bgf" type="file" accept="image/*"><button class="btn s" data-a="bgx">Quitar imagen</button></div>
<label for="md">Modo</label><select id="md"><option value="auto"${t.modo==='auto'?' selected':''}>Automático (según el dispositivo)</option><option value="light"${t.modo==='light'?' selected':''}>Claro</option><option value="dark"${t.modo==='dark'?' selected':''}>Oscuro</option></select>
<div class="row" style="margin-top:12px"><button class="btn" data-a="tema0">Restablecer apariencia</button></div><p class="hint">Los colores y la imagen se aplican a toda la página y se guardan en este navegador.</p></section>`}
function vTrab(){const ew=editId&&S.workers.find(x=>x.id===editId);return (ew?vEdit(ew):'')+`<section class="card"><h2>Registrar trabajador</h2><div class="grid">
<div><label for="nc">Carnet</label><input id="nc" style="width:100%"></div><div><label for="nn">Nombre completo</label><input id="nn" style="width:100%"></div>
<div><label for="ng">Gerencia</label><select id="ng" style="width:100%">${S.gerencias.map(g=>`<option>${esc(g)}</option>`).join('')}</select></div>
<div><label for="nk">Cargo</label><input id="nk" style="width:100%"></div><div><label for="nf">Foto (opcional)</label><input id="nf" type="file" accept="image/*" style="width:100%"></div></div>
<div class="row" style="margin-top:12px"><button class="btn p" data-a="add">Agregar trabajador</button></div><div id="tm" class="msg"></div>
<p class="hint">Los trabajadores no se eliminan: se desactivan y conservan su historial.</p></section>
<section class="card"><h2>Trabajadores</h2><input id="bq" placeholder="Buscar por nombre, carnet o gerencia" value="${esc(busq)}" style="width:100%;margin-bottom:10px"><div class="tw"><table><tr><th></th><th>Carnet</th><th>Nombre</th><th>Gerencia</th><th>Cargo</th><th>Estado</th><th></th></tr><tbody id="tb">${trRows()}</tbody></table></div></section>`}

function vConf(){const c=S.config;return `<section class="card" style="max-width:420px"><h2>Reglas del comedor</h2>
<label for="cl">Máximo de comidas por trabajador al día</label><input id="cl" type="number" min="1" max="5" value="${c.limite}">
<label for="ci">Inicio del horario de atención</label><input id="ci" type="time" value="${c.ini}">
<label for="cf">Fin del horario de atención</label><input id="cf" type="time" value="${c.fin}">
<div class="row" style="margin-top:12px"><button class="btn p" data-a="conf">Guardar cambios</button></div><div id="cm" class="msg"></div>
<p class="hint">Cada cambio queda en el historial y los contadores de consumo no se pueden reiniciar.</p></section>`}

function vHist(){return `<section class="card"><h2>Historial de cambios</h2><div class="tw"><table><tr><th>Fecha</th><th>Usuario</th><th>Cambio</th></tr>${S.cambios.slice().reverse().map(c=>`<tr><td>${ff(c.ts)}</td><td>${esc(c.u)}</td><td>${esc(c.t)}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">Todavía no hay cambios registrados.</td></tr>'}</table></div></section>`}

function vAdm(){
 const T=[['r','Reportes'],['t','Trabajadores'],['c','Configuración'],['h','Historial'],['a','Apariencia']];
 return `<div class="row" style="margin-bottom:14px;justify-content:space-between"><div class="row">${T.map(x=>`<button class="tab ${tab===x[0]?'on':''}" data-a="tab" data-v="${x[0]}">${x[1]}</button>`).join('')}</div><button class="btn s" data-a="logout">Cerrar sesión</button></div>`+({r:vRep,t:vTrab,c:vConf,h:vHist,a:vAp}[tab])()}

function render(){
 document.querySelectorAll('nav .tab').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
 $('#app').innerHTML=view==='t'?vTaq():(logged?vAdm():vLogin());
 if(view==='t'){aforo();$('#c').focus()}
}
function cambio(t){S.cambios.push({ts:Date.now(),u:'admin',t});save()}
const say=(id,t,e)=>{const el=$(id);el.textContent=t;el.className='msg'+(e?' e':'')};

const aplT=t=>{applyTema();cambio('Apariencia: '+t);render()};
const act={
 edit(b){editId=+b.dataset.id;foto='';render();scrollTo(0,0)},
 cancelEd(){editId=0;foto='';render()},
 saveEd(){
  const w=S.workers.find(x=>x.id===editId),n=$('#en').value.trim();
  if(!n)return say('#tm','El nombre no puede quedar vacío.',1);
  const nv={nombre:n,gerencia:$('#eg').value,cargo:$('#ek').value.trim()||'Sin cargo',cedula:$('#ec').value.trim(),tel:$('#et').value.trim(),correo:$('#em').value.trim(),sede:$('#es').value.trim(),ingreso:$('#ei').value,notas:$('#eo').value.trim()};
  const L={nombre:'nombre',gerencia:'gerencia',cargo:'cargo',cedula:'cédula',tel:'teléfono',correo:'correo',sede:'sede',ingreso:'fecha de ingreso',notas:'notas'};
  const ch=Object.keys(nv).filter(k=>(w[k]||'')!==nv[k]).map(k=>L[k]);if(foto)ch.push('foto');
  if(!ch.length)return say('#tm','No hay cambios para guardar.',1);
  Object.assign(w,nv);if(foto)w.foto=foto;
  cambio('Perfil actualizado: '+w.carnet+' ('+ch.join(', ')+')');foto='';editId=0;render();
 },
 ac(b){S.tema.ac=b.dataset.c;aplT('color principal '+b.dataset.c)},
 bg(b){S.tema.bg=b.dataset.c;aplT('color de fondo '+(b.dataset.c||'predeterminado'))},
 tema0(){S.tema={ac:'',bg:'',modo:'auto',img:''};aplT('apariencia restablecida')},
 xls(){const b=build(),nm=t=>t.replace(/[\\\/?*\[\]:]/g,'').slice(0,31);dl(xlsx([{n:'Resumen',r:[['NutriMeal · '+b.t],[],...b.res]},...b.secs.map(x=>({n:nm(x.h),r:[x.c,...x.rows]}))]),'nutrimeal_reporte_'+b.f.replace(/[^\w-]+/g,'_')+'.xlsx')},
 pdf(){const b=build();dl(pdf('NutriMeal · '+b.t,[sec('Resumen',['Dato','Valor'],b.res,[190,300]),...b.secs]),'nutrimeal_reporte_'+b.f.replace(/[^\w-]+/g,'_')+'.pdf')},
 bgx(){S.tema.img='';aplT('imagen de fondo quitada')},
 view(b){view=b.dataset.v;render()},
 in:entrada,out:salida,
 login(){if($('#u').value.trim()==='admin'&&$('#p').value==='admin123'){logged=true;render()}else say('#lm','Usuario o contraseña incorrectos.',1)},
 logout(){logged=false;render()},
 tab(b){tab=b.dataset.v;render()},
 per(b){per=b.value;render()},
 tog(b){const w=S.workers.find(x=>x.id==b.dataset.id);w.activo=!w.activo;cambio('Carnet '+w.carnet+(w.activo?' activado':' desactivado'));render()},
 add(){
  const c=$('#nc').value.trim().toUpperCase(),n=$('#nn').value.trim();
  if(!c||!n)return say('#tm','Escriba el carnet y el nombre.',1);
  if(S.workers.some(w=>w.carnet===c))return say('#tm','Ya existe un trabajador con ese carnet.',1);
  S.workers.push({id:Math.max(...S.workers.map(w=>w.id))+1,carnet:c,nombre:n,gerencia:$('#ng').value,cargo:$('#nk').value.trim()||'Sin cargo',activo:true,foto});
  cambio('Trabajador registrado: '+c+' · '+n);foto='';render();say('#tm','Trabajador registrado.');
 },
 conf(){
  const l=Math.max(1,Math.min(5,+$('#cl').value||1)),i=$('#ci').value||'00:00',f=$('#cf').value||'23:59',c=S.config;
  if(l!==c.limite)cambio('Límite diario: '+c.limite+' → '+l);
  if(i!==c.ini)cambio('Inicio del horario: '+c.ini+' → '+i);
  if(f!==c.fin)cambio('Fin del horario: '+c.fin+' → '+f);
  S.config={limite:l,ini:i,fin:f};save();say('#cm','Configuración guardada y registrada en el historial.');
 }
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&act[b.dataset.a]&&b.tagName!=='SELECT')act[b.dataset.a](b)});
document.addEventListener('change',e=>{
 if(e.target.id==='per')act.per(e.target);
 if(e.target.id==='gf'){gf=e.target.value;render()}
 if(e.target.id==='tr'){rt=e.target.value;if(rt==='ger'&&!gf)gf=S.gerencias[0];if(rt==='res')gf='';render()}
 if(e.target.id==='rd'){rd=e.target.value;render()}
 if(e.target.id==='bgf'&&e.target.files[0]){const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1280/im.width),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);S.tema.img=c.toDataURL('image/jpeg',.7);aplT('imagen de fondo')};im.src=fr.result};fr.readAsDataURL(e.target.files[0])}
 if(e.target.id==='acp'){S.tema.ac=e.target.value;aplT('color principal '+e.target.value)}
 if(e.target.id==='md'){S.tema.modo=e.target.value;aplT('modo '+e.target.value)}
 if(e.target.id==='nf'&&e.target.files[0]){
  const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=96;const s=Math.min(im.width,im.height);c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,96,96);foto=c.toDataURL('image/jpeg',.7)};im.src=r.result};r.readAsDataURL(e.target.files[0]);
 }
});
document.addEventListener('input',e=>{if(e.target.id==='bq'){busq=e.target.value;$('#tb').innerHTML=trRows()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'){if(e.target.id==='c')entrada();if(e.target.id==='p')act.login()}});
render();
