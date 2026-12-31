;(()=>{
const production=location.hostname==='collage-5no.pages.dev'||location.hostname.endsWith('.collage-5no.pages.dev');
const path=location.pathname.replace(/\.html$/i,'').replace(/\/+$/,'')||'/';
if(!/^\/(?:index|members|visual|novel|(?:chapters|members|visual)\/[a-z0-9/_-]+)?$/.test(path))return;
function excluded(){try{return localStorage.getItem('collage_analytics_exclude')==='1'}catch(_){return false}}
function source(){
 try{if(!document.referrer)return 'direct';const ref=new URL(document.referrer);if(ref.origin===location.origin)return 'internal';return ref.hostname.toLowerCase()}catch(_){return 'other'}
}
// A per-tab referral hint, with no visitor ID and no full URLs.
function rememberEntry(){
 if(!production||excluded()||!crypto.randomUUID)return;
 const key='ca_entry_r2',now=Date.now(),ref=source(),page_key=crypto.randomUUID();
 let previous=null,entry={host:ref,path,at:now,last:now,trail:crypto.randomUUID()};
 try{
   if(ref==='internal'){
     previous=new URL(document.referrer).pathname.replace(/\.html$/i,'').replace(/\/+$/,'')||'/';
     const old=JSON.parse(sessionStorage.getItem(key));
     if(old?.trail&&old.at<=now&&old.last<=now&&now-old.last<7200000&&now-old.at<86400000)entry={...old,last:now};
   }
   sessionStorage.setItem(key,JSON.stringify(entry));
 }catch(_){}
 function touch(){
   const t=Date.now();
   if(t-entry.last>=7200000||t-entry.at>=86400000){
     entry={host:null,path:null,at:t,last:t,trail:crypto.randomUUID()};
   }else if(t-entry.last<60000)return;
   else entry.last=t;
   try{sessionStorage.setItem(key,JSON.stringify(entry))}catch(_){}
 }
 window.caFeedbackSource=()=>{if(excluded())return null;touch();return {from:ref,previous,entry:entry.host,landing:entry.path,trail:entry.trail,page_key,...window.caPageMetrics?.()}};
 for(const e of ['pointerdown','keydown','scroll'])addEventListener(e,touch,{passive:true});
}
rememberEntry();
})();
(()=>{'use strict';function init(){
for(const f of document.querySelectorAll('.identity-figure')){
 const v=f.querySelector('video'),p=f.querySelector('[data-play]'),r=f.querySelector('[data-reset]'),m=f.querySelector('.identity-status');if(!v||!p||!r)continue;
 function sync(){p.textContent=v.ended?'重播 / Replay':v.paused?(v.currentTime>0?'继续 / Resume':'播放 / Play'):'暂停 / Pause';r.disabled=!v.hasAttribute('src')}
 function play(){m.textContent='';if(!v.hasAttribute('src'))v.src=v.dataset.src;if(v.ended)v.currentTime=0;v.play().catch(()=>{m.textContent='暂时无法播放，请重试。 / Please try again.';sync()});sync()}
 function reset(){v.pause();v.removeAttribute('src');v.load();m.textContent='';sync()}
 p.onclick=()=>v.paused?play():v.pause();r.onclick=reset;['play','pause','ended','emptied'].forEach(e=>v.addEventListener(e,sync));document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause()});if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)v.pause()}).observe(f);window.addEventListener('pagehide',()=>v.pause());sync();
}
// All published chapter readers share the same surface preference. Held pages have no article.
let controls=document.querySelector('.mono-reader-mode');
const article=document.querySelector('main.chapter-page > article.chapter-body');
if(article&&!controls){
 controls=document.createElement('div');controls.className='mono-reader-mode';controls.setAttribute('aria-label','阅读背景');
 const label=document.createElement('span');label.textContent='阅读背景';controls.append(label);
 for(const [mode,caption] of [['dark','夜间'],['paper','纸面']]){const b=document.createElement('button');b.type='button';b.dataset.mode=mode;b.textContent=caption;b.setAttribute('aria-pressed','false');controls.append(b);}
 article.before(controls);
}
if(controls&&article){const buttons=[...controls.querySelectorAll('button')];function set(mode,save){document.body.classList.toggle('mono-paper',mode==='paper');buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));if(save)try{localStorage.setItem('collage-reading-surface',mode)}catch{}}let mode='dark';try{if(localStorage.getItem('collage-reading-surface')==='paper')mode='paper'}catch{};set(mode,false);buttons.forEach(b=>b.onclick=()=>set(b.dataset.mode,true));}
}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();})();

/* L04 · real route identity, scoped to the site's own header links. */
(()=>{'use strict';
  function canonical(path){return path.replace(/\/+$/,'').replace(/\.html$/i,'').replace(/\/index$/i,'')||'/';}
  function init(){
    const header=document.querySelector('body > .site-header,body > .ca-cv-site-head');
    if(!header)return;
    const nav=header.querySelector('.site-nav,.ca-cv-site-navigation');if(!nav)return;
    const current=canonical(window.location.pathname);
    const section=current.startsWith('/chapters/')||current==='/translations'?'/novel':
      current.startsWith('/members/')?'/members':current.startsWith('/visual/')?'/visual':current;
    for(const a of nav.querySelectorAll(':scope > a[href]')){
      let target;try{target=new URL(a.getAttribute('href'),document.baseURI);}catch(_){continue;}
      if(target.origin!==window.location.origin)continue;
      const path=canonical(target.pathname);
      if(path===current)a.setAttribute('aria-current','page');
      else if(path===section)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();


/* Editorial Feedback R1. Explicit works only, shared local layout; no polling. */
(()=>{
  'use strict';
  const q=(s,r=document)=>r.querySelector(s), qa=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const root=document.documentElement;
  const path=location.pathname.replace(/\/+$/,'').replace(/\.html$/i,'');
  const cap=100, known=new Set(["member:luke","member:lanyu","member:kaede","visual:group-profile","visual:wow-solo-cover-luke","visual:wow-e14-ending-fairy-cam-luke","visual:homepage-greeting-luke","visual:wow-solo-cover-lanyu","visual:wow-e14-ending-fairy-cam-lanyu","visual:homepage-greeting-lanyu","visual:wow-solo-cover-kaede","visual:wow-e14-ending-fairy-cam-kaede","visual:homepage-greeting-kaede","visual:brand-symbol","visual:brand-wordmark","visual:brand-member-symbols","visual:brand-lockups","visual:identity-film","visual:opening-film","visual:tears-film","visual:tears-reaction","visual:gesture-ninecut","visual:gesture-gyeopchyeo"]);
  const states=new Map(), pendingTimers=new WeakMap();
  const allowed=()=>!root.hasAttribute('data-ca-guard')||root.classList.contains('ca-open');
  function make(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
  function line(parent){const el=make('span','fe-line');el.setAttribute('role','img');parent.append(el);draw(el,null);return el}
  function draw(el,n,fresh=false){
    const total=Number.isSafeInteger(n)&&n>=0?n:null;
    if(el.children.length!==cap){
      el.replaceChildren();
      for(let i=0;i<cap;i++){const mark=make('i','');mark.setAttribute('aria-hidden','true');el.append(mark)}
    }
    for(let slot=0;slot<cap;slot++){
      const mark=el.children[slot],active=total!==null&&total>0&&slot<Math.min(total,cap);
      mark.classList.toggle('fe-mark',active);
      if(active){
        const age=(total-1-slot+cap)%cap;
        mark.style.height=(4+(slot%5===4?5:1))+'px';
        mark.style.opacity=String(.22+.78*(1-age/(cap-1)));
        if(fresh&&age===0){mark.classList.remove('fe-new');void mark.offsetWidth;mark.classList.add('fe-new');mark.addEventListener('animationend',()=>mark.classList.remove('fe-new'),{once:true})}
      }else{mark.style.height='0px';mark.style.opacity='';mark.classList.remove('fe-new')}
    }
    el.setAttribute('aria-label',total===null?'反馈暂未取得':total===0?'暂无反馈':'已收到'+total.toLocaleString('zh-CN')+'次反馈');
  }
  function stateFor(type,id){const key=type+':'+id;if(!states.has(key))states.set(key,{key,type,id,count:null,version:0,busy:false,entries:[],last:-Infinity});return states.get(key)}
  function render(s,fresh=false){for(const e of s.entries){draw(e.line,s.count,fresh);e.count.textContent=s.count>0?new Intl.NumberFormat('zh-CN').format(s.count):'';e.count.hidden=!(s.count>0);e.button.disabled=s.busy||!allowed();e.button.setAttribute('aria-busy',String(s.busy));e.button.setAttribute('aria-label',s.count>0?('喜欢，'+s.count.toLocaleString('zh-CN')+'次'):'喜欢')}}
  function report(s,msg,error=false){for(const e of s.entries){e.status.textContent=msg;e.status.dataset.error=String(error)}}
  async function request(method,params,body){
    const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),method==='POST'?15000:10000);
    try{const r=await fetch('/api/reactions'+(params?'?'+params:''),{method,cache:'no-store',signal:ctrl.signal,headers:body?{'Content-Type':'application/json'}:{'Accept':'application/json'},...(body?{body:JSON.stringify({...body,ca_source:window.caFeedbackSource?.()})}:{})});
      const data=await r.json();if(!r.ok||data?.ok!==true)throw Error('Feedback not confirmed');return data;
    }finally{clearTimeout(timer)}
  }
  function countOf(data,key){if(data.mode!=='feedback-summary'||!Object.hasOwn(data.counts||{},key))throw Error('Missing summary');const n=data.counts[key];if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid summary');return n}
  async function readStates(list,after=null){
    if(!allowed()||!list.length)return;
    const snapshot=list.map(s=>[s,s.version]),p=new URLSearchParams({view:'feedback-summary'});
    list.forEach(s=>p.append('target',s.key));
    try{const data=await request('GET',p);
      const values=snapshot.map(([s,v])=>[s,v,countOf(data,s.key)]);
      if(!allowed())return;
      values.forEach(([s,v,n])=>{if(s.version===v){const fresh=s===after&&n!==s.count;s.count=n;render(s,fresh);report(s,s===after?'已点赞':'')}})
    }catch(_){for(const [s,v] of snapshot){if(s.version!==v||!allowed())continue;render(s);if(after===s)report(s,'已点赞，反馈显示暂不可用。',true)}}
  }
  async function send(s,entry){
    if(!allowed()||s.busy||Date.now()-s.last<550)return;
    s.last=Date.now();s.busy=true;s.version++;render(s);report(s,'正在提交…');
    try{
      const data=await request('POST',null,{target_type:s.type,target_id:s.id,reaction_type:'heart'});
      if(data.mode!=='target'||data.target_type!==s.type||data.target_id!==s.id||data.reaction_type!=='heart')throw Error('Mismatched receipt');
      if(!allowed())return;
      entry.button.dataset.confirmed='true';
      clearTimeout(pendingTimers.get(entry.button));
      pendingTimers.set(entry.button,setTimeout(()=>{delete entry.button.dataset.confirmed;pendingTimers.delete(entry.button)},820));
      render(s);report(s,'已点赞');
      await readStates([s],s);
    }catch(_){if(allowed())report(s,'未能确认点赞是否收到，请稍后查看。',true)}
    finally{s.busy=false;render(s)}
  }
  function register(anchor,type,id,button=null,placement='append',label='点赞'){
    const key=type+':'+id;
    if(!anchor||!known.has(key)||anchor.dataset.feBound)return false;
    const b=button||make('button','member-heart-button');
    if(b.dataset.feBound)return false;
    const old=b.parentElement;
    // Insert first, then remove an obsolete wrapper only if it is truly empty.
    const row=placement==='caption'?anchor:make('div','fe-feedback-row');
    const foot=make('div','fe-work-foot');
    const slot=make('span','fe-heart-slot');
    const count=make('span','fe-count');count.hidden=true;
    slot.append(b,count);
    if(placement==='caption'){row.classList.add('fe-caption-row');row.append(slot);anchor.after(foot)}
    else{row.append(slot);foot.append(row);const back=anchor.matches('.member-detail-info')&&q('.member-back-link',anchor);if(back)back.before(foot);else anchor.append(foot)}
    if(old&&old!==anchor&&old!==row&&old.matches('.dossier-reaction-wrap,.member-heart-wrap')&&!old.children.length)old.remove();
    else if(old&&old!==anchor&&old.matches('.dossier-reaction-wrap,.member-heart-wrap'))old.classList.add('fe-feedback-legacy-wrap');
    b.classList.add('fe-heart');b.type='button';b.dataset.reactionTargetType=type;b.dataset.reactionTargetId=id;
    b.dataset.feBound='true';anchor.dataset.feBound='true';
    b.removeAttribute('aria-pressed');b.setAttribute('aria-label',b.getAttribute('aria-label')||label);
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.2 12.5C-1.1 7.1 6.4 1.7 12 7c5.6-5.3 13.1.1 7.8 5.5Z"/></svg>';
    const rule=line(foot),status=make('span','fe-status');status.setAttribute('role','status');foot.append(status);
    const s=stateFor(type,id),entry={button:b,count,line:rule,status};s.entries.push(entry);
    b.addEventListener('click',event=>{if(key!=='visual:opening-film'||event.isTrusted)send(s,entry)});render(s);return true
  }
  function installVisual(){
    const cv=/^\/members\/(lanyu|kaede|luke)$/.exec(path);
    if(cv){
      register(q('main.cv-stage'),'member',cv[1]);
    }else if(!path.startsWith('/visual/'))return;
    // Existing permanent target IDs are never replaced or renamed.
    for(const b of qa('button[data-reaction-target-type][data-reaction-target-id]',q('main')||document)){
      const type=b.dataset.reactionTargetType,id=b.dataset.reactionTargetId,wrap=b.parentElement;
      let anchor=null,placement='append';
      const figure=b.closest('figure.dossier-main-image')||(wrap?.previousElementSibling?.matches('figure.dossier-main-image')?wrap.previousElementSibling:null);
      if(figure){anchor=q('figcaption',figure);placement='caption'}
      else if(b.closest('.ending-video-card'))anchor=b.closest('.ending-video-card');
      else if(b.closest('.member-detail-info'))anchor=b.closest('.member-detail-info');
      if(anchor)register(anchor,type,id,b,placement)
    }
    if(path==='/visual/brand-identity'){
      register(q('#symbol figcaption'),'visual','brand-symbol',null,'caption','喜欢图形标志');
      register(q('#wordmark figcaption'),'visual','brand-wordmark',null,'caption','喜欢字标');
      register(q('#symbols'),'visual','brand-member-symbols',null,'append','喜欢成员图形系列');
      register(q('#lockups'),'visual','brand-lockups',null,'append','喜欢组合标志系列');
    }else if(path==='/visual/identity-film'){
      register(q('.ca-film-feedback')||q('.ca-film-inner'),'visual','identity-film',null,'append','喜欢 Identity Film');
    }else if(path==='/visual/opening-film'){
      register(q('.ca-film-feedback')||q('.ca-film-inner'),'visual','opening-film',null,'append','喜欢 Opening Film');
    }else if(path==='/visual/tears/film'||path==='/visual/tears/reaction'){
      register(q('.watch-body'),'visual',path.endsWith('/film')?'tears-film':'tears-reaction',null,'append','喜欢本部影片');
    }else if(path==='/visual/setting-extension/official-gesture-guide'){
      for(const id of ['ninecut','gyeopchyeo'])register(q('[data-gesture="'+id+'"] .card-foot'),'visual','gesture-'+id,null,'append','喜欢此手势');
    }else if(path==='/visual/setting-extension/homepage-greeting'){
      for(const article of qa('.dossier-media-card')){
        const src=q('video source',article)?.getAttribute('data-ai-src')||'';
        const m=/homepage-greeting-(luke|lanyu|kaede)\.mp4$/.exec(src);
        if(m)register(article,'visual','homepage-greeting-'+m[1],null,'append','喜欢官方问候')
      }
    }else if(/^\/visual\/ai-members\/(luke|lanyu|kaede)$/.test(path)){
      const id=path.split('/').pop();
      register(q('.member-greeting-card'),'visual','homepage-greeting-'+id,null,'append','喜欢官方问候');
    }
    // Claim only when every existing button on this page was mounted.
    const old=qa('button[data-reaction-target-type][data-reaction-target-id]');
    if(old.length&&old.every(b=>b.dataset.feBound==='true'))window.collageFeedbackEditorialReady=true;
    if(!states.size)return;
    let started=false, observer=null;
    function start(){if(started||!allowed())return;started=true;observer?.disconnect();readStates([...states.values()])}
    function prepare(){
      states.forEach(s=>render(s));
      if(started||!allowed())return;
      if('IntersectionObserver' in window){
        if(observer)return;
        observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();observer=null;start()}},{rootMargin:'100px'});
        states.forEach(s=>s.entries.forEach(e=>observer.observe(e.button)));
      }else start()
    }
    if(root.hasAttribute('data-ca-guard'))new MutationObserver(()=>{if(!allowed()){observer?.disconnect();observer=null}prepare()}).observe(root,{attributes:true,attributeFilter:['class']});
    prepare()
  }
  function installNotes(){
    for(const section of qa('main.chapter-page > .reader-notes,main.guestbook-page > .reader-notes')){
      const inner=q('.reader-notes-inner',section),form=q('.reader-note-form',section);
      const board=section.matches('.guestbook-notes[data-board-shell]');
      if(!inner||!form||(!board&&section.classList.contains('fe-notes')))continue;
      const heading=q(board?':scope > .fe-notes-head > h2':':scope > h2',inner),lead=q(':scope > .reader-notes-lead',inner);
      const message=q('[name="message"]',form),visibility=q('[name="message_type"]',form);
      const names=q('.reader-form-row',form),contact=q('[name="contact"]',form),notify=q('.reader-note-checkbox',form);
      const submit=q('.reader-note-submit',form),nick=q('[name="nickname"]',form),nameType=q('[name="name_type"]',form);
      const ml=message&&message.closest('label'),vl=visibility&&visibility.closest('label'),cl=contact&&contact.closest('label');
      if(!heading||!message||!visibility||!names||!contact||!notify||!submit||!nick||!ml||!vl||!cl)continue;
      const head=board?heading.parentElement:make('div','fe-notes-head');
      const toggle=board?q('button.fe-write',head):make('button','fe-write','写留言 ＋');
      if(!toggle)continue;
      toggle.type='button';
      const id='fe-composer-'+(section.dataset.chapter||'site');
      if(q('#'+id))continue;
      form.id=id;toggle.setAttribute('aria-controls',id);toggle.setAttribute('aria-expanded','false');
      if(!board){heading.before(head);head.append(heading,toggle);heading.textContent='留言'}
      q(':scope > .eyebrow',inner)?.setAttribute('hidden','');
      if(lead)lead.textContent=section.dataset.chapter==='site'
        ?'可以匿名留言。公开留言审核通过后会显示在留言板；私密留言只发给作者。'
        :'可以匿名留言。公开留言审核通过后会显示在本章下方；私密留言只发给作者。';
      message.rows=4;
      if(!Array.from(visibility.options).some(option=>option.value==='')){
        const blank=make('option');blank.value='';blank.textContent='';visibility.insertBefore(blank,visibility.firstChild);
      }
      visibility.value='';vl.hidden=true;vl.setAttribute('aria-hidden','true');
      const audience=make('fieldset','fe-audience');audience.append(make('legend','', '留言方式'));
      const radios=[];
      for(const item of [['public','公开留言','审核通过后，其他读者可以看到。'],['private','仅发送给作者','不会公开显示。']]){
        const row=make('label','fe-audience-option'),radio=make('input'),copy=make('span','fe-audience-copy');
        radio.type='radio';radio.name='fe_message_scope';radio.value=item[0];radio.id=id+'-'+item[0];
        copy.append(make('strong','',item[1]),make('span','',item[2]));
        row.append(radio,copy);audience.append(row);radios.push(radio);
        radio.addEventListener('change',()=>{if(radio.checked){visibility.value=radio.value;sync()}});
      }
      const details=make('details','fe-note-options');details.append(make('summary','', '署名与回复通知（可选）'));
      form.insertBefore(ml,names);form.insertBefore(audience,names);form.insertBefore(details,names);
      details.append(names,cl,notify);form.append(vl);
      const hint=q('.reader-note-hint',form);
      if(hint){hint.textContent='';hint.setAttribute('aria-live','polite');hint.setAttribute('role','status')}
      function syncName(){const nicknameLabel=nick.closest('label');if(nicknameLabel&&nameType)nicknameLabel.hidden=nameType.value!=='nickname'}
      function sync(){
        const choice=visibility.value,valid=choice==='public'||choice==='private';
        const length=message.value.trim().length,busy=submit.dataset.busy==='true'||submit.classList.contains('is-loading');
        radios.forEach(radio=>{radio.checked=valid&&radio.value===choice;radio.closest('label').classList.toggle('is-chosen',radio.checked)});
        const disabled=busy||!valid||length<2||length>3000;
        if(submit.disabled!==disabled)submit.disabled=disabled;
        submit.textContent=busy?'正在提交…':choice==='public'?'提交公开留言':choice==='private'?'发送给作者':'发送留言';
        syncName();
      }
      nameType?.addEventListener('change',syncName);message.addEventListener('input',sync);
      form.addEventListener('reset',()=>queueMicrotask(()=>{visibility.value='';sync();form.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.textContent='写留言 ＋';if(hint)head.after(hint)}));
      new MutationObserver(sync).observe(submit,{attributes:true,attributeFilter:['disabled','class','data-busy']});
      toggle.addEventListener('click',()=>{
        if(submit.dataset.busy==='true')return;
        form.hidden=!form.hidden;toggle.setAttribute('aria-expanded',String(!form.hidden));
        toggle.textContent=form.hidden?'写留言 ＋':'收起 −';
        if(!form.hidden){if(hint)form.insertBefore(hint,vl);message.focus({preventScroll:true})}
      });
      submit.addEventListener('click',()=>{if((nameType?.value==='nickname'&&!nick.value.trim())||nick.value.trim().length>60||contact.value.trim().length>160||(q('[name="reply_notify"]',form)?.checked&&!contact.value.trim()))details.open=true},true);
      form.hidden=true;section.classList.add('fe-notes');sync();
      if(board){toggle.disabled=false;section.removeAttribute('data-board-shell')}
    }
  }
  function installChapter(){
    for(const section of qa('main.chapter-page > .chapter-reactions')){
      if(section.classList.contains('fe-chapter'))continue;
      const id=section.dataset.chapter;
      if(!/^s[1-9][0-9]*e[0-9]{2,3}$/.test(id||''))continue;
      section.classList.add('fe-chapter');
      const title=q('.chapter-reactions-title',section);if(title)title.textContent='反应';
      const mark=line(section),detail=make('details','fe-reaction-details'),summary=make('summary','', '反应统计'),breakdown=make('div','fe-breakdown');
      detail.hidden=true;detail.append(summary,breakdown);section.append(detail);
      const labels={like:'喜欢',hurt:'心痛',smile:'笑了',struck:'被击中',continue:'想继续看'};
      let version=0,started=false;
      function showChapterCounts(counts,fresh=false){
        if(!counts||Object.keys(labels).some(k=>!Number.isSafeInteger(counts[k]??0)||(counts[k]??0)<0))return;
        const total=Object.keys(labels).reduce((a,k)=>a+(counts[k]||0),0);
        draw(mark,total,fresh);
        summary.textContent=total.toLocaleString('zh-CN')+' 次反应';
        breakdown.replaceChildren();
        for(const [key,label] of Object.entries(labels)){const row=make('div','');row.append(make('span','',label),make('span','',String(counts[key]||0)));breakdown.append(row)}
        detail.hidden=total===0;
      }
      function refresh(){
        if(started)return;started=true;const v=version,p=new URLSearchParams({view:'feedback-summary',chapter_id:id});
        request('GET',p).then(data=>{if(v===version){countOf(data,'chapter:'+id);showChapterCounts(data.chapter_breakdown)}}).catch(()=>{})
      }
      section.addEventListener('collage:feedback-confirmed',e=>{
        const counts=e.detail?.counts,vals=Object.values(counts||{});
        if(!vals.length||vals.some(n=>!Number.isSafeInteger(n)||n<0))return;
        version++;showChapterCounts(counts,true)
      });
      if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();refresh()}},{rootMargin:'100px'});io.observe(section)}else refresh();
    }
  }
  // The shared deferred script runs after markup. Existing visual controller
  // waits for the claim; original notes/public-notes listeners run first.
  try{installVisual()}catch(e){console.error('Feedback visual enhancement:',e)}
  function afterbody(){try{installChapter();installNotes()}catch(e){console.error('Feedback afterbody enhancement:',e)}}
  if(document.readyState==='complete')afterbody();else document.addEventListener('DOMContentLoaded',afterbody,{once:true});
})();

;
(()=>{'use strict';
function init(){
 const article=document.querySelector('main.chapter-page > article.chapter-body');
 if(!article||document.querySelector('.reader-dock'))return;
 // Preserve the original event listeners, localStorage keys and bookmark IDs.
 const progress=document.querySelector('.reader-progress-tools');
 const background=document.querySelector('.mono-reader-mode');
 const dock=document.createElement('section');dock.className='reader-dock';dock.setAttribute('aria-label','阅读工具');
 const panel=document.createElement('div');panel.className='reader-dock__panel';panel.id='reader-dock-panel';panel.hidden=true;
 const bar=document.createElement('div');bar.className='reader-dock__bar';
 const toggle=document.createElement('button');toggle.className='reader-dock__toggle';toggle.type='button';toggle.textContent='阅读设置';toggle.setAttribute('aria-controls',panel.id);toggle.setAttribute('aria-expanded','false');
 const percent=document.createElement('span');percent.className='reader-dock__percent';percent.textContent='0%';percent.setAttribute('aria-label','阅读进度');
 const label=document.createElement('label');label.className='reader-dock__label';label.htmlFor='reader-dock-range';label.textContent='阅读进度';
 const range=document.createElement('input');range.type='range';range.id=label.htmlFor;range.min='0';range.max='100';range.step='1';range.value='0';
 const bookLabel=document.createElement('div');bookLabel.className='reader-dock__label';bookLabel.textContent='书签与位置';
 if(background)panel.append(background);
 panel.append(label,range);
 if(progress)panel.append(bookLabel,progress);
 // The pinned font picker is created at DOMContentLoaded, after deferred scenes.
 // Adopt its live node without delaying the rest of the dock.
 function attachSettings(){
  const settings=document.querySelector('body > .reader-settings');
  if(settings)panel.prepend(settings);
 }
 attachSettings();
 document.addEventListener('DOMContentLoaded',attachSettings,{once:true});
 bar.append(toggle,percent);dock.append(panel,bar);document.body.append(dock);
 function scrollMax(){return Math.max(1,document.documentElement.scrollHeight-innerHeight)}
 function refresh(){const n=Math.max(0,Math.min(100,Math.round(scrollY/scrollMax()*100)));range.value=String(n);percent.textContent=n+'%';percent.setAttribute('aria-label','阅读进度 '+n+'%')}
 function expanded(value,focus){panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value));if(focus)toggle.focus({preventScroll:true})}
 toggle.addEventListener('click',()=>expanded(panel.hidden,false));
 dock.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();expanded(false,true)}});
 // Collapse the settings before readers interact with story content; do not intercept their events.
 article.addEventListener('pointerdown',()=>{if(!panel.hidden)expanded(false,false)},{capture:true});
 article.addEventListener('focusin',()=>{if(!panel.hidden)expanded(false,false)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)expanded(false,false)});

 range.addEventListener('input',()=>{window.scrollTo({top:scrollMax()*Number(range.value)/100,behavior:'instant'});refresh()});
 addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh,{passive:true});
 if('ResizeObserver'in window)new ResizeObserver(refresh).observe(document.body);
 document.body.classList.add('ed-reader-ready');refresh();
 // Close after navigation actions so the reading surface is not obscured.
 progress?.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&['goto','top','bottom'].includes(b.dataset.action)&&!b.disabled)expanded(false,false)});
}
// The deferred reader runs after parsing and before later deferred interactions.
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
})();

;
(()=>{
'use strict';
// Never send synthetic/preview traffic into a production counter.
const production=location.hostname==='collage-5no.pages.dev'||location.hostname.endsWith('.collage-5no.pages.dev');
const path=location.pathname.replace(/\.html$/i,'').replace(/\/+$/,'');
const chapter=/^\/chapters\/(s[1-9][0-9]*e[0-9]{2,3})$/.exec(path);
const root=document.documentElement;
const allowed=()=>!document.prerendering&&document.visibilityState==='visible'&&
 (!root.hasAttribute('data-ca-guard')||root.classList.contains('ca-open'))&&
 (root.getAttribute('data-ca-age-gate')!=='mature'||root.classList.contains('ca-age-confirmed'));
let sent=false,loaded=false,loading=false;
function excluded(){try{return localStorage.getItem('collage_analytics_exclude')==='1'}catch(_){return false}}
function source(){
 try{if(!document.referrer)return 'direct';const ref=new URL(document.referrer);if(ref.origin===location.origin)return 'internal';return ref.hostname.toLowerCase()}catch(_){return 'other'}
}
let active=0,last=0,action=0,depth=null,accepted=false,dirty=false,checks=0,prev='';
const article=chapter?document.querySelector('main.chapter-page article.chapter-body'):null;
function tick(){
 const t=performance.now();
 if(last&&t-action<60000&&allowed())active+=Math.min(6000,t-last);
 last=sent&&allowed()?t:0;
 if(last&&article&&article.offsetHeight){
   const b=article.getBoundingClientRect();
   depth=Math.max(depth||0,Math.min(100,Math.floor(100*(innerHeight-b.top)/b.height)));
 }
}
function metrics(){tick();return {active_s:Math.min(86400,Math.floor(active/1000)),depth}}
window.caPageMetrics=metrics;
function post(data){
 return fetch('/api/analytics',{method:'POST',cache:'no-store',credentials:'same-origin',keepalive:true,referrerPolicy:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({path,...data})})
}
let startHint;
function checkpoint(force=false){
 if(!sent||!startHint?.page_key||excluded()||checks>=12)return;
 const m=metrics(),key=m.active_s+'-'+m.depth;
 if(!accepted){dirty=true;return}
 if(key===prev||(!force&&checks>=10))return;
 prev=key;checks++;
 post({action:'progress',page_key:startHint.page_key,...m}).catch(()=>{prev=''});
}
function record(){
 if(!production||navigator.webdriver||sent||!allowed()||excluded())return;
 sent=true;action=performance.now();last=action;
 startHint=window.caFeedbackSource?.()||{page_key:crypto.randomUUID(),from:source()};
 post({referrer_host:source(),ca_source:startHint}).then(r=>r.json()).then(d=>{accepted=d.ok&&!d.ignored;if(dirty)checkpoint(true)}).catch(()=>{});
 for(const e of ['scroll','pointerdown','keydown'])addEventListener(e,()=>{if(allowed())action=performance.now()},{passive:true});
 let next=15;
 setInterval(()=>{if(!allowed())return;tick();if(checks<10&&active>=next*1000){checkpoint();next=next<60?60:next+180}},5000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){checkpoint(true);last=0}else{last=action=performance.now()}});
 addEventListener('pagehide',()=>{checkpoint(true);last=0});
}
let footer=null,near=false,io=null;
if(chapter){
 const main=document.querySelector('main.chapter-page'),nav=main?.querySelector('.chapter-nav-bottom');
 if(main&&nav){
  footer=document.createElement('div');footer.className='ca-chapter-views';footer.style.visibility='hidden';footer.setAttribute('aria-live','off');
  footer.textContent='页面浏览';nav.before(footer);
 }
}
async function read(){
 if(!footer||!near||!allowed()||loaded||loading)return;
 loading=true;
 try{
  const response=await fetch('/api/analytics?'+new URLSearchParams({view:'chapter',chapter_id:chapter[1]}),{credentials:'same-origin',cache:'default'});
  const data=await response.json();if(!response.ok||!data.ok||!Number.isSafeInteger(data.pageviews)||data.pageviews<0)return;
  const label=document.createElement('span'),value=document.createElement('strong'),unit=document.createElement('span');
  label.textContent='页面浏览';value.textContent=data.pageviews.toLocaleString('zh-CN');unit.textContent='次';
  footer.replaceChildren(label,value,unit);footer.title=data.starts_on?'自 '+data.starts_on+' 起累计':'累计页面浏览';footer.style.visibility='';loaded=true;io?.disconnect();
 }catch(_){}finally{loading=false}
}
function change(){record();read()}
if(footer){
 if('IntersectionObserver' in window){io=new IntersectionObserver(es=>{near=es.some(e=>e.isIntersecting);if(near)read()},{rootMargin:'120px'});io.observe(footer)}else near=true;
}
new MutationObserver(change).observe(root,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',change);
document.addEventListener('prerenderingchange',change,{once:true});
change();
})();