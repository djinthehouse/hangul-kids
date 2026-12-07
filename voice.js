/* ============================================================
   또렷한 소리 (2026-12)
   · 낱자 이름과 기본 글자는 미리 만든 음성 파일(snd/)로 들려줍니다 — 기기 음성은 한 글자만 읽을 때
     발음이 뭉개져서(여/요 등) 아이가 헷갈립니다. 파일은 어느 기기에서나 같은 소리가 납니다.
   · 낱말·문장은 기기 음성으로 읽되, 부모님 화면에서 목소리를 고를 수 있습니다(받아 둔 고급 음성 포함).
   · 파일이 없거나 못 받아 오면 기기 음성으로 넘어갑니다.
   ============================================================ */
const SND_GROUPS=[
  ['기본 모음','아 야 어 여 오 요 우 유 으 이'],
  ['두 모음','애 에 예 와 워 외 위 의'],
  ['자음 이름','기역 니은 디귿 리을 미음 비읍 시옷 이응 지읒 치읓 키읔 티읕 피읖 히읗 쌍기역 쌍디귿 쌍비읍 쌍시옷 쌍지읒'],
  ['가 나 다','가 나 다 라 마 바 사 자 차 카 타 파 하'],
  ['고 노 · 구 누','고 노 도 로 모 보 소 구 누 두 루 무 부 수'],
  ['거 너 · 기 니','거 너 더 러 머 버 서 기 니 디 리 미 비 시']
].map(g=>[g[0], g[1].split(' ')]);
const SND_HAS=new Set(SND_GROUPS.flatMap(g=>g[1]));
const SND_VER='1';                                   /* 파일을 다시 만들면 올립니다(캐시 갱신) */
const sndFile=t=>'snd/'+Array.from(t).map(c=>c.codePointAt(0).toString(16)).join('_')+'.mp3?v='+SND_VER;
const SND_BAD={};                                    /* 파일이 없거나 깨진 소리 — 이번에는 기기 음성으로 */
const SND_SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
let SND_EL=null, SND_TOK=0;
/* 음성 파일이 아직 올라오지 않았으면(첫 파일이 없으면) 기다리지 않고 기기 음성만 씁니다 */
let SND_OFF=false;
try{ fetch(sndFile('여'),{method:'HEAD'}).then(r=>{ if(!r.ok) SND_OFF=true; }).catch(()=>{}); }catch(_){}
function sndEl(){ if(!SND_EL){ SND_EL=new Audio(); SND_EL.preload='auto'; } return SND_EL; }
/* 아이패드·아이폰은 화면을 한 번 건드린 뒤에야 소리를 내줍니다 → 첫 터치 때 소리 장치를 깨워 둡니다 */
function sndUnlock(){
  try{
    const el=sndEl(); if(el.src && el.src!==SND_SILENT) return;
    el.src=SND_SILENT; const p=el.play();
    if(p&&p.then) p.then(()=>{ if(el.src===SND_SILENT) el.pause(); }).catch(()=>{});
  }catch(_){}
}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev, sndUnlock, {capture:true, once:true}));
function stopClip(){ SND_TOK++; try{ if(SND_EL) SND_EL.pause(); }catch(_){} }
/* 파일로 들려주기. 안 되면 fb()(기기 음성) */
function playClip(t, slow, fb, force){
  if(!force && SND_BAD[t]) return false;
  try{
    try{ speechSynthesis.cancel(); }catch(_){}
    const el=sndEl(), tok=++SND_TOK; let settled=false;
    const fail=mark=>{ if(settled||tok!==SND_TOK) return; settled=true; if(mark) SND_BAD[t]=1; try{ el.pause(); }catch(_){} if(fb) fb(); };
    el.onerror=()=>fail(true);
    el.onplaying=()=>{ if(tok===SND_TOK) settled=true; };
    el.src=sndFile(t);
    const rate=slow? .72 : 1; try{ el.defaultPlaybackRate=rate; el.playbackRate=rate; el.preservesPitch=true; el.webkitPreservesPitch=true; }catch(_){}
    const p=el.play();
    if(p&&p.catch) p.catch(e=>{ if(e && e.name==='AbortError') return; fail(e && e.name==='NotSupportedError'); });
    setTimeout(()=>fail(false), 3000);                /* 3초 안에 소리가 안 나면(느린 연결) 기기 음성으로 */
    return true;
  }catch(_){ return false; }
}
const sndText=t=>String(t==null?'':t).trim().replace(/[.!?。]+$/,'');
const _speakTTS=speak, _speakKoTTS=speakKo;
speak=function(text, slow){
  const t=sndText(text);
  if(!S.clipOff && !SND_OFF && SND_HAS.has(t) && playClip(t, slow, ()=>_speakTTS(text, slow))) return;
  stopClip(); return _speakTTS(text, slow);
};
speakKo=function(text){
  const t=sndText(text);
  if(!S.clipOff && !SND_OFF && SND_HAS.has(t) && playClip(t, false, ()=>_speakKoTTS(text))) return;
  stopClip(); return _speakKoTTS(text);
};

/* ---------- 읽어 주는 목소리 고르기 ---------- */
const kVoiceKey=v=>v?(v.voiceURI||v.name||''):'';
const kFancy=v=>!!v && (/premium|enhanced|프리미엄|고급|향상/i.test(v.name||'') || /premium|enhanced/i.test(v.voiceURI||''));
function kKoVoices(){
  let vs=[]; try{ vs=(speechSynthesis.getVoices()||[]).filter(v=>v.lang && /^ko/i.test(v.lang)); }catch(_){}
  const seen=new Set(); return vs.filter(v=>{ const k=kVoiceKey(v); if(!k||seen.has(k)) return false; seen.add(k); return true; });
}
const _loadVoicesAuto=loadVoices;
loadVoices=function(){
  _loadVoicesAuto();                                   /* 자동으로 고른 목소리 */
  if(S.koVoice){ const v=kKoVoices().find(x=>kVoiceKey(x)===S.koVoice); if(v){ EN_VOICE=v; KO_VOICE=v; return; } }
  KO_VOICE=null;
};
if(TTS){ loadVoices(); try{ speechSynthesis.addEventListener('voiceschanged', loadVoices); }catch(_){} }
/* 들어 보기 — 소리가 3초 안에 시작되지 않는 목소리(받는 중이거나 이 브라우저가 못 쓰는 음성)는 자동으로 되돌립니다 */
function kVoiceTest(done){
  stopClip();
  try{
    speechSynthesis.cancel();
    setTimeout(()=>{
      const u=new SpeechSynthesisUtterance('안녕하세요. 여우가 요리를 해요.'); u.lang='ko-KR'; u.rate=.88;
      if(EN_VOICE) u.voice=EN_VOICE;
      let started=false, fin=false; const end=ok=>{ if(fin) return; fin=true; if(done) done(ok); };
      u.onstart=()=>{ started=true; }; u.onend=()=>end(true); u.onerror=()=>end(started);
      speechSynthesis.speak(u);
      setTimeout(()=>{ if(!started){ let sp=false; try{ sp=speechSynthesis.speaking; }catch(_){} if(!sp){ try{ speechSynthesis.cancel(); }catch(_){} end(false); } } }, 3000);
    }, 200);
  }catch(_){ if(done) done(false); }
}

/* ---------- 부모님 화면: 소리 설정 + 소리 검수 ---------- */
(function(){ const st=document.createElement('style'); st.textContent=
  '.k-vsel{width:100%;margin-top:6px;padding:11px 12px;border-radius:12px;border:2px solid rgba(0,0,0,.12);background:#fff;color:#222;font:inherit;font-size:15px}'
 +'.k-vlab{display:block;margin-top:12px;font-size:14px;font-weight:700}'
 +'.k-chk{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px;margin-top:8px}'
 +'.k-chk button{padding:10px 4px;border-radius:12px;border:2px solid rgba(0,0,0,.12);background:#fff;color:#222;font:inherit;font-size:17px;font-weight:800;line-height:1.2}'
 +'.k-chk button small{display:block;font-size:11px;font-weight:600;opacity:.6}'
 +'.k-chk button.on{border-color:#ff9f1c;background:#fff4e0}.k-chk button.bad{border-color:#e5484d;color:#e5484d}'; document.head.appendChild(st); })();
const K_JAMO_OF={}; Object.keys(JAMO_NAME).forEach(j=>{ K_JAMO_OF[JAMO_NAME[j]]=j; });
const _kRenderParent=renderParent;
renderParent=function(){
  _kRenderParent.apply(this, arguments);
  try{
    const par=app.querySelector('.k-par'); if(!par) return;
    const vs=kKoVoices(), cur=S.koVoice||'';
    const sec=document.createElement('section'); sec.className='k-pc'; sec.id='kSnd';
    sec.innerHTML=`<h3>소리</h3>
      <div class="du-setrow"><span>낱자·글자는 또렷한 녹음 소리로</span><button type="button" class="du-sw${S.clipOff?'':' on'}" id="kClip">${S.clipOff?'꺼짐':'켜짐'}</button></div>
      ${TTS?`<label class="k-vlab" for="kVoice">낱말·문장을 읽어 주는 목소리</label>
      <select class="k-vsel" id="kVoice"><option value="">자동</option>${vs.map(v=>`<option value="${esc(kVoiceKey(v))}"${cur===kVoiceKey(v)?' selected':''}>${esc(v.name)}${kFancy(v)?' ★':''}</option>`).join('')}</select>
      <button class="cta shu" type="button" id="kVtest" style="margin-top:10px">🔊 들어 보기</button>
      <p class="k-pnote">아이패드·아이폰은 설정 › 손쉬운 사용 › 읽기 및 말하기 › 음성 › 한국어에서 "고급" 음성을 받아 두면 여기 목록에 ★로 나와요. 골랐는데 소리가 안 나면 자동으로 되돌려요.</p>`:''}
      <button class="cta shu" type="button" id="kChk" style="margin-top:6px">🎧 소리 검수 (녹음 소리 전부 들어 보기)</button>`;
    par.appendChild(sec);
    sec.querySelector('#kClip').onclick=()=>{ S.clipOff=!S.clipOff; save(); renderParent(); const s=$('#kSnd'); if(s) s.scrollIntoView(); };
    const sel=sec.querySelector('#kVoice'), test=()=>kVoiceTest(ok=>{
      if(ok || !S.koVoice) return;
      S.koVoice=''; save(); loadVoices(); toast('이 목소리는 소리가 안 나서 자동으로 되돌렸어요'); if($('#kVoice')) $('#kVoice').value='';
    });
    if(sel) sel.onchange=()=>{ S.koVoice=sel.value; save(); loadVoices(); test(); };
    const vt=sec.querySelector('#kVtest'); if(vt) vt.onclick=test;
    sec.querySelector('#kChk').onclick=()=>{ sfx('tap'); renderSndCheck(); };
  }catch(_){}
};
/* 소리 검수: 녹음 소리를 하나씩 눌러 들어 보고, 같은 글자를 기기 음성으로도 비교해 봅니다 */
let K_CHK_MODE='clip';
function renderSndCheck(){
  stopClip();
  app.innerHTML=`
  <div class="topbar"><button class="iconbtn" id="kcBack" aria-label="돌아가기">${ICON.x}</button><div class="spacer"></div><b>소리 검수</b><div class="spacer"></div><span style="width:40px"></span></div>
  <div class="k-par">
    <section class="k-pc"><h3>무엇으로 들을까요?</h3>
      <div class="k-seg"><button type="button" class="${K_CHK_MODE==='clip'?'on':''}" data-m="clip">녹음 소리</button><button type="button" class="${K_CHK_MODE==='tts'?'on':''}" data-m="tts">기기 음성</button></div>
      <p class="k-pnote">글자를 누르면 소리가 나요. 발음이 이상한 글자가 있으면 알려 주세요 — 그 글자만 다시 만들 수 있어요. 빨간 글자는 녹음 파일이 아직 없는 것이에요.</p>
    </section>
    ${SND_GROUPS.map(g=>`<section class="k-pc"><h3>${esc(g[0])}</h3><div class="k-chk">${g[1].map(t=>`<button type="button" data-t="${esc(t)}">${esc(K_JAMO_OF[t]||t)}${K_JAMO_OF[t]?`<small>${esc(t)}</small>`:''}</button>`).join('')}</div></section>`).join('')}
  </div>`;
  window.scrollTo(0,0);
  $('#kcBack').onclick=()=>{ sfx('tap'); stopClip(); renderParent(); };
  app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ K_CHK_MODE=b.dataset.m; renderSndCheck(); });
  app.querySelectorAll('.k-chk button').forEach(b=>b.onclick=()=>{
    const t=b.dataset.t; app.querySelectorAll('.k-chk button.on').forEach(x=>x.classList.remove('on')); b.classList.add('on');
    if(K_CHK_MODE==='tts'){ stopClip(); _speakTTS(t); return; }
    b.classList.remove('bad'); delete SND_BAD[t];
    playClip(t, false, ()=>{ if(SND_BAD[t]) b.classList.add('bad'); }, true);
  });
}
