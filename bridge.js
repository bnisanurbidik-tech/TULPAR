'use strict';
window.PAYLAS={P:null,C:[],calc:null};
let currentTab='v2',lastBroadcastSig='';
window.RUZGAR={speed:6,angle:90,gust:2.5,turb:6};
const moduleKeys=['v2','gemini','render'];
const loaded={v2:false,gemini:false,render:false};
let latestPayload=null;
let latestSignature='';
const statusEl=()=>document.getElementById('sync-status');
function setSyncStatus(message,ok=true){const el=statusEl();if(el){el.textContent=message;el.style.color=ok?'#9fc9e6':'#fecaca';}}
function applyPayloadTo(which,payload){
  if(!payload)return false;
  const frame=document.getElementById('frame-'+which);
  try{
    const api=frame.contentWindow&&frame.contentWindow.applyIhaDesignPayload;
    if(typeof api!=='function'){setSyncStatus(which==='gemini'?'Birleşik 3B aktarım API’si henüz hazır değil.':'Render aktarım API’si henüz hazır değil.',false);return false;}
    const result=api(payload);
    if(!result||!result.ok){setSyncStatus(which+' aktarımı başarısız: '+(result&&result.reason||'bilinmeyen hata'),false);return false;}
    const time=new Date(payload.timestamp||Date.now()).toLocaleTimeString('tr-TR');
    setSyncStatus('Senkron tamamlandı · '+(payload.activeName||'Aktif Tasarım')+' · '+time+' · '+(result.detail|| (which==='gemini'?'geometri + ana seren + bileşen/kütle/CG':'geometri + MTOW + G yükü')));
    return true;
  }catch(err){setSyncStatus(which+' aktarım hatası: '+String(err),false);return false;}
}
function applyToLoadedTargets(payload){
  let count=0;
  for(const key of ['gemini','render']) if(loaded[key]&&applyPayloadTo(key,payload))count++;
  if(!count)setSyncStatus('Tasarım güncel. Diğer modüller açıldığında son sürüm otomatik aktarılacak.');
}
function acceptPayload(payload){
  if(!payload||payload.schema!=='TEKNOFEST-IHA-DESIGN-V1')return;
  window.PAYLAS={P:JSON.parse(JSON.stringify(payload.P)),C:JSON.parse(JSON.stringify(payload.C||[])),calc:payload.calc||null};
  IHA_CORE.update(payload.P,payload.C||[]);   // tek merkezi state
  const signature=JSON.stringify({P:payload.P,C:payload.C,W:payload.W,T:payload.T,activeId:payload.activeId,calc:payload.calc});
  latestPayload=payload;
  if(signature===latestSignature)return;
  latestSignature=signature;
  applyToLoadedTargets(payload);
}
window.ihaBridgeSend=function(payload){acceptPayload(payload);};
function broadcastFrom(sourceKey, P_new, C_new){
  if(!P_new)return;
  const sig=sourceKey+'|'+JSON.stringify(P_new)+'|'+JSON.stringify(C_new||null);
  if(sig===lastBroadcastSig)return;lastBroadcastSig=sig;   // aynı veriyi tekrar yayınlama
  window.PAYLAS.P=Object.assign({}, window.PAYLAS.P||{}, JSON.parse(JSON.stringify(P_new)));
  if(Array.isArray(C_new) && C_new.length)window.PAYLAS.C=JSON.parse(JSON.stringify(C_new));
  IHA_CORE.update(window.PAYLAS.P,window.PAYLAS.C);
  if(latestPayload){
    latestPayload=Object.assign({},latestPayload,{
      timestamp:Date.now(),
      P:JSON.parse(JSON.stringify(window.PAYLAS.P)),
      C:JSON.parse(JSON.stringify(window.PAYLAS.C))
    });
    latestSignature=JSON.stringify({P:latestPayload.P,C:latestPayload.C,W:latestPayload.W,T:latestPayload.T,activeId:latestPayload.activeId,calc:latestPayload.calc});
  }
  for(const k of moduleKeys){
    if(k===sourceKey||!loaded[k])continue;
    const f=document.getElementById('frame-'+k);
    try{
      if(f&&f.contentWindow)f.contentWindow.postMessage({tip:'paylas-guncelle',P:window.PAYLAS.P,C:window.PAYLAS.C,source:sourceKey},'*');
    }catch(e){}
  }
  setSyncStatus('Tüm sekmeler senkron · Son düzenleme: '+(sourceKey==='v2'?'1. Tasarım':sourceKey==='gemini'?'2. Montaj':'3. Render')+' ('+new Date().toLocaleTimeString('tr-TR')+')');
}
window.ihaBroadcastFrom=broadcastFrom;
window.syncAllModules=broadcastFrom;
window.addEventListener('message',event=>{
  const v2Frame=document.getElementById('frame-v2');
  if(event.data&&event.data.tip==='paylas-guncelle-yukari'&&event.data.P){
    const srcKey=event.data.source||'render';
    broadcastFrom(srcKey,event.data.P,event.data.C);
    return;
  }
  if(event.source===v2Frame.contentWindow&&event.data&&event.data.type==='IHA_DESIGN_STATE')acceptPayload(event.data.payload);
});
function pullLatestFromV2(){
  try{
    const w=document.getElementById('frame-v2').contentWindow;
    if(w&&typeof w.getIhaDesignPayload==='function')acceptPayload(w.getIhaDesignPayload());
  }catch(err){console.warn('Tasarım kaynağı okunamadı:',err);}
}
function resizeFrame(frame){try{const w=frame.contentWindow;if(w){w.dispatchEvent(new Event('resize'));if(w.document&&w.document.defaultView)w.document.defaultView.dispatchEvent(new Event('resize'));}}catch(e){}}
function showApp(which){
  if(!moduleKeys.includes(which))return;
  if(location.hash!=='#'+which){
    try{history.replaceState(null,'','#'+which);}catch(e){location.hash=which;}
  }
  for(const key of moduleKeys){
    const active=key===which;
    document.getElementById('frame-'+key).classList.toggle('active',active);
    const btn=document.getElementById('btn-'+key);btn.classList.toggle('active',active);btn.setAttribute('aria-selected',active?'true':'false');
  }
  currentTab=which;applyActivity();
  const frame=document.getElementById('frame-'+which);
  if(!loaded[which]){
    const tpl=document.getElementById('tpl-'+which);
    if(!tpl){showDiag('Modül şablonu bulunamadı: '+which);return;}
    frame.addEventListener('load',()=>{
      applyActivity();
      if(which==='v2'){
        setTimeout(pullLatestFromV2,120);
        setSyncStatus('3B Tasarım/KTR hazır. Değişiklikler otomatik izleniyor.');
      }else{
        if(!window.PAYLAS.P)pullLatestFromV2();
        setTimeout(()=>{
          const pay=(window.PAYLAS&&window.PAYLAS.P)
            ?{schema:'TEKNOFEST-IHA-DESIGN-V1',timestamp:Date.now(),P:window.PAYLAS.P,C:window.PAYLAS.C||[],calc:window.PAYLAS.calc||null}
            :latestPayload;
          if(pay)applyPayloadTo(which,pay);
          resizeFrame(frame);
        },100);
      }
    },{once:true});
    frame.srcdoc='<!DOCTYPE html><html lang="tr">'+tpl.innerHTML+'</html>';loaded[which]=true;
  }else{
    if(window.PAYLAS&&window.PAYLAS.P){
      try{frame.contentWindow.postMessage({tip:'paylas-guncelle',P:window.PAYLAS.P,C:window.PAYLAS.C,source:'shell'},'*');}catch(e){}
    }else if(which==='v2'){
      pullLatestFromV2();
    }else if(latestPayload){
      applyPayloadTo(which,latestPayload);
    }
    if(which!=='v2')resizeFrame(frame);
  }
}
function showDiag(msg){let d=document.getElementById('diag');if(!d){d=document.createElement('div');d.id='diag';d.onclick=()=>d.remove();document.body.appendChild(d);}d.textContent+=(d.textContent?'\n':'')+msg+'\n(Kapatmak için dokun)';}
window.addEventListener('error',e=>{if(e.message)showDiag('Birleşik arayüz hatası: '+e.message);});
window.addEventListener('unhandledrejection',e=>showDiag('Modül yükleme hatası: '+String(e.reason||'Bilinmeyen hata')));
window.addEventListener('orientationchange',()=>setTimeout(()=>{const f=document.querySelector('#workspace iframe.active');if(f)resizeFrame(f);},250));
window.addEventListener('hashchange',()=>{const h=location.hash?location.hash.slice(1):'';if(moduleKeys.includes(h))showApp(h);});

/* ===== Sekme etkinliği: WebGL/animasyon döngüleri yalnızca aktif + görünür sekmede çalışır ===== */
function applyActivity(){
  const visible=!document.hidden;
  for(const k of moduleKeys){
    if(!loaded[k])continue;
    try{const w=document.getElementById('frame-'+k).contentWindow;if(w&&typeof w.__setTabActive==='function')w.__setTabActive(visible&&k===currentTab);}catch(e){}
  }
}
document.addEventListener('visibilitychange',applyActivity);
window.IHA_CORE.publishFromV2=acceptPayload;

/* ===== Şablon bütünlüğü (kesik/eksik sekme koruması) ===== */
(function(){
  const need={v2:'getIhaDesignPayload',gemini:'applyIhaDesignPayload',render:'applyIhaDesignPayload'};
  for(const k of moduleKeys){const t=document.getElementById('tpl-'+k);
    if(!t||!t.innerHTML.includes(need[k]))showDiag('tpl-'+k+' eksik/kesik: '+need[k]+' bulunamadı');}
})();

/* ===== KTR yazdırılabilir tek sayfa rapor ===== */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,ms){const t0=Date.now();while(Date.now()-t0<ms){try{if(fn())return true;}catch(e){}await sleep(100);}return false;}
const escH=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=(v,d=1)=>Number.isFinite(+v)?(+v).toFixed(d):'–';
async function captureRender(){
  const fw=()=>document.getElementById('frame-render').contentWindow;
  const prev=currentTab;
  try{
    if(!loaded.render){
      showApp('render');
      await waitFor(()=>typeof fw().__ihaCapture==='function'&&window.PAYLAS&&window.PAYLAS.P,8000);
      await sleep(1200);
      const shot=fw().__ihaCapture();
      showApp(prev);return shot;
    }
    return fw().__ihaCapture();
  }catch(e){console.warn('Render görüntüsü alınamadı:',e);if(currentTab!==prev)showApp(prev);return null;}
}
const PRINT_VARS={'--ln':'#94a3b8','--mu':'#475569','--ac':'#1f5fd6','--ok':'#12805c','--wn':'#c2410c','--bd':'#b91c1c','--ink':'#0f172a','--sf':'#f8fafc','--sf2':'#ffffff'};
async function openReport(){
  const ov=document.getElementById('report-overlay'),pg=document.getElementById('rpt-page');
  ov.hidden=false;pg.innerHTML='<div style="grid-column:1/3;padding:20px">Rapor hazırlanıyor…</div>';
  pullLatestFromV2();
  const st=IHA_CORE.state;
  if(!st.P||!st.ext){pg.innerHTML='<div style="grid-column:1/3;padding:20px">Tasarım verisi henüz hazır değil.</div>';return;}
  const shot=await captureRender();
  let svg='';
  try{const cv=document.getElementById('frame-v2').contentDocument.getElementById('cv');
    svg=cv.innerHTML.replace(/var\((--[a-z0-9]+)(?:,[^)]*)?\)/g,(m,v)=>PRINT_VARS[v]||'#0f172a');}catch(e){}
  const P=st.P,C=st.C,c=st.ext.c,pr=st.ext.prop,sv=st.ext.servo,rf=st.ext.rf;
  const totalG=c.m*1000;
  let rows=C.map((x,i)=>`<tr><td>${i+1}</td><td>${escH(x.nm)}</td><td>${escH(x.tm||'')}</td><td class="n">${fmt(x.g,0)}</td><td class="n">${fmt(x.x,0)}</td><td class="n">${fmt((+x.g||0)/totalG*100,1)}</td></tr>`).join('');
  if(P.autoStructMass&&C.length){
    rows=rows.replace(/(<tr><td>1<\/td>.*?<\/tr>)/,`$1<tr class="rpt-sub"><td></td><td>└ Kanat kabuğu (${escH(c.wingMat.n.split(' (')[0])})</td><td></td><td class="n">${fmt(c.wingMassG,0)}</td><td></td><td></td></tr><tr class="rpt-sub"><td></td><td>└ Gövde+kuyruk kabuğu (${escH(c.fusMat.n.split(' (')[0])})</td><td></td><td class="n">${fmt(c.fusMassG,0)}</td><td></td><td></td></tr><tr class="rpt-sub"><td></td><td>└ Ana seren Ø${fmt(c.dOut,0)}×${fmt(P.st,2)} (${escH(c.mat.n.split(' (')[0])})</td><td></td><td class="n">${fmt(c.sparMassG,0)}</td><td></td><td></td></tr>`);
  }
  const kvr=(a,b)=>`<tr><th>${a}</th><td>${b}</td></tr>`;
  const sum=[kvr('MTOW',`${fmt(c.m,2)} kg`),kvr('Kanat alanı / AR',`${fmt(c.S*1e4,0)} cm² / ${fmt(c.AR,1)}`),kvr('MAC / CG / NP',`${fmt(c.mac,0)} / ${fmt(c.xCG,0)} / ${fmt(c.xnp,0)} mm`),
    kvr('Statik marj',`%${fmt(c.sm*100,1)} MAC`),kvr('Stall hızı / Seyir',`${fmt(c.vs,1)} / ${fmt(P.V,0)} m/s`),kvr('Seren FoS / σ',`${fmt(c.fos,2)} / ${fmt(c.sigmaMax,0)} MPa`),
    kvr('Statik itki / T/W',`${fmt(pr.Tstatic_g,0)} g / ${fmt(pr.tw,2)}`),kvr('Seyir akımı / süre',pr.cruise.ok?`${fmt(pr.cruise.I,1)} A / ${fmt(pr.cruise.t,1)} dk`:'–'),
    kvr('Maks. hız',pr.Vmax?`${fmt(pr.Vmax,1)} m/s (${fmt(pr.Vmax*3.6,0)} km/h)`:'–'),
    ...sv.rows.map(r=>kvr(escH(r.name)+' servo',`≥ ${fmt(r.rec_kgcm,1)} kg·cm (M=${fmt(r.H_Ncm,1)} N·cm)`))].join('');
  pg.innerHTML=`
    <div class="rpt-head"><div><h1>TEKNOFEST 2026 Savaşan İHA — KTR Tek Sayfa Özeti</h1><div>${escH(P.af)} · b=${fmt(P.b,0)} mm · cr/ct=${fmt(P.cr,0)}/${fmt(P.ct,0)} mm · ${escH(P.fus)}/${escH(P.tail)}</div></div><div>${new Date().toLocaleString('tr-TR')}</div></div>
    <div class="rpt-box"><h2>2B Teknik Çizim (üst &amp; yan görünüş)</h2>${svg?`<svg viewBox="0 0 780 510" preserveAspectRatio="xMidYMid meet">${svg}</svg>`:'<div>Çizim alınamadı</div>'}</div>
    <div class="rpt-box"><h2>3B Render</h2>${shot?`<img alt="3B render" src="${shot}">`:'<div>3B görüntü alınamadı</div>'}</div>
    <div class="rpt-box"><h2>BOM — Bileşen &amp; Kütle Tablosu</h2><table><thead><tr><th>#</th><th>Bileşen</th><th>Takım</th><th class="n">g</th><th class="n">x (mm)</th><th class="n">%</th></tr></thead><tbody>${rows}<tr><th colspan="3">TOPLAM</th><th class="n">${fmt(totalG,0)}</th><th></th><th class="n">100</th></tr></tbody></table></div>
    <div class="rpt-box"><h2>Hesap Özeti (ortak motor)</h2><table>${sum}</table>${rf?`<div class="rpt-warn">⚠ ${escH(rf.msg)}</div>`:''}</div>`;
}
function closeReport(){document.getElementById('report-overlay').hidden=true;}
window.IHA_CORE.openReport=openReport;window.IHA_CORE.closeReport=closeReport;
const initHash=location.hash?location.hash.slice(1):'';
showApp(moduleKeys.includes(initHash)?initHash:'v2');