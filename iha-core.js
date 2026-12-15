/* ============================================================
   IHA_CORE — TEK ORTAK HESAP MOTORU (ana pencere)
   Tüm sekmeler (v2, gemini, render) hesapları buradan çağırır.
   ============================================================ */
(function(){
'use strict';
const AF={
  naca2412:['NACA 2412 (Genel amaçlı, dengeli)',1.32,0.120,0.020,0.032],
  clarky:['Clark Y (Düz alt yüzey, kolay üretim)',1.30,0.117,0.034,0.031],
  naca4412:['NACA 4412 (Yüksek taşıma, düşük stall)',1.45,0.120,0.040,0.034],
  sd7037:['SD7037 (Düşük Re yüksek L/D)',1.34,0.092,0.030,0.026],
  mh32:['MH 32 (Hızlı manevra & düşük sürükleme)',1.25,0.087,0.023,0.024],
  eppler423:['Eppler 423 (Yüksek kaldırma / ağır yük)',1.60,0.125,0.095,0.040],
  naca0012:['NACA 0012 (Simetrik, akrobasi/ters uçuş)',1.05,0.120,0.000,0.025]
};
const AIR_MAT={
  cf_foam_sand:{
    n:'Karbon Fiber + Köpük Sandviç (Vakum Kompozit)',
    rho:0.62,areal:860,resin:'%42 Epoksi Reçine + %58 3K Karbon + XPS/Rohacell Çekirdek',
    src:'Hexcel HexPly & SUAS/AIAA DBF Kompozit Sandviç Standartları',
    p:['Birim ağırlık başına en yüksek eğilme ve kabuk burkulma (buckling) direnci','6G–8G kamikaze dalışlarında kanat burulmasını (flutter) önler','Pürüzsüz kalıp yüzeyi ile parazit sürüklemeyi (CD0) düşürür'],
    c:['Vakum torbalama ekipmanı, kalıp ve hassas epoksi tartımı gerektirir','Karbon lifler RF sinyallerini perdeler; GPS/telemetri antenleri dışarı alınmalıdır']
  },
  cf_epoxy:{
    n:'Karbon Fiber Kumaş + Epoksi Reçine (Kalıplı Kabuk)',
    rho:1.55,areal:960,resin:'%40 Havacılık Epoksisi + %60 T300/T700 Karbon Elyaf',
    src:'Toray TORAYCA T300/T700 & Hexcel Laminate Design Guide',
    p:['Çok yüksek çekme dayanımı (600+ MPa) ve elastisite modülü (65–75 GPa)','İnce cidar kalınlığı ile geniş iç aviyonik hacim bırakır','Yorulma direnci yüksektir, tekrarlı sert manevralarda formunu korur'],
    c:['Malzeme ve sarf gideri yüksektir; atölye işçiliği tecrübe ister','Gevrek kırılma davranışı gösterir; sert darbede lifler çatlayabilir']
  },
  balsa_film:{
    n:'Balsa Ağacı İskelet + Isı Büzüşmeli Film Kaplama',
    rho:0.14,areal:760,resin:'Siyanoakrilat (CA) + Alifatik Ahşap Tutkalı (Epoksi sadece kök birleşimde)',
    src:'USDA Forest Products Laboratory (FPL) — Wood Handbook (Ochroma pyramidale)',
    p:['En hafif geleneksel havacılık yapısı; düşük kanat yükü ve düşük stall hızı (Vs)','Lazer kesim sinir (rib) ve çıtalarla çok hızlı prototipleme ve onarım','RF/GPS sinyallerine tamamen geçirgendir'],
    c:['Yüksek G manevralarında burulma rijitliği düşüktür; mutlaka karbon ana seren ister','Nem çeker ve sert gövde üstü inişlerde lif yönünde yarılabilir']
  },
  foam_gf_epoxy:{
    n:'XPS/EPP Köpük Çekirdek + Cam Elyaf & Epoksi Reçine',
    rho:1.85,areal:1160,resin:'%48 Epoksi Reçine + %52 E-Glass (163 gsm) Cam Elyaf + XPS Köpük',
    src:'ASM Composites Handbook & UIUC Low-Reynolds UAV Yapısal Rehberi',
    p:['CNC sıcak tel (hot-wire) ile pahalı kalıba gerek kalmadan tam airfoil profili','Cam elyaf RF/GPS sinyallerini engellemez ve darbe enerjisini iyi sönümler','Karbon fibere göre çok daha ekonomik ve kolay zımparalanabilir'],
    c:['Epoksi reçine köpük gözeneklerine fazla emilirse ağırlık hızla artar','Elastisite modülü (22–24 GPa) karbonun üçte biridir; esnemeyi önlemek için karbon seren şarttır']
  },
  kevlar_cf_epoxy:{
    n:'Hibrit Karbon + Aramid (Kevlar) + Epoksi Reçine',
    rho:1.42,areal:1020,resin:'%42 Epoksi Reçine + %33 Karbon + %25 Aramid (Kevlar 49)',
    src:'DuPont Kevlar 49 Aerospace Technical Guide & Hexcel Hybrid Datasheets',
    p:['Çarpışma ve gövde üstü sert inişlerde gövdenin parçalanmasını önleyen üstün tokluk','Burun bölgesinde RF geçirgenliği sağlayarak kamera ve antenleri korur','Karbon katmanlar eğilme rijitliğini, aramid katmanlar darbe direncini üstlenir'],
    c:['Aramid kumaş kesimi ve zımparalanması zordur (özel mikro-tırtıklı makas gerekir)','Açıkta kalan aramid lifler nem emebilir; kenarlar epoksi ile mühürlenmelidir']
  },
  birch_ply:{
    n:'Huş Havacılık Kontrplağı (Aircraft Plywood) + Balsa Hibrit',
    rho:0.68,areal:1310,resin:'Su Geçirmez Fenolik/Epoksi Bağlayıcı + Lazer Kesim Geçme İskelet',
    src:'USDA FPL Wood Handbook — Yellow Birch Aircraft Grade Plywood (MIL-P-6070)',
    p:['Motor duvarı (firewall), kanat kök kilidi ve iniş yuvalarında yüksek vida/cıvata tutma','Lazer kesimde milimetrik geçme (tab-and-slot) toleransı ve yüksek ezilme direnci','Nem ve titreşime karşı balsa ağacından çok daha dayanıklıdır'],
    c:['Yoğunluğu (0.68 g/cm³) yüksek olduğu için tüm uçakta kullanılırsa MTOW artar','Sadece yüksek yük binen gövde orta bölmesinde balsa/karbon ile birlikte kullanılmalıdır']
  },
  pa12_cf:{
    n:'3B Baskı PA12-CF (Karbon Takviyeli Naylon) + Karbon Boru',
    rho:1.24,areal:1440,resin:'%15–20 Kırpılmış Karbon Elyaf Takviyeli Poliamid 12 (FDM/SLS)',
    src:'EOS / Markforged PA12-CF Engineering Material Datasheet',
    p:['Karmaşık burun kanopisi, kamera gimballeri ve servo yataklarının kalıpsız üretimi','Kırım sonrası kırılan modül birkaç saat içinde 3B yazıcıdan yeniden basılabilir','Yüksek ısı ve darbe dayanımı (PLA/PETG gibi güneşte yumuşamaz)'],
    c:['Katmanlar arası (Z-ekseni) çekme dayanımı sürekli elyaflı kompozitlerin altındadır','Tüm kanat 3B basılırsa uçak ağırlaşır; yalnızca burun/eklem parçalarında önerilir']
  },
  pure_epoxy:{
    n:'Saf Epoksi Reçine (Elyafsız Matris Karşılaştırma Referansı)',
    rho:1.18,areal:1650,resin:'%100 Çift Bileşenli Laminasyon Epoksi Reçinesi (Elyaf Takviyesiz)',
    src:'West System / Gurit SP115 Havacılık Epoksi Reçine Teknik Veri Föyü',
    p:['Karbon, cam elyaf, balsa ve köpük yüzeylere olağanüstü kimyasal yapışma','Düşük kürlenme büzülmesi (<%1) ve yüksek yorulma/kimyasal direnç','Kompozit yapılarda yükü lifler arasında eşit dağıtan temel matris'],
    c:['TEK BAŞINA YAPI ELEMANI OLARAK KULLANILAMAZ: Ağır (1.18 g/cm³) ve gevrektir','Mutlaka karbon veya cam elyaf ile %40–45 reçine / %55–60 elyaf oranında kullanılmalıdır']
  }
};
const MAT={
  cf_pultruded:{n:'Karbon Fiber Pultruded Boru (Yüksek Rijitlik)',s:600,E:115000,rho:1.55,src:'Toray T700 / Pultruded Carbon Spar Datasheet'},
  cf_woven:{n:'Karbon Fiber 3K Örgü + Epoksi Boru',s:520,E:65000,rho:1.52,src:'Hexcel HexPly 3K Twill / Epoxy Laminate'},
  cf_sand:{n:'Karbon Fiber + Köpük Sandviç I-Kiriş',s:420,E:48000,rho:0.65,src:'NASA / AIAA DBF Sandwich Beam Analysis'},
  gf_epoxy:{n:'Cam Elyaf (E-Glass) + Epoksi Reçine Boru',s:260,E:24000,rho:1.85,src:'ASM Engineered Materials Handbook — E-Glass/Epoxy'},
  kevlar_epoxy:{n:'Aramid (Kevlar 49) + Epoksi Kompozit Boru',s:380,E:31000,rho:1.38,src:'DuPont Kevlar 49 / Epoxy Composite Data'},
  al_7075:{n:'Alüminyum 7075-T6 Havacılık Borusu',s:503,E:71700,rho:2.81,src:'ASM Aerospace Specification Metals — Al 7075-T6'},
  al_6061:{n:'Alüminyum 6061-T6 Boru',s:276,E:68900,rho:2.70,src:'ASM Aerospace Specification Metals — Al 6061-T6'},
  balsa_cf:{n:'Balsa + Karbon Şerit Takviyeli Kiriş',s:115,E:16500,rho:0.34,src:'USDA FPL Wood Handbook + Carbon Cap Strip'},
  birch_ply:{n:'Huş Havacılık Kontrplağı (Birch Plywood)',s:68,E:11500,rho:0.68,src:'USDA FPL Wood Handbook — Birch Plywood'},
  epoxy_neat:{n:'Saf Epoksi Reçine (Elyafsız Referans)',s:65,E:3200,rho:1.18,src:'Gurit / West System Neat Epoxy Matrix'},
  balsa_pure:{n:'Saf Orta Yoğunluklu Balsa Kiriş',s:19,E:3400,rho:0.16,src:'USDA FPL Wood Handbook — Balsa (160 kg/m³)'}
};
const FU={
  conv:{
    n:'Konvansiyonel Gövde (Çeken / Tractor)',
    s:[4,5,3,4,5,3],k:.14,pusher:false,
    p:['Yüksek boylamsal kararlılık ve öngörülebilir stall davranışı; KTR doğrulaması kolay','Üretimi ve saha onarımı basit; kırımlardan sonra hızlı toparlanır','Çeken pervane akımı kuyruk yüzeylerine erken kumanda otoritesi sağlar'],
    c:['Burundaki pervane hedef takip kamerasının görüş açısını kısmen daraltabilir','İnce arka kuyruk gövdesi sert iniş ve çarpışmalarda burulmaya açıktır']
  },
  pusher:{
    n:'İtici Pod-ve-Bum (Pusher Pod & Boom)',
    s:[5,4,4,4,4,4],k:.14,pusher:true,
    p:['Burunda tamamen engelsiz geniş açılı kamera ve QR dalış görüşü','Kompakt ön pod sayesinde düşük ıslak alan ve düşük sürükleme','Karbon kuyruk borusu ile hafif ve rijit kuyruk bağlantısı'],
    c:['Arka motor ağırlığı nedeniyle batarya ve aviyonikler en öne yerleştirilmelidir','İniş açısı (flare) fazla olursa itici pervane yere çarpabilir (katlanır pervane önerilir)']
  },
  twin:{
    n:'Çift Kuyruk Bumlu (Twin-Boom Pusher)',
    s:[3,4,4,5,3,4],k:.15,pusher:true,
    p:['Ön merkez podda çok geniş aviyonik, kamera ve batarya hacmi','Çift karbon boru ile yüksek burulma rijitliği ve pervane akışından bağımsız kuyruk','Kamikaze dalışı ve hedef takibinde sıfır pervane titreşimi'],
    c:['İki kuyruk borusu ek parazit sürükleme ve yapısal ağırlık oluşturur','Yalpa (roll) atalet momenti arttığı için ani yatış çevikliği biraz düşer']
  },
  bwb:{
    n:'Harmanlanmış Kanat-Gövde (BWB)',
    s:[4,3,5,4,2,5],k:.04,pusher:true,
    p:['Gövde de taşıma ürettiği için çok yüksek L/D oranı ve uzun havada kalış','Düşük silüet: rakip İHA görüntü işleme algoritmaları için zor hedef','Kompakt ve yekpare kompozit kabuk yapısı'],
    c:['Kalıp ve kompozit vakum üretimi gerektirir; atölye işçiliği yüksektir','Ağırlık merkezi (CG) tolerans aralığı dar olup hassas balans ister']
  },
  wing:{
    n:'Uçan Kanat (Flying Wing)',
    s:[4,2,5,3,3,5],k:0,pusher:true,
    p:['Kuyruksuz tasarım sayesinde minimum sürükleme ve yüksek hız potansiyeli','En yüksek çarpışma dayanımı; kırılacak kuyruk kolu bulunmaz','Az parça sayısı ile hızlı montaj'],
    c:['Refleks kanat profili ve elevon mikseri zorunludur; otopilot PID ayarı hassastır','Sapma (yaw) sönümlemesi düşük olduğu için kamera hedef takibinde salınım yapabilir']
  },
  pod:{
    n:'Modüler Tüp / Kanopi Gövde',
    s:[4,4,4,4,4,4],k:.14,pusher:false,
    p:['Hızlı sökülebilir burun kanopisi ile batarya ve kamera değişimi saniyeler sürer','Karbon omurga + kompozit kabuk birleşimi ile yüksek bakım kolaylığı','Hem it dalaşı hem kamikaze görev yükleri için modüler yerleşim'],
    c:['Bağlantı kilit mekanizmalarında boşluk oluşmaması için sıkı tolerans gerekir','Modüler ek yerleri yerel ağırlık artışı getirebilir']
  },
  cyl:{
    n:'Silindirik Tüp Gövde (Cylindrical)',
    s:[5,4,4,4,5,4],k:.11,pusher:false,
    p:['Dairesel kesit sayesinde bükülme ve burulmaya karşı yüksek rijitlik/ağırlık oranı','Karbon/kompozit boru veya kalıplanmış silindirik kabukla hızlı ve tekrarlanabilir üretim','Simetrik kesit ile yan rüzgârda düşük ve öngörülebilir yan sürükleme'],
    c:['İç aviyonik ve dikdörtgen LiPo batarya yerleşimi için iç kızak/beşik gerektirir','Kanat-gövde birleşiminde silindirik eyer (saddle) adaptörü kullanılmalıdır']
  }
};
const TT={
  std:{n:'Konvansiyonel (+) Kuyruk',vh:.50,vv:.040,k:.14,note:'Yunuslama (elevator) ve sapma (rudder) eksenleri tamamen bağımsızdır. ArduPlane PID ayarı ve KTR kararlılık hesapları en sorunsuz kuyruk tipidir.'},
  vtail:{n:'V-Kuyruk (35° Dihedral)',vh:.52,vv:.042,k:.13,note:'İki eğik yüzey hem yatay hem dikey stabilize görevi görür. Daha az yüzey alanı ve sürükleme sağlar; inişlerde kuyruk yerden korunur. Otopilotta ruddervator mikseri aktif edilmelidir.'},
  ivtail:{n:'Ters V-Kuyruk',vh:.52,vv:.042,k:.13,note:'Çift bomlu ve alttan akışlı gövdelerde kanat girdaplarından kaçınır. Yatışlı dönüşlerde koordineli sapma kontrolü sağlar; iniş takımı yüksekliği pervane/kuyruk açıklığına göre seçilmelidir.'},
  ttail:{n:'T-Kuyruk',vh:.45,vv:.038,k:.15,note:'Yatay stabilize dikey stabilizenin tepesinde yer aldığı için kanat ve pervane türbülansından tamamen temiz akımda çalışır. Yüksek hücum açılarında deep-stall riskine karşı dikey stabilize sereni güçlendirilmelidir.'},
  htail:{n:'H-Kuyruk (Çift Dikey)',vh:.48,vv:.044,k:.15,note:'Yatay stabilizenin uçlarındaki iki dikey yüzey uç plakası etkisi yaratarak yatay kuyruk verimini artırır. Kompakt yükseklik ve çok güçlü sapma (yaw) kararlılığı sunar; hedef kilitlemede kamera sarsıntısını azaltır.'},
  none:{n:'Kuyruksuz (Tailless / Elevon)',vh:0,vv:0,k:0,note:'Uçan kanat ve delta tasarımlar içindir. Boylamsal kararlılık için refleks kanat profili veya negatif washout (kanat ucu burulması) kullanılmalıdır.'}
};

const G=9.81,RHO=1.225;
const defaults={
  b:1650,cr:260,ct:145,sw:0,xw:210,L:1050,wt:'trap',fus:'pusher',af:'naca2412',tail:'std',bh:460,ch:130,bv:140,htailBase:-35,
  V:22,cd0:.032,thr:3200,n:3.5,e:.84,clm:1.32,
  airMat:'cf_foam_sand',wingMat:'balsa_film',fusMat:'cf_epoxy',mat:'cf_pultruded',sd:16,st:1.5,autoStructMass:true,
  kv:900,cells:6,mah:8000,propD:254,propPitch:6,
  aCf:.25,aSp:.45,eCf:.35,eSp:.9,rCf:.35,rSp:.9,dA:20,dE:20,dR:25,
  aileronDeg:0,flapsOn:true,flapDeg:0,slatsOn:true,slatDeg:0,spoilersOn:true,spoilerDeg:0,
  sparPct:30,ribN:3,antExt:false
};
function withDefaults(p){
  const o=Object.assign({},p||{});
  for(const k in defaults){
    if(o[k]===undefined||o[k]===null||(typeof defaults[k]==='number'&&!isFinite(+o[k])))o[k]=defaults[k];
  }
  return o;
}
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- Mini VLM (vortex-lattice): nötr nokta + CLα — kanat/kuyruk, süpürme, sivrilme, downwash doğrudan çözülür ---------- */
const __vlmCache=new Map();
function vlmSurface(cr,ct,b,swDeg,x0,ny,nx,z0){
  z0=z0||0;
  const hs=b/2,t=Math.tan(swDeg*Math.PI/180),pans=[],ys=[];
  for(let i=0;i<=ny;i++)ys.push(-Math.cos(Math.PI*i/ny)*hs);
  const le=y=>x0+Math.abs(y)*t,ch=y=>cr+(ct-cr)*Math.abs(y)/hs;
  for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){
    const y1=ys[i],y2=ys[i+1],f0=j/nx,f1=(j+1)/nx,fa=f0+0.25*(f1-f0),fc=f0+0.75*(f1-f0);
    pans.push({A:[le(y1)+fa*ch(y1),y1,z0],B:[le(y2)+fa*ch(y2),y2,z0],C:[(le(y1)+fc*ch(y1)+le(y2)+fc*ch(y2))/2,(y1+y2)/2,z0]});
  }
  return pans;
}
function vlmSeg(a,b2,c){
  const r1x=c[0]-a[0],r1y=c[1]-a[1],r1z=c[2]-a[2],r2x=c[0]-b2[0],r2y=c[1]-b2[1],r2z=c[2]-b2[2];
  const cx=r1y*r2z-r1z*r2y,cy=r1z*r2x-r1x*r2z,cz=r1x*r2y-r1y*r2x,n=cx*cx+cy*cy+cz*cz;
  if(n<1e-14)return 0;
  const l1=Math.sqrt(r1x*r1x+r1y*r1y+r1z*r1z),l2=Math.sqrt(r2x*r2x+r2y*r2y+r2z*r2z);
  const r0x=b2[0]-a[0],r0y=b2[1]-a[1],r0z=b2[2]-a[2];
  const d=r0x*(r1x/l1-r2x/l2)+r0y*(r1y/l1-r2y/l2)+r0z*(r1z/l1-r2z/l2);
  return cz/(4*Math.PI*n)*d;                      // yalnız z bileşeni (downwash)
}
function vlmNeutral(g){
  const key=[g.b,g.cr,g.ct,g.sw,g.xw,g.tb||0,g.tc||0,g.tx||0,g.tz||0].map(v=>(+v).toFixed(4)).join('|');
  if(__vlmCache.has(key))return __vlmCache.get(key);
  let pans=vlmSurface(g.cr,g.ct,g.b,g.sw,g.xw,32,3,0);const nW=pans.length;
  if(g.tb>0&&g.tc>0)pans=pans.concat(vlmSurface(g.tc,g.tc,g.tb,0,g.tx,16,2,g.tz||0.04));  // kuyruk kanat izi düzleminin dışında (eş düzlemlilik sayısal gürültü üretir)
  const n=pans.length,far=1e4,M=[];
  for(let i=0;i<n;i++){
    const row=new Float64Array(n+1),C=pans[i].C;
    for(let j=0;j<n;j++){
      const A=pans[j].A,B=pans[j].B,Ai=[A[0]+far,A[1],A[2]],Bi=[B[0]+far,B[1],B[2]];
      row[j]=vlmSeg(Ai,A,C)+vlmSeg(A,B,C)+vlmSeg(B,Bi,C);
    }
    row[n]=-Math.sin(Math.PI/180);M.push(row);
  }
  for(let c=0;c<n;c++){                            // kısmi pivotlu Gauss eleme
    let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
    const tmp=M[c];M[c]=M[p];M[p]=tmp;
    for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];if(f!==0)for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}
  }
  const G=new Float64Array(n);
  for(let r=n-1;r>=0;r--){let sum=M[r][n];for(let k=r+1;k<n;k++)sum-=M[r][k]*G[k];G[r]=sum/M[r][r];}
  let Lw=0,Lt=0,Mw=0,Mt=0;
  for(let i=0;i<n;i++){
    const dy=Math.abs(pans[i].B[1]-pans[i].A[1]),L=G[i]*dy,x=(pans[i].A[0]+pans[i].B[0])/2;
    if(i<nW){Lw+=L;Mw+=L*x;}else{Lt+=L;Mt+=L*x;}
  }
  const res=(Lw+Lt)>0&&isFinite(Mw+Mt)?{xnp:(Mw+Mt)/(Lw+Lt),xnpW:Mw/Lw,Lw,Lt,dLtot:2*(Lw+Lt)/(Math.PI/180)}:null;
  if(__vlmCache.size>200)__vlmCache.clear();
  __vlmCache.set(key,res);return res;
}
function calcForMaterials(P,C,wingKey,sparKey,fusKey){
  const bMm=Math.max(100,P.b),crMm=Math.max(40,P.cr),ctMm=Math.max(10,P.ct);
  const b=bMm/1000,cr=crMm/1000,ct=ctMm/1000;
  const S=b*(cr+ct)/2,AR=(b*b)/S,l=ctMm/crMm;
  const mac=(2/3)*crMm*(1+l+l*l)/(1+l); // mm
  const ym=(bMm/6)*(1+2*l)/(1+l); // mm
  const xle=P.xw+ym*Math.tan(P.sw*Math.PI/180); // mm
  const xac=xle+0.25*mac; // mm
  const tailless=(P.fus==='wing'||P.tail==='none');
  const xt=P.L-115; // mm
  const lt=tailless?0:Math.max(60,(xt+25)-xac); // mm
  const tailObj=TT[P.tail]||TT.std;
  const Sh=tailless?0:((+P.shM2>0)?+P.shM2:(tailObj.vh*(mac/1000)*S)/(lt/1000));   // gerçek kuyruk alanı verilmişse onu kullan
  const Sv=tailless?0:((+P.svM2>0)?+P.svM2:(tailObj.vv*b*S)/(lt/1000));

  // Malzeme bazlı ayrı Kanat + Gövde + Ana Seren ağırlık hesabı
  const wingMat=AIR_MAT[wingKey]||AIR_MAT.balsa_film;
  const fusMat=AIR_MAT[fusKey||wingKey]||AIR_MAT.cf_epoxy;
  const airMat=wingMat;
  const mat=MAT[sparKey]||MAT.cf_pultruded;
  const dOut=Math.max(4,+P.sd||16);
  const tWall=Math.max(0.25,+P.st||1.5);
  const dIn=Math.max(0,dOut-2*tWall);
  const areaSparMm2=(Math.PI/4)*(dOut*dOut-dIn*dIn);
  const sparVolCm3=(areaSparMm2*(bMm*1.05))/1000; // %5 merkez birleşim payı
  const sparMassG=sparVolCm3*mat.rho;

  const L_m=Math.max(0.3,P.L/1000);
  const fusMult=P.fus==='twin'?1.24:P.fus==='bwb'?1.12:P.fus==='wing'?0.86:1.0;
  const wingAreaM2=2.15*S;
  const fusAreaM2=(1.8*(Sh+Sv)+0.135*L_m)*fusMult;
  const wingMassG=wingAreaM2*wingMat.areal;
  const fusMassG=fusAreaM2*fusMat.areal;
  const shellMassG=wingMassG+fusMassG;
  const structMassG=Math.round(shellMassG+sparMassG);

  const nonStructG=C.slice(1).reduce((a,c)=>a+(+c.g||0),0);
  const activeStructG=P.autoStructMass?structMassG:(+C[0]?.g||structMassG);
  const totalG=activeStructG+nonStructG;
  const m=totalG/1000;

  const cgNum=(activeStructG*(+C[0]?.x||410))+C.slice(1).reduce((a,c)=>a+(+c.g||0)*(+c.x||0),0);
  const xCG=cgNum/(totalG||1); // mm
  const cg=xCG; // mm

  // Nötr nokta: kanat + kuyruk kaldırma-eğimi ağırlıklı (downwash'lı) analitik formül — VLM ile doğrulandı.
  // (Eski "k" sezgiseli NP'yi ~%14 MAC fazla arkada veriyordu → CG iyimser çıkıyordu.)
  let xnp;
  if(tailless){xnp=xac+(FU[P.fus]?.k||0)*mac;}
  else{
    const aW=liftSlope(AR,+P.sw||0),aT=liftSlope(4.2,0),eta=0.90;
    // DATCOM downwash gradyanı (kuyruk kanat düzleminde, h=0 → muhafazakâr): AR, sivrilme ve kuyruk mesafesine bağlı
    const lam=Math.max(0.05,ctMm/crMm),KA=1/AR-1/(1+Math.pow(AR,1.7)),Kl=(10-3*lam)/7,KH=1/Math.cbrt(2*Math.max(0.15,lt/bMm)),
      cs=Math.cos((+P.sw||0)*Math.PI/180),dEps=Math.min(0.7,Math.max(0.1,4.44*Math.pow(KA*Kl*KH*Math.sqrt(cs),1.19)));
    const kt=aT*eta*(Sh/S)*(1-dEps);
    xnp=(aW*xac+kt*(xt+25))/(aW+kt); // mm (analitik — çapraz kontrol)
  }
  const xnpAnalytic=xnp;
  let npSpreadPctMac=0;
  try{
    const bm=(+P.b||1650)/1000,tbm=tailless?0:Math.sqrt(4.2*Math.max(1e-4,Sh)),tcm=tailless?0:Math.max(1e-4,Sh)/Math.max(1e-4,tbm);
    const vn=vlmNeutral({b:bm,cr:(+P.cr||260)/1000,ct:(+P.ct||145)/1000,sw:+P.sw||0,xw:(+P.xw||210)/1000,tb:tbm,tc:tcm,tx:tailless?0:(xt+25)/1000-0.25*tcm,tz:Math.max(0.02,+P.tailZ||0.04)});
    if(vn&&isFinite(vn.xnp)){xnp=(tailless?vn.xnpW:vn.xnp)*1000;npSpreadPctMac=100*Math.abs(xnp-xnpAnalytic)/(mac||1);}
  }catch(e){}
  const k=(xnp-xac)/(mac||1);
  const sm=(xnp-xCG)/(mac||1);
  const flapD=P.flapsOn!==false?Math.max(0,+P.flapDeg||0):0;
  const slatD=P.slatsOn!==false?Math.max(0,+P.slatDeg||0):0;
  const spoilD=P.spoilersOn!==false?Math.max(0,+P.spoilerDeg||0):0;
  const effClm=Math.max(0.45,P.clm + 0.50*(flapD/40) + 0.30*(slatD/25) - 0.35*(spoilD/60));
  const effCd0=P.cd0 + 0.028*Math.pow(flapD/40,1.3) + 0.008*(slatD/25) + 0.055*(spoilD/60);
  const rho=1.225,g=9.81,Wn=m*g;
  const vs=Math.sqrt(2*Wn/(rho*S*effClm));
  const cl=2*Wn/(rho*P.V*P.V*S);
  const cd=effCd0+(cl*cl)/(Math.PI*P.e*AR);
  const nAbs=Math.max(1.01,Math.abs(+P.n||0));
  const R=(P.V*P.V)/(g*Math.sqrt(nAbs*nAbs-1));
  const om=(g*Math.sqrt(nAbs*nAbs-1)/P.V)*180/Math.PI;
  const nmax=(0.5*rho*P.V*P.V*S*effClm)/(Wn||1);

  // Euler-Bernoulli Ankastre Kiriş + Tam Eliptik İntegral + Burulma (von Mises)
  const I=Math.max(1,(Math.PI/64)*(Math.pow(dOut,4)-Math.pow(dIn,4)));
  const J=2*I;
  const halfSpanMm=Math.max(50,bMm/2);
  const gLoad=isFinite(+P.n)?+P.n:3.5;
  const F_half=0.5*Math.abs(gLoad)*Wn;
  const Fw=F_half;
  const yCpMm=(4/(3*Math.PI))*halfSpanMm;
  const MrootNmm=(2/Math.PI)*F_half*yCpMm;
  const sigmaBend=(MrootNmm*(dOut/2))/I;
  const T_Nmm=Fw*0.25*mac;
  const tauMax=(T_Nmm*(dOut/2))/J;
  const sigmaMax=Math.sqrt(sigmaBend*sigmaBend+3*tauMax*tauMax);
  const fos=sigmaMax>0.01?(mat.s/sigmaMax):999;
  const deflKMap={rect:1/8,elip:(5*Math.PI)/192,trap:1/10,ok:1/3,fok:1/3,delta:1/10,cranked:1/10};
  const deflK=deflKMap[P.wt]||(1/8);
  const tipDeflMm=(deflK*Fw*Math.pow(halfSpanMm,3))/(mat.E*I);
  const signedDeflMm=(gLoad>=0?1:-1)*tipDeflMm;
  const gLimit=Math.abs(gLoad)*fos;

  return{
    S,AR,l,mac,xac,xnp,xnpAnalytic,npSpreadPctMac,xCG,m,cg,sm,vs,cl,cd,ld:cl/cd,D:0.5*rho*P.V*P.V*S*cd,
    R,om,nmax,tw:(P.thr/1000)/(m||1),wl:m/S,Re:(rho*P.V*(mac/1000))/1.81e-5,
    Sh,Sv,lt,phi:Math.acos(1/nAbs)*180/Math.PI,xle,xt,tailless,
    airMat,wingMat,fusMat,mat,dOut,dIn,I,J,Fw,MrootNm:MrootNmm/1000,T_Nm:T_Nmm/1000,
    sigmaBend,tauMax,sigmaMax,fos,tipDeflMm,signedDeflMm,gLimit,gLoad,yCpMm,
    wingMassG,fusMassG,sparMassG,shellMassG,structMassG,nonStructG
  };
}


function calcP(P,C){P=withDefaults(P);return calcForMaterials(P,C,P.wingMat,P.mat,P.fusMat);}
function dragAt(P,c,V){
  const q=.5*RHO*V*V,W=c.m*G,cl=W/(q*c.S);
  return q*c.S*(P.cd0+cl*cl/(Math.PI*P.e*c.AR));
}

/* ---------- 1) İTKİ · AKIM · UÇUŞ SÜRESİ · MAKS. HIZ ---------- */
function propModel(P){
  P=withDefaults(P);
  const D=Math.max(.1,(+P.propD||254)/1000),pitch=Math.max(1,+P.propPitch||6)*.0254,pd=pitch/D;
  const cells=Math.max(1,+P.cells||6),kv=Math.max(50,+P.kv||900),mah=Math.max(100,+P.mah||5000);
  const Vnom=cells*3.7,Vload=cells*3.6,nMax=.85*kv*Vnom/60; // rps (yükte %85 boşta devir)
  const eta=.80,Pav=15,Imax=25*mah/1000;                      // ESC+motor verimi, aviyonik W, 25C sürekli
  const Ct0=.10*(.6+.8*pd),Cp0=.018+.05*pd,J0=1.15*pd;
  const ct=J=>Ct0*Math.max(0,1-J/J0),cp=J=>Cp0*(1-.45*Math.min(1,J/J0));
  const tScale=(+P.thrustScale>0)?Math.min(2,Math.max(0.3,+P.thrustScale)):1;   // motor tablosu/ölçümle kalibrasyon
  const thrust=(n,V)=>tScale*ct(V/(n*D))*RHO*n*n*Math.pow(D,4);
  const pshaft=(n,V)=>cp(V/(n*D))*RHO*Math.pow(n,3)*Math.pow(D,5);
  const amps=(n,V)=>pshaft(n,V)/(eta*Vload);
  const nLim=V=>{
    if(amps(nMax,V)<=Imax)return nMax;
    let lo=1,hi=nMax;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(amps(m,V)>Imax)hi=m;else lo=m;}
    return lo;
  };
  return{D,pitch,pd,cells,kv,mah,Vnom,Vload,nMax,eta,Pav,Imax,Ct0,Cp0,J0,ct,cp,thrust,pshaft,amps,nLim};
}
function propulsion(P,c){
  P=withDefaults(P);
  const {D,pd,cells,kv,mah,Vnom,Vload,nMax,eta,Pav,Imax,J0,thrust,pshaft,amps,nLim}=propModel(P);
  const n0=nLim(0),Tst=thrust(n0,0),Ist=amps(n0,0);
  const Dcr=dragAt(P,c,P.V);
  let cruise={ok:false,I:null,t:null,rpm:null,P:null};
  const nLo=P.V/(D*J0)*1.0001;
  if(nLo<nMax&&thrust(nMax,P.V)>=Dcr){
    let lo=nLo,hi=nMax;for(let i=0;i<50;i++){const m=(lo+hi)/2;if(thrust(m,P.V)<Dcr)lo=m;else hi=m;}
    const n=hi,Pe=pshaft(n,P.V)/eta+Pav,I=Pe/Vload;
    cruise={ok:true,rpm:n*60,P:Pe,I,t:.8*mah/1000/I*60,thrPct:n/nMax*100};
  }
  let Vmax=0;const Vtop=nMax*D*J0;
  for(let V=Math.max(5,c.vs*1.1);V<Vtop;V+=.25){
    const n=nLim(V);if(thrust(n,V)>=dragAt(P,c,V))Vmax=V;
  }
  return{Vnom,Vload,rpmMax:nMax*60,Tstatic_g:Tst/G*1000,Istatic:Ist,Imax,currentLimited:amps(nMax,0)>Imax,
    cruise,Dcr,Vmax,pd,tw:Tst/(c.m*G||1)};
}

/* ---------- 2) KONTROL YÜZEYLERİ · MENTEŞE MOMENTİ · SERVO TORKU ---------- */
function servo(P,c,pr){
  P=withDefaults(P);
  const V=(pr&&pr.Vmax>0)?pr.Vmax:1.3*P.V,q=.5*RHO*V*V;
  const crm=P.cr/1000,ctm=P.ct/1000,hs=P.b/2000;
  const chordAt=eta=>crm+(ctm-crm)*eta;
  const SF=2.0;                                   // servo emniyet katsayısı
  const mk=(name,cfc,span,cloc,qloc,alpha,dmax)=>{
    const cf=cfc*cloc,Sf=span*cf,k=cfc/.30;
    const Ch=.0035*k*alpha+.0075*k*dmax;           // |Ch| = |Ch_a|·α + |Ch_d|·δ  (deg başına)
    const H=Ch*qloc*Sf*cf;                         // N·m
    const tq=H*SF*10.197;                      // kgf·cm  (1:1 kol oranı)
    return{name,cf_mm:cf*1000,span_mm:span*1000,Sf_cm2:Sf*1e4,Ch,H_Ncm:H*100,tq_kgcm:tq,rec_kgcm:Math.ceil(tq*2)/2,alpha,delta:dmax};
  };
  const rows=[];
  const e2=.95,e1=Math.max(.2,e2-P.aSp);
  rows.push(mk('Kanatçık / Aileron (her servo)',P.aCf,(e2-e1)*hs,chordAt((e1+e2)/2),q,4,P.dA));
  if(P.flapsOn!==false){
    const fd=Math.max(15,+P.flapDeg||25);
    rows.push(mk('Flap (her servo)',0.25,0.34*hs,chordAt(0.32),q,4,fd));
  }
  if(P.slatsOn!==false){
    const sd=Math.max(10,+P.slatDeg||18);
    rows.push(mk('Slat (her aktüatör)',0.14,0.60*hs,chordAt(0.55),q*0.85,4,sd));
  }
  if(P.spoilersOn!==false){
    const spd=Math.max(20,+P.spoilerDeg||40);
    rows.push(mk('Spoiler / Hava Freni (her servo)',0.16,0.28*hs,chordAt(0.38),q*0.75,2,spd));
  }
  const vt=P.tail==='vtail'||P.tail==='ivtail';
  if(!c.tailless){
    const Sh=vt?(c.Sh+c.Sv):c.Sh,bh=Math.sqrt(4.2*Sh),ch=Sh/bh;
    rows.push(mk(vt?'Ruddervator (her servo)':'Elevatör',P.eCf,P.eSp*bh*(vt?.5:1),ch,.9*q,8,P.dE));
    if(!vt){const hv=Math.sqrt(1.5*c.Sv),cv=c.Sv/hv;rows.push(mk('Rudder',P.rCf,P.rSp*hv,cv,.9*q,6,P.dR));}
  }
  return{V,q,SF,rows,tailless:c.tailless};
}

/* ---------- 3) RF PERDELEME UYARISI ---------- */
const RF_MSG='Karbon gövde RF sinyallerini keser; GNSS ve telemetri antenlerini dışarı konumlandırın';
function rf(P,C){
  P=withDefaults(P);
  if(!(P.fusMat==='cf_epoxy'||P.fusMat==='cf_foam_sand')||P.antExt)return null;
  const L=+P.L||1e9;
  const parts=(C||[]).filter(x=>/gnss|gps|telemetri/i.test(x.nm||'')&&+x.x>=0&&+x.x<=L).map(x=>x.nm);
  return parts.length?{msg:RF_MSG,parts}:null;
}

/* ---------- 4) OTOMATİK CG DENGELEME (statik marj = %10 MAC) ---------- */
function balance(P,C,target){
  P=withDefaults(P);target=(target==null)?.10:target;
  const idx=(C||[]).findIndex((x,i)=>i>0&&/batarya|lipo|battery/i.test(x.nm||''));
  if(idx<0)return{ok:false,reason:'Bileşen listesinde batarya bulunamadı'};
  const Cc=clone(C);
  Cc[idx].x=0;const a=calcP(P,Cc);Cc[idx].x=1000;const b=calcP(P,Cc);
  const slope=(b.sm-a.sm)/1000;
  if(Math.abs(slope)<1e-9)return{ok:false,reason:'Batarya kütlesi 0 g'};
  const xIdeal=(target-a.sm)/slope,xApplied=Math.min(Math.max(xIdeal,0),+P.L||xIdeal);
  return{ok:true,idx,xOld:+C[idx].x,xIdeal,xApplied:Math.round(xApplied*100)/100,smAfter:a.sm+slope*xApplied,
    clamped:Math.abs(xApplied-xIdeal)>1e-6,name:C[idx].nm};
}

function extras(P,C){
  const c=calcP(P,C),prop=propulsion(P,c);
  return{c,prop,servo:servo(P,c,prop),rf:rf(P,C)};
}

/* ---------- 5) NERVÜR (RIB) LAZER KESİM DXF — 1:1 ---------- */
let customFoil=null;
function loadFoilDat(text,name){
  const pts=[];
  String(text).split(/\r?\n/).forEach(l=>{
    const m=l.trim().split(/[\s,;]+/).map(Number);
    if(m.length>=2&&isFinite(m[0])&&isFinite(m[1])&&Math.abs(m[0])<=1.2&&Math.abs(m[1])<=1)pts.push([m[0],m[1]]);
  });
  if(pts.length<10)return{ok:false,reason:'Geçerli koordinat bulunamadı (Selig .dat bekleniyor)'};
  const xs=pts.map(p=>p[0]),x0=Math.min(...xs),x1=Math.max(...xs);
  customFoil={name:name||'ozel',pts:pts.map(p=>[(p[0]-x0)/(x1-x0),p[1]/(x1-x0)])};
  return{ok:true,n:pts.length};
}
function clearFoil(){customFoil=null;}
function foilPoints(P){
  if(customFoil)return{name:customFoil.name,pts:customFoil.pts,approx:false};
  const a=AF[P.af]||AF.naca2412,t=a[2],m=a[3],p=.4,N=60,up=[],lo=[];
  for(let i=0;i<=N;i++){
    const x=(1-Math.cos(Math.PI*i/N))/2;
    const yt=5*t*(.2969*Math.sqrt(x)-.1260*x-.3516*x*x+.2843*x*x*x-.1036*x*x*x*x);
    const yc=m===0?0:(x<p?m/(p*p)*(2*p*x-x*x):m/((1-p)*(1-p))*((1-2*p)+2*p*x-x*x));
    const dy=m===0?0:(x<p?2*m/(p*p)*(p-x):2*m/((1-p)*(1-p))*(p-x));
    const th=Math.atan(dy);
    up.push([x-yt*Math.sin(th),yc+yt*Math.cos(th)]);
    lo.push([x+yt*Math.sin(th),yc-yt*Math.cos(th)]);
  }
  const pts=up.slice().reverse().concat(lo.slice(1));
  return{name:a[0].split(' (')[0],pts,approx:!/^naca/.test(P.af),camberY:x=>(x<p?m/(p*p)*(2*p*x-x*x):m/((1-p)*(1-p))*((1-2*p)+2*p*x-x*x))};
}
function ribDXF(P){
  P=withDefaults(P);
  const foil=foilPoints(P),nMid=Math.max(0,Math.min(12,Math.round(+P.ribN)||0)),nSt=nMid+2;
  const ents=[];const f=v=>(+v).toFixed(3);
  const layer=(n,col)=>`0\nLAYER\n2\n${n}\n70\n0\n62\n${col}\n6\nCONTINUOUS\n`;
  let yCursor=0;const info=[];
  for(let i=0;i<nSt;i++){
    const eta=i/(nSt-1),chord=P.cr+(P.ct-P.cr)*eta;
    const ys=foil.pts.map(p=>p[1]*chord),hMax=Math.max(...ys)-Math.min(...ys),yMax=Math.max(...ys);
    const oy=yCursor-yMax-8,ox=0;
    // dış kontür (kapalı POLYLINE)
    let s='0\nPOLYLINE\n8\nCUT\n66\n1\n70\n1\n';
    foil.pts.forEach(p=>{s+=`0\nVERTEX\n8\nCUT\n10\n${f(ox+p[0]*chord)}\n20\n${f(oy+p[1]*chord)}\n`;});
    s+='0\nSEQEND\n8\nCUT\n';ents.push(s);
    // seren deliği
    const xs=P.sparPct/100,dHole=(+P.sd||16)+.3;
    let upY=-1e9,loY=1e9;
    for(let k=0;k<foil.pts.length-1;k++){
      const a=foil.pts[k],b=foil.pts[k+1];
      if((a[0]-xs)*(b[0]-xs)<=0&&a[0]!==b[0]){const y=(a[1]+(b[1]-a[1])*(xs-a[0])/(b[0]-a[0]))*chord;upY=Math.max(upY,y);loY=Math.min(loY,y);}
    }
    const fits=(upY-loY)>=dHole+2;
    if(fits)ents.push(`0\nCIRCLE\n8\nCUT\n10\n${f(ox+xs*chord)}\n20\n${f(oy+(upY+loY)/2)}\n30\n0.0\n40\n${f(dHole/2)}\n`);
    const label=`NERV-${i+1}  c=${f(chord)} mm  ${foil.name}${fits?'':'  [SEREN SIGMIYOR]'}`;
    ents.push(`0\nTEXT\n8\nLABEL\n10\n${f(ox+2)}\n20\n${f(oy-6)}\n30\n0.0\n40\n3.0\n1\n${label}\n`);
    info.push({i:i+1,chord,fits});
    yCursor=oy+Math.min(...ys)-14;
  }
  const note=`1:1 mm | kerf telafisi YOK | ${foil.approx?'Profil NACA-4 hane esdegeri (t/c, kambur AF tablosundan) - gercek koordinat icin .dat yukleyin':'Profil koordinatlari birebir'}`;
  ents.push(`0\nTEXT\n8\nLABEL\n10\n0.0\n20\n${f(yCursor-4)}\n30\n0.0\n40\n3.0\n1\n${note}\n`);
  const dxf='0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n'+
    '0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLTYPE\n70\n1\n0\nLTYPE\n2\nCONTINUOUS\n70\n0\n3\nSolid line\n72\n65\n73\n0\n40\n0.0\n0\nENDTAB\n'+
    '0\nTABLE\n2\nLAYER\n70\n2\n'+layer('CUT',1)+layer('LABEL',3)+'0\nENDTAB\n0\nENDSEC\n'+
    '0\nSECTION\n2\nENTITIES\n'+ents.join('')+'0\nENDSEC\n0\nEOF\n';
  return{dxf,info,foil};
}
function downloadText(name,text,mime){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:mime||'application/octet-stream'}));
  a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);
}
function downloadRibDXF(P){
  const src=P||state.P;if(!src)return{ok:false,reason:'Tasarım verisi yok'};
  const r=ribDXF(src);
  downloadText('nervur_'+(String(src.af||'foil'))+'_1-1.dxf',r.dxf,'application/dxf');
  return{ok:true,info:r.info,approx:r.foil.approx};
}

/* ---------- ORTAK STATE (tek merkez) ---------- */
const state={P:null,C:[],calc:null,ext:null,seq:0};
function update(P,C){
  state.P=withDefaults(clone(P));state.C=clone(C||[]);
  try{state.ext=extras(state.P,state.C);state.calc=state.ext.c;}catch(e){console.warn('IHA_CORE.update:',e);}
  state.seq++;
}


/* ---------- 6) UÇUŞ & RÜZGÂR SİMÜLASYONU — GERÇEK 6-DOF FİZİK ÇEKİRDEĞİ ----------
   Model: katı gövde, 6 serbestlik derecesi (NED ekseni, Euler açıları), RK4 @240 Hz.
   Girdi: tasarımın gerçek verileri (kütle, S, AR, MAC, SM, Sh/Sv/lt, pervane+motor+batarya,
   bileşen kütle/konumları, kontrol yüzeyi geometrisi). Uydurma "sahte stall" yok:
   stall, CL(α) eğrisindeki akış ayrılmasından; trim, Cm=0 şartından; itki, pervane eğrisinden gelir. */
function simPropAt(PM,thr,V){
  const n=Math.min(Math.max(0,thr)*PM.nMax,PM.nLim(Math.max(0,V)));
  const T=Math.max(0,PM.thrust(n,Math.max(0,V)));
  const I=PM.amps(n,Math.max(0,V))+PM.Pav/PM.Vload;
  return{n,T,I};
}
function liftSlope(AR,sweepDeg){
  const k=0.95,t=Math.tan((sweepDeg||0)*Math.PI/180);
  return 2*Math.PI*AR/(2+Math.sqrt(4+AR*AR*(1+t*t)/(k*k)));
}
function flapTau(x){x=Math.min(0.6,Math.max(0.05,x));return Math.min(0.9,1.129*Math.pow(x,0.7567)-0.0563*x*x);}

function createFlightSim(P,calcRes,comps){
  P=withDefaults(P);
  const C=(comps&&comps.length)?comps:(state.C||[]);
  const c=calcRes||calcP(P,C);
  const PM=propModel(P);
  const m=Math.max(0.3,+c.m||2.5),W=m*G;
  const S=Math.max(0.05,+c.S||0.33),AR=Math.max(2.0,+c.AR||8.0);
  const b=Math.max(0.3,(+P.b||1650)/1000),mac=Math.max(0.05,(+c.mac||200)/1000);
  const sm=Number.isFinite(+c.sm)?+c.sm:0.08;
  const tailless=!!c.tailless;
  const sweep=+P.sw||0;
  const vt=P.tail==='vtail'||P.tail==='ivtail';

  /* ---- Kanat aerodinamiği ---- */
  const flapD=P.flapsOn!==false?Math.max(0,+P.flapDeg||0):0;
  const slatD=P.slatsOn!==false?Math.max(0,+P.slatDeg||0):0;
  const spoilD=P.spoilersOn!==false?Math.max(0,+P.spoilerDeg||0):0;
  const clMax=Math.max(0.5,(+P.clm||1.32)+0.50*(flapD/40)+0.30*(slatD/25)-0.35*(spoilD/60));
  const cd0=Math.max(0.012,(+P.cd0||0.032)+0.028*Math.pow(flapD/40,1.3)+0.008*(slatD/25)+0.055*(spoilD/60));
  const eOsw=Math.max(0.5,+P.e||0.84);
  const aWing=liftSlope(AR,sweep);
  const Sh=Math.max(0,+c.Sh||0),Sv=Math.max(0,+c.Sv||0),lt=Math.max(0.05,(+c.lt||400)/1000);
  const ARt=4.2,ARv=1.5,aT=liftSlope(ARt,0),aV=liftSlope(ARv,0);
  const etaT=0.90;
  const downwash=Math.min(0.6,2*aWing/(Math.PI*AR));
  const clAlpha=aWing+(tailless?0:aT*etaT*(Sh/S)*(1-downwash));   // uçak toplam CLα [1/rad]
  const afEntry=AF[P.af]||AF.naca2412,camber=afEntry?afEntry[3]:0.02;
  const alpha0=(-100*camber-0.12*flapD)*Math.PI/180;              // sıfır-taşıma açısı
  const sgn=Math.sign;
  // Akış ayrılması (Beard–McLain karışımı). αs, eğrinin tepe CL'si CLmax olacak biçimde çözülür.
  const M_BL=14;
  function sigma(a,as){const e1=Math.exp(-M_BL*(a-as)),e2=Math.exp(M_BL*(a+as));return(1+e1+e2)/((1+e1)*(1+e2));}
  function clRaw(a,as){
    const s=sigma(a,as),lin=clAlpha*(a-alpha0);
    return(1-s)*lin+s*(1.15*Math.sin(a)*Math.cos(a));
  }
  let lo=alpha0+0.05,hi=40*Math.PI/180;
  const peak=as=>{let mx=-9;for(let a=0;a<=45*Math.PI/180;a+=0.004)mx=Math.max(mx,clRaw(a,as));return mx;};
  for(let i=0;i<28;i++){const mid=(lo+hi)/2;if(peak(mid)<clMax)lo=mid;else hi=mid;}
  const alphaS=(lo+hi)/2;                                         // blend merkezi
  let aPk=0,cPk=-9;for(let a=0;a<=45*Math.PI/180;a+=0.002){const v=clRaw(a,alphaS);if(v>cPk){cPk=v;aPk=a;}}
  const alphaCrit=aPk;                                            // gerçek stall açısı (CLmax noktası)
  function aeroCoef(a){
    const s=sigma(a,alphaS),lin=clAlpha*(a-alpha0);
    const cl=(1-s)*lin+s*(1.15*Math.sin(a)*Math.cos(a));
    const clA=Math.max(-0.8,Math.min(lin,clMax*1.0));
    const cdAtt=cd0+(clA*clA)/(Math.PI*eOsw*AR);
    const cd=(1-s)*cdAtt+s*(cd0+1.15*Math.sin(a)*Math.sin(a));
    return{cl,cd,lin,s};
  }

  /* ---- Atalet momentleri: bileşen kütle/konumlarından ---- */
  const L_m=Math.max(0.4,(+P.L||1050)/1000);
  const xCGm=(+c.xCG||0)/1000,xacm=(+c.xac||0)/1000;
  let Iy=0;
  (C||[]).forEach((it,i)=>{ if(i===0&&P.autoStructMass!==false)return;
    const g=(+it.g||0)/1000,d=((+it.x||0)/1000)-xCGm;Iy+=g*d*d;});
  const wingKg=(+c.wingMassG||0.25*m*1000)/1000,fusKg=(+c.fusMassG||0.15*m*1000)/1000,sparKg=(+c.sparMassG||0)/1000;
  const structCenter=((+C[0]?.x)||(0.4*L_m*1000))/1000;
  Iy+=wingKg*((xacm-xCGm)*(xacm-xCGm)+mac*mac/12)+fusKg*(L_m*L_m/12+((L_m/2)-xCGm)*((L_m/2)-xCGm));
  if(P.autoStructMass===false&&C[0]){const g0=(+C[0].g||0)/1000;Iy+=g0*Math.pow(structCenter-xCGm,2);}
  const compKg=(C||[]).slice(1).reduce((a,it)=>a+(+it.g||0)/1000,0);
  Iy=Math.max(0.01,Iy+0.0*compKg);
  const Ix=Math.max(0.01,wingKg*b*b/12*0.95+sparKg*b*b/12+fusKg*0.01+compKg*0.004);
  const Iz=Math.max(0.015,Ix+Iy);

  /* ---- Boylamsal türevler ---- */
  const Vh=tailless?0:Math.max(0.05,(Sh*lt)/(S*mac));
  const Vv=tailless?0.012:Math.max(0.01,(Sv*lt)/(S*b));
  const tauE=flapTau(+P.eCf||0.35),tauR=flapTau(+P.rCf||0.35),tauA=flapTau(+P.aCf||0.25);
  // elevon geometrisi (aileron yüzeyi) — kuyruksuzda yunuslama kumandası da buradan
  const hs=b/2,crm=(+P.cr||260)/1000,ctm=(+P.ct||145)/1000;
  const e2=0.95,e1=Math.max(0.2,e2-(+P.aSp||0.45));
  const chordAt=y=>crm+(ctm-crm)*(y/hs);
  let intCY=0,intC=0;const NI=40;
  for(let i=0;i<NI;i++){const y=(e1+(e2-e1)*(i+0.5)/NI)*hs,dy=(e2-e1)*hs/NI;intCY+=chordAt(y)*y*dy;intC+=chordAt(y)*dy;}
  const aSec=2*Math.PI*0.9;
  const ClDa=Math.max(0.02,0.9*(2*aSec*tauA/(S*b))*intCY);          // aileron/elevon roll gücü [1/rad]
  let CmDe;
  if(tailless){CmDe=-(aSec*tauA*(2*intC)/S)*(0.75)*0.9*0.8;}
  else{CmDe=-(Vh*etaT*aT*tauE*Math.min(1,Math.max(0.3,+P.eSp||0.9)));if(vt)CmDe*=0.67;}
  const CmNP0=-2.35*camber;                                         // NP etrafında Cm0 (kanat kambur momenti)
  const Cmq=tailless?-3.0:-(2*aT*etaT*Vh*(lt/mac)+0.5);
  const cmOf=(a,de,qh)=>CmNP-sm*clAlpha*(a-alpha0)+CmDe*de+Cmq*qh;  // doğrusal Cm(α): CG'ye göre
  /* ---- Yanal-yönsel türevler ---- */
  const CYb=-(aV*0.95*Sv/S+0.06),CYdr=tailless?0:(aV*0.95*tauR*Sv/S);
  const Cnb=Math.max(0.012,aV*0.95*Vv+0.012);
  const Cnr=-(2*aV*0.95*Vv*(lt/b)+0.012);
  const CnDr=tailless?-0.01:-(aV*0.95*tauR*Vv*Math.min(1,Math.max(0.3,+P.rSp||0.9)));
  const Clp=-(aWing/12)*(1+3*(ctm/crm))/(1+(ctm/crm));
  const tanSw=Math.tan(sweep*Math.PI/180);

  /* ---- Çalışma noktası (trim) ---- */
  const rho0=RHO;
  const Vmin=Math.sqrt(2*W/(rho0*S*clMax));
  const V0=Math.max(+P.V||22,1.15*Vmin);
  const q0=0.5*rho0*V0*V0,clTrim=W/(q0*S);
  const alphaTrim=alpha0+clTrim/clAlpha;
  // Cruise'da kuyruk açısı/trim ile δe≈0 yapılır (kuyruksuzda elevon bunu taşır): etkin Cm0 buna göre
  const CmNP=tailless?CmNP0:sm*clAlpha*(alphaTrim-alpha0);
  const deTrimRaw=(sm*clAlpha*(alphaTrim-alpha0)-CmNP0)/CmDe;       // trim yapılmasaydı cruise'da gereken δe [rad]
  const aSlow=alpha0+0.9*clMax/clAlpha,deSlow=(sm*clAlpha*(aSlow-alpha0)-CmNP)/CmDe;   // yavaş uçuşta (0.9·CLmax) gereken δe [rad]
  const deTrim=(sm*clAlpha*(alphaTrim-alpha0)-CmNP)/CmDe;          // Cm=0 ⇒ gerekli elevatör [rad], TA aşağı +
  const dEmax=Math.max(5,+P.dE||20)*Math.PI/180;
  const dAmax=Math.max(5,+P.dA||20)*Math.PI/180;
  const dRmax=Math.max(5,+P.dR||25)*Math.PI/180;
  const aeroT=aeroCoef(alphaTrim);
  const Dtrim=q0*S*aeroT.cd;
  // trim gaz: T(thr,V0)=D
  let tLo=0,tHi=1;
  for(let i=0;i<40;i++){const mid=(tLo+tHi)/2;if(simPropAt(PM,mid,V0).T<Dtrim)tLo=mid;else tHi=mid;}
  const thrTrim=tHi,TmaxV0=simPropAt(PM,1,V0).T,thrustOk=TmaxV0>=Dtrim;
  function trimFor(V){
    V=Math.max(3,V);const qv=0.5*rho0*V*V,cl=W/(qv*S),a=alpha0+cl/clAlpha,ac=aeroCoef(a),Dv=qv*S*ac.cd;
    let lo2=0,hi2=1;for(let i=0;i<40;i++){const mid=(lo2+hi2)/2;if(simPropAt(PM,mid,V).T<Dv)lo2=mid;else hi2=mid;}
    const Tmx=simPropAt(PM,1,V).T;
    return{V,alpha:a,de:(sm*clAlpha*(a-alpha0)-CmNP)/CmDe,thr:hi2,cl,D:Dv,Tmax:Tmx,ok:(cl<=clMax*0.985)&&Tmx>=Dv};
  }
  const baseDeflPerG=Math.max(0.5,(+c.tipDeflMm||12)/Math.max(0.5,Math.abs(+c.gLoad||3.5)));
  const h0=100;

  const unstableLong=!(sm>0.005);
  const wSP=unstableLong?0:Math.sqrt(Math.max(1e-6,(q0*S*mac*(sm*clAlpha))/Iy));
  const zSP=unstableLong?0:((-(q0*S*mac*mac/(2*V0))*Cmq/Iy)+(q0*S*clAlpha/(m*V0)))/(2*wSP);
  const wDR=Math.sqrt(Math.max(1e-6,q0*S*b*Cnb/Iz));
  const pRoll=Math.abs(ClDa/Clp)*dAmax*(2*V0/b)*180/Math.PI;
  const trimOk=Math.abs(deSlow)<=dEmax*0.9&&(!tailless||Math.abs(deTrim)<=dEmax*0.9);
  // --- CG penceresi: arka sınır = min. SM (%7); ön sınır = Vs'e yakın hızda (0.9·CLmax) elevatör yetkisi.
  //     Kuyruk açısı cruise'da δe≈0 verecek biçimde ayarlı varsayılır → yetki yalnız ΔCL'yi karşılamalı (|δe| ≤ %80 limit).
  const smMinAft=0.07,clSlow=0.9*clMax,dCL=Math.max(0.1,clSlow-clTrim);
  const smMaxFwd=Math.min(0.30,0.80*dEmax*Math.abs(CmDe)/dCL);
  const xnpMm=+c.xnp||0,macMm=mac*1000;
  const cgAft=xnpMm-smMinAft*macMm,cgFwd=xnpMm-smMaxFwd*macMm,cgNow=+c.xCG||0;
  const cgWindowExists=cgFwd<=cgAft;
  const cgFirst=cgWindowExists?xnpMm-Math.min(smMaxFwd,Math.max(smMinAft+0.03,0.11))*macMm:NaN;
  const cgOk=cgWindowExists&&cgNow<=cgAft+0.5&&cgNow>=cgFwd-0.5;
  const cgShiftMm=cgWindowExists?(cgNow>cgAft?cgNow-cgAft:(cgNow<cgFwd?cgNow-cgFwd:0)):NaN;   // + = öne alınmalı
  const nuAir=1.46e-5,ReCruise=V0*mac/nuAir,ReStall=Vmin*mac/nuAir;
  let Vmax=0,cruiseI=0,cruiseMin=0;try{const pr=propulsion(P,c);Vmax=pr.Vmax||0;if(pr.cruise&&pr.cruise.ok){cruiseI=pr.cruise.I;cruiseMin=pr.cruise.t;}}catch(e){}
  const report={
    deTrimRawDeg:deTrimRaw*180/Math.PI,deSlowDeg:deSlow*180/Math.PI,cgAft,cgFwd,cgFirst,cgNow,cgOk,cgWindowExists,cgShiftMm,smMaxFwd,ReCruise,ReStall,npSpread:+c.npSpreadPctMac||0,unstableLong,V0,Vs:Vmin,Vmax,cruiseI,cruiseMin,alphaTrimDeg:alphaTrim*180/Math.PI,alphaCritDeg:alphaCrit*180/Math.PI,alpha0Deg:alpha0*180/Math.PI,
    CLtrim:clTrim,CLmax:clMax,clAlpha,LDtrim:clTrim/aeroT.cd,deTrimDeg:deTrim*180/Math.PI,deLimitDeg:dEmax*180/Math.PI,trimOk,
    thrTrimPct:thrTrim*100,thrustOk,Tavail:TmaxV0,Dtrim,thrustMargin:TmaxV0/Math.max(0.01,Dtrim),
    wSP,zSP,wDR,rollRateDegS:pRoll,SM:sm,CmDe,Clp,ClDa,Cnb,Cnr,Iy,Ix,Iz,Cmq,tailless
  };

  /* ---- Durum ---- */
  const st={
    t:0,running:false,finished:false,duration:20.0,
    windSpeed:6,windAngleDeg:35,alphaCmdDeg:alphaTrim*180/Math.PI,autopilot:true,vCmd:V0,
    Va:V0,gamma:0,theta:alphaTrim,q:0,psi:0,r:0,phi:0,p:0,yPos:0,
    gustTimer:-1,gustAmp:0,
    alphaDeg:alphaTrim*180/Math.PI,betaDeg:0,gLoad:1.0,tipDeflMm:baseDeflPerG,
    stall:false,stallEver:false,stallReason:'',stallFix:'',stallItems:[],status:'Dengeli',alphaCritDeg:alphaCrit*180/Math.PI,vs:Vmin,sm,
    // yeni gerçek-veri alanları
    cl:clTrim,cd:aeroT.cd,thr:thrTrim,thrustN:Dtrim,currentA:0,usedMah:0,de:deTrim,da:0,dr:0,
    gs:V0,roc:0,hAgl:h0,xTrack:0,yTrack:0,report,deSat:false,thrSat:false
  };
  let last;
  let X,ctl,rng,turb,ap,wS=[0,0],trimCur=null,trimKey=-1;
  function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  function gauss(){let u=0,v=0;while(!u)u=rng();v=rng();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
  function rotM(phi,th,psi){
    const cf=Math.cos(phi),sf=Math.sin(phi),ct=Math.cos(th),stt=Math.sin(th),cp=Math.cos(psi),sp=Math.sin(psi);
    return[[ct*cp,sf*stt*cp-cf*sp,cf*stt*cp+sf*sp],[ct*sp,sf*stt*sp+cf*cp,cf*stt*sp-sf*cp],[-stt,sf*ct,cf*ct]];
  }
  function windAt(){
    const wr=st.windAngleDeg*Math.PI/180;
    let wx=wS[0],wy=wS[1],wz=0;
    wx+=turb[0];wy+=turb[1];wz+=-turb[2];
    if(st.gustTimer>=0){
      const dur=0.70,g=st.gustAmp*0.5*(1-Math.cos(2*Math.PI*Math.min(st.gustTimer,dur)/dur));
      wz+=-g;                                   // yukarı dikey darbe
      wx+=-0.45*g*Math.cos(wr);wy+=-0.45*g*Math.sin(wr);
    }
    return[wx,wy,wz];
  }
  // X = [x,y,z, vx,vy,vz, phi,th,psi, p,q,r]
  function deriv(Xv,u,wind,out){
    const R=rotM(Xv[6],Xv[7],Xv[8]);
    const vax=Xv[3]-wind[0],vay=Xv[4]-wind[1],vaz=Xv[5]-wind[2];
    const ub=R[0][0]*vax+R[1][0]*vay+R[2][0]*vaz,vb=R[0][1]*vax+R[1][1]*vay+R[2][1]*vaz,wb=R[0][2]*vax+R[1][2]*vay+R[2][2]*vaz;
    const Va=Math.max(2.0,Math.sqrt(ub*ub+vb*vb+wb*wb));
    const alpha=Math.atan2(wb,Math.max(0.5,ub)),beta=Math.asin(Math.max(-1,Math.min(1,vb/Va)));
    const hh=Math.max(0,-Xv[2]),rho=RHO*Math.pow(Math.max(0.5,1-2.2558e-5*hh),4.2559);
    const qd=0.5*rho*Va*Va;
    const ac=aeroCoef(alpha);
    const p=Xv[9],q=Xv[10],r=Xv[11];
    const ph=p*b/(2*Va),qh=q*mac/(2*Va),rh=r*b/(2*Va);
    const clBeta=-(0.03+0.25*Math.max(0,ac.lin)*tanSw);
    const CY=CYb*beta+CYdr*u.dr;
    const Cl=clBeta*beta+Clp*ph+0.25*ac.cl*rh+ClDa*u.da+0.1*Math.abs(CnDr)*u.dr*0;
    const Cm=CmNP-sm*clAlpha*(alpha-alpha0)+CmDe*u.de+Cmq*qh;
    const Cn=Cnb*beta+Cnr*rh-0.125*ac.cl*ph-0.2*ac.cl*ClDa*u.da+CnDr*u.dr;
    const L=qd*S*ac.cl,D=qd*S*ac.cd,Y=qd*S*CY,T=u.T;
    const dx=-vax/Va,dy=-vay/Va,dz=-vaz/Va;
    // gövde eksenine çevir: drag yönü = -va_b/Va
    const dbx=-ub/Va,dby=-vb/Va,dbz=-wb/Va;
    const Fx=D*dbx+L*Math.sin(alpha)+T,Fy=D*dby+Y,Fz=D*dbz-L*Math.cos(alpha);
    const ax=(R[0][0]*Fx+R[0][1]*Fy+R[0][2]*Fz)/m,ay=(R[1][0]*Fx+R[1][1]*Fy+R[1][2]*Fz)/m,az=(R[2][0]*Fx+R[2][1]*Fy+R[2][2]*Fz)/m+G;
    const Lm=qd*S*b*Cl,Mm=qd*S*mac*Cm,Nm=qd*S*b*Cn;
    const ph_=Xv[6],th=Xv[7];
    const tth=Math.tan(Math.max(-1.4,Math.min(1.4,th))),cth=Math.max(0.05,Math.cos(th));
    out[0]=Xv[3];out[1]=Xv[4];out[2]=Xv[5];
    out[3]=ax;out[4]=ay;out[5]=az;
    out[6]=p+(q*Math.sin(ph_)+r*Math.cos(ph_))*tth;
    out[7]=q*Math.cos(ph_)-r*Math.sin(ph_);
    out[8]=(q*Math.sin(ph_)+r*Math.cos(ph_))/cth;
    out[9]=(Lm+(Iy-Iz)*q*r)/Ix;out[10]=(Mm+(Iz-Ix)*r*p)/Iy;out[11]=(Nm+(Ix-Iy)*p*q)/Iz;
    return{Va,alpha,beta,cl:ac.cl,cd:ac.cd,s:ac.s,L,D,T,n:(L*Math.cos(alpha)+T*Math.sin(alpha))/W,CL:ac.cl};
  }
  function rk4(Xv,h,u,wind){
    const k1=new Array(12),k2=new Array(12),k3=new Array(12),k4=new Array(12),tmp=new Array(12);
    deriv(Xv,u,wind,k1);
    for(let i=0;i<12;i++)tmp[i]=Xv[i]+0.5*h*k1[i];deriv(tmp,u,wind,k2);
    for(let i=0;i<12;i++)tmp[i]=Xv[i]+0.5*h*k2[i];deriv(tmp,u,wind,k3);
    for(let i=0;i<12;i++)tmp[i]=Xv[i]+h*k3[i];const d=deriv(tmp,u,wind,k4);
    for(let i=0;i<12;i++)Xv[i]+=h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]);
    return d;
  }
  function wrap(a){while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;}

  function reset(opts){
    if(opts){
      if(Number.isFinite(+opts.windSpeed))st.windSpeed=+opts.windSpeed;
      if(Number.isFinite(+opts.windAngleDeg))st.windAngleDeg=+opts.windAngleDeg;
      if(Number.isFinite(+opts.vCmd))st.vCmd=Math.max(Math.max(3,Vmin*0.8),+opts.vCmd);
    }
    const tr=trimFor(st.vCmd);trimCur=tr;trimKey=st.vCmd;
    if(opts&&Number.isFinite(+opts.alphaCmdDeg))st.alphaCmdDeg=+opts.alphaCmdDeg;
    else st.alphaCmdDeg=tr.alpha*180/Math.PI;
    rng=mulberry(20260);turb=[0,0,0];
    const wr=st.windAngleDeg*Math.PI/180,w0=[-st.windSpeed*Math.cos(wr),-st.windSpeed*Math.sin(wr),0];
    wS=[w0[0],w0[1]];
    const R=rotM(0,tr.alpha,0);
    const vb=[tr.V*Math.cos(tr.alpha),0,tr.V*Math.sin(tr.alpha)];
    const va=[R[0][0]*vb[0]+R[0][2]*vb[2],R[1][0]*vb[0]+R[1][2]*vb[2],R[2][0]*vb[0]+R[2][2]*vb[2]];
    X=[0,0,-h0,va[0]+w0[0],va[1]+w0[1],va[2]+w0[2],0,tr.alpha,0,0,0,0];
    ctl={de:tr.de,da:0,dr:0,thrState:tr.thr,Tn:simPropAt(PM,tr.thr,tr.V).T,Iv:0,mah:0,de0:tr.de,thr0:tr.thr,I:simPropAt(PM,tr.thr,tr.V).I};
    ap={psiCmd:0};
    st.t=0;st.running=false;st.finished=false;
    st.Va=tr.V;st.gamma=0;st.theta=tr.alpha;st.q=0;st.psi=0;st.r=0;st.phi=0;st.p=0;st.yPos=0;
    st.gustTimer=-1;st.gustAmp=0;
    st.alphaDeg=tr.alpha*180/Math.PI;st.betaDeg=0;st.gLoad=1.0;st.tipDeflMm=baseDeflPerG;
    st.cl=tr.cl;st.cd=tr.D/(0.5*rho0*tr.V*tr.V*S);st.thr=tr.thr;st.thrustN=tr.D;st.currentA=ctl.I;st.usedMah=0;
    st.de=tr.de;st.da=0;st.dr=0;st.gs=Math.hypot(X[3],X[4]);st.roc=0;st.hAgl=h0;st.xTrack=0;st.yTrack=0;
    st.stall=false;st.stallEver=false;st.stallReason='';st.stallFix='';st.stallItems=[];st.status='Dengeli';st.deSat=false;st.thrSat=false;
    last={Va:tr.V,alpha:tr.alpha,beta:0,cl:tr.cl,cd:st.cd,s:0,L:W,D:tr.D,T:tr.D,n:1};
  }
  function triggerGust(ampMs){st.gustTimer=0;st.gustAmp=Math.max(3.5,+ampMs||7.0);}

  function control(h,d){
    if(st.autopilot===false){
      // SERBEST UÇUŞ: kumanda yüzeyleri ve gaz trim'de sabit — uçağın doğal (açık-çevrim) kararlılığı görülür
      ctl.de=ctl.de0;ctl.da=0;ctl.dr=0;st.deSat=false;st.thrSat=false;
      ctl.thrState=ctl.thr0;const pr0=simPropAt(PM,ctl.thrState,d.Va);ctl.Tn=pr0.T;ctl.I=pr0.I;ctl.mah+=pr0.I*h/3.6;
      return;
    }
    // --- Otopilot: α-tutma (elevatör), hız-tutma (gaz), kanat-seviye + yönelim (aileron), yaw sönümleyici (rudder) ---
    const alphaCmd=Math.max(-4,Math.min(24,st.alphaCmdDeg))*Math.PI/180;
    const deFF=(sm*clAlpha*(alphaCmd-alpha0)-CmNP)/CmDe;
    // kazanç çizelgeleme: kumanda yetkisi (CmDe, ClDa, CnDr) ve dinamik basınç ile ölçeklenir
    const qd=0.5*rho0*d.Va*d.Va,qref=0.5*rho0*V0*V0,sched=Math.max(0.6,Math.min(3.0,qref/Math.max(1,qd)));
    const gE=Math.min(8,sched/Math.max(0.05,Math.abs(CmDe))),gA=Math.min(12,sched/Math.max(0.03,ClDa)),gR=Math.min(10,sched/Math.max(0.01,Math.abs(CnDr)));
    const deCmd=deFF+0.70*gE*(d.alpha-alphaCmd)+0.08*gE*X[10];
    const eRate=6.0;                                           // servo hızı [rad/s] ≈ 340°/s
    let de=ctl.de+Math.max(-eRate*h,Math.min(eRate*h,deCmd-ctl.de));
    st.deSat=Math.abs(de)>=dEmax-1e-6||Math.abs(deCmd)>dEmax;
    ctl.de=Math.max(-dEmax,Math.min(dEmax,de));
    const phiCmd=Math.max(-0.35,Math.min(0.35,0.9*wrap(ap.psiCmd-X[8])));
    const daCmd=0.40*gA*(phiCmd-X[6])-0.07*gA*X[9];
    ctl.da+=Math.max(-eRate*h,Math.min(eRate*h,daCmd-ctl.da));
    ctl.da=Math.max(-dAmax,Math.min(dAmax,ctl.da));
    const drCmd=0.014*gR*X[11];
    ctl.dr+=Math.max(-eRate*h,Math.min(eRate*h,drCmd-ctl.dr));
    ctl.dr=Math.max(-dRmax,Math.min(dRmax,ctl.dr));
    // gaz PI (hız hedefi V0)
    if(trimKey!==st.vCmd){trimCur=trimFor(st.vCmd);trimKey=st.vCmd;}
    const ev=st.vCmd-d.Va;
    ctl.Iv=Math.max(-0.6,Math.min(0.6,ctl.Iv+0.03*ev*h));
    const thrCmd=Math.max(0,Math.min(1,trimCur.thr+0.06*ev+ctl.Iv));
    st.thrSat=thrCmd>=0.995&&ev>1.0;
    ctl.thrState+=(thrCmd-ctl.thrState)*Math.min(1,h/0.15);
    const pr=simPropAt(PM,ctl.thrState,d.Va);
    ctl.Tn=pr.T;ctl.I=pr.I;ctl.mah+=pr.I*h/3.6;
  }

  function step(dt){
    dt=Math.min(0.05,Math.max(0.002,dt||(1/60)));
    const hSub=1/240,nSub=Math.max(1,Math.round(dt/hSub)),h=dt/nSub;
    for(let k=0;k<nSub;k++){
      // türbülans (Gauss–Markov, Dryden benzeri)
      const sig=0.08*st.windSpeed+0.15,Lt=30,tau=Lt/Math.max(8,last.Va);
      for(let i=0;i<3;i++)turb[i]+=(-turb[i]/tau)*h+sig*Math.sqrt(2/tau)*Math.sqrt(h)*gauss();
      {const wr2=st.windAngleDeg*Math.PI/180,k=Math.min(1,h/1.0);
       wS[0]+=(-st.windSpeed*Math.cos(wr2)-wS[0])*k;wS[1]+=(-st.windSpeed*Math.sin(wr2)-wS[1])*k;}
      if(st.gustTimer>=0){st.gustTimer+=h;if(st.gustTimer>0.70)st.gustTimer=-1;}
      const wind=windAt();
      // mevcut hava verisi (kontrol için)
      const dtmp=new Array(12);
      const u0={de:ctl.de,da:ctl.da,dr:ctl.dr,T:ctl.Tn};
      const d0=deriv(X,u0,wind,dtmp);
      control(h,d0);
      const u={de:ctl.de,da:ctl.da,dr:ctl.dr,T:ctl.Tn};
      last=rk4(X,h,u,wind);
      st.t+=h;
    }
    const wind=windAt(),u={de:ctl.de,da:ctl.da,dr:ctl.dr,T:ctl.Tn},tmp=new Array(12);
    const d=deriv(X,u,wind,tmp);last=d;
    const vax=X[3]-wind[0],vay=X[4]-wind[1],vaz=X[5]-wind[2];
    const sGam=-(vaz)/Math.max(1,Math.hypot(vax,vay,vaz));
    st.Va=d.Va;st.gamma=Math.asin(Math.max(-1,Math.min(1,sGam)));
    st.theta=X[7];st.q=X[10];st.psi=X[8];st.r=X[11];st.phi=X[6];st.p=X[9];
    st.yPos=-X[2]-h0;st.hAgl=-X[2];
    st.alphaDeg=d.alpha*180/Math.PI;st.betaDeg=d.beta*180/Math.PI;
    st.gLoad=d.n;st.tipDeflMm=d.n*baseDeflPerG;
    st.cl=d.cl;st.cd=d.cd;st.thr=ctl.thrState;st.thrustN=ctl.Tn;st.currentA=ctl.I||0;st.usedMah=ctl.mah;
    st.de=ctl.de;st.da=ctl.da;st.dr=ctl.dr;
    st.gs=Math.hypot(X[3],X[4]);st.roc=-X[5];st.xTrack=X[0];st.yTrack=X[1];
    const stalledNow=d.s>0.5||d.alpha>alphaCrit;
    st.stall=stalledNow;
    if(stalledNow){
      st.stallEver=true;
      const items=[];
      if(st.alphaCmdDeg>=st.alphaCritDeg-1.5){
        items.push({code:'aoa',title:`Aşırı Hücum Açısı Komutu (${st.alphaCmdDeg.toFixed(1)}° ≥ ${st.alphaCritDeg.toFixed(1)}°)`,
          detail:`Kanat üst yüzeyinde akış ayrıldı; CL, CLmax=${clMax.toFixed(2)} tepe değerinden sonra düştü, sürükleme arttı.`,
          fix:`α komutunu trim değerine (${(alphaTrim*180/Math.PI).toFixed(1)}°) indirin.`,action:'alpha4',actionLabel:`α = ${(alphaTrim*180/Math.PI).toFixed(1)}° Yap`});
      }
      if(st.gustTimer>=0||(Math.abs(wind[2])>2.5)){
        items.push({code:'gust',title:`Dikey Rüzgâr Darbesi Hücum Açısını Artırdı (Δα ≈ ${(Math.atan2(Math.abs(wind[2]),Math.max(4,st.Va))*180/Math.PI).toFixed(1)}°)`,
          detail:`Anlık α, kritik α=${st.alphaCritDeg.toFixed(1)}° sınırını aştı.`,
          fix:`Seyir hızını (V) artırın, kanat yükünü düşürün (kütle↓/alan↑) veya daha yüksek CLmax'lı profil seçin.`});
      }
      if(sm<0){
        items.push({code:'sm',title:`Negatif Statik Marj (SM = %${(sm*100).toFixed(1)})`,
          detail:`CG, nötr noktanın gerisinde: Cmα>0 olduğundan uçak kendiliğinden burun-yukarı sapıyor (kararsız).`,
          fix:`Bataryayı/aviyonikleri öne alarak CG'yi ileri taşıyın (hedef SM: %5–16).`,action:'balance',actionLabel:"CG'yi Dengele"});
      }
      if(st.deSat){
        items.push({code:'elev',title:`Elevatör Yetkisi Doldu (δe = ${(st.de*180/Math.PI).toFixed(1)}° / ±${(dEmax*180/Math.PI).toFixed(0)}°)`,
          detail:`Yunuslama momentini dengelemek için gereken elevatör sınıra dayandı; trim δe = ${(deTrim*180/Math.PI).toFixed(1)}°.`,
          fix:`Elevatör kord oranını/açıklığını büyütün, kuyruk hacmini (Sh·lt) artırın veya CG'yi öne alın.`});
      }
      if(st.thrSat||st.Va<Vmin*0.98){
        items.push({code:'speed',title:`Hız Kaybı (V = ${st.Va.toFixed(1)} m/s, Vs = ${Vmin.toFixed(1)} m/s${st.thrSat?'; gaz %100':''})`,
          detail:`Pervane itkisi (${st.thrustN.toFixed(1)} N) sürüklemeyi karşılamıyor; dinamik basınç ağırlığı taşımıyor.`,
          fix:`Daha yüksek KV/pervane adımı veya batarya hücresi seçin, kütleyi azaltın, kanat alanını büyütün.`});
      }
      if(!items.length)items.push({code:'aoa_dyn',title:`Dinamik Hücum Açısı Aşımı (${st.alphaDeg.toFixed(1)}° > ${st.alphaCritDeg.toFixed(1)}°)`,
        detail:`Yunuslama salınımı kanadı kritik açının üzerine taşıdı (kısa-periyot ζ=${zSP.toFixed(2)}).`,
        fix:`Kuyruk hacmini (Sh·lt) büyütün veya SM'yi %8–12 aralığına getirin.`});
      st.stallItems=items;st.stallReason=items.map(x=>x.title).join(' · ');st.stallFix=items.map(x=>x.fix).join(' · ');
    }
    const osc=Math.abs(st.q)>0.25||Math.abs(st.r)>0.2||Math.abs(st.p)>0.4||Math.abs(st.gLoad-1)>0.35||st.gustTimer>=0;
    st.status=st.stall?'Stall':(osc?'Salınımda':'Dengeli');
    if(!isFinite(st.Va)||!isFinite(st.theta)){st.status='Sayısal Sapma';st.finished=true;st.running=false;}
    if(st.hAgl<=0){st.status='Yere Çarptı';st.finished=true;st.running=false;}
    if(st.t>=st.duration){st.finished=true;st.running=false;}
    return st;
  }
  reset();
  return{state:st,reset,triggerGust,step,report,trimFor};
}

/* ---------- Ortak kuyruk bumu yerleşimi (3 sekme de bunu kullanır) ----------
   Kanat istasyonu (xLe, kord) bum Y konumunda hesaplanır; bum kanat profilinin İÇİNDEN başlar,
   pervane diski ile en az 25 mm boşluk bırakır, kuyruk arka kenarı bum ucuna oturur. */
function wingStation(P,yAbs){
  const hb=Math.max(1,(+P.b||1650)/2),y=Math.abs(+yAbs||0),eta=Math.min(1,y/hb);
  const cr=+P.cr||260,ct=(P.wt==='rect')?cr:(+P.ct||cr*0.55),xw=+P.xw||0;
  const tanSw=Math.tan((+P.sw||0)*Math.PI/180);
  let xLe=xw+tanSw*y,chord=cr+(ct-cr)*eta;
  if(P.wt==='elip'){
    chord=cr*Math.sqrt(Math.max(0.04,1-eta*eta*0.92));
    xLe=xw+(cr-chord)*0.25+tanSw*y*0.4;
  }else if(P.wt==='cranked'){
    if(eta<0.45){chord=cr*(1-0.28*eta/0.45);xLe=xw+tanSw*1.45*y;}
    else{const k=(eta-0.45)/0.55;xLe=xw+tanSw*1.45*(0.45*hb)+tanSw*0.65*(eta-0.45)*hb;chord=cr*0.72+(ct-cr*0.72)*k;}
  }
  return{xLe,xTe:xLe+chord,chord,eta};
}
function boomLayout(Pin){
  const P=withDefaults(Pin),fus=P.fus||P.fu||'pusher';
  const twin=fus==='twin',single=(fus==='pusher'||fus==='pod');
  if(!twin&&!single)return{has:false,twin:false};
  const L=+P.L||1050,hb=(+P.b||1650)/2;
  const boomD=Math.max(8,+P.boomD||16),R=boomD/2;
  const propR=Math.max(100,(+P.propD||254)/2);
  const fwHalf=(+P.fw>0)?(+P.fw/2):68;
  const minY=twin?Math.max(propR+R+25,fwHalf+R+30):0;
  let y=0;
  if(twin){
    if(+P.boomY>0)y=+P.boomY;
    else y=Math.max(minY,Math.min((+P.b||1650)*0.15,hb*0.55));
  }
  const st=wingStation(P,y);
  const manX0=+P.boomX0>0,manX1=+P.boomX1>0;
  const ch=Math.max(40,+P.ch||130);
  const propX=L-38;
  const x0=manX0?+P.boomX0:(st.xLe+st.chord*0.35);
  let tailTE=manX1?+P.boomX1:(propX-25-22);
  let tailX0=tailTE-ch;
  if(tailX0<x0+20){tailX0=x0+20;tailTE=tailX0+ch;}
  const x1=tailTE;
  const warns=[];
  if(twin&&y<minY-0.5)warns.push('Bum aralığı pervane/gövde için dar: en az '+Math.round(minY)+' mm gerekli');
  if(x0<st.xLe||x0>st.xTe)warns.push('Bum başlangıcı kanat profili dışında');
  if(x1-x0<150)warns.push('Bum çok kısa ('+Math.round(x1-x0)+' mm)');
  return{has:true,twin,y,x0,x1,tailX0,tailTE,ch,boomD,propR,minY,station:st,warns,clash:twin&&y<propR+R+25-0.5};
}

window.IHA_CORE={wingStation,boomLayout,tables:{AF,AIR_MAT,MAT,FU,TT},defaults,withDefaults,calcForMaterials,calc:calcP,propulsion,propModel,servo,rf,RF_MSG,createFlightSim,
  balance,extras,ribDXF,downloadRibDXF,loadFoilDat,clearFoil,downloadText,state,update};
})();