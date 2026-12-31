document.addEventListener("DOMContentLoaded", async function () {
  const jumpForms = document.querySelectorAll(".chapter-jump-form");
  if (!jumpForms.length) return;

  let chapters = [];

  async function loadChapters() {
    const candidates = ["../chapters.json", "./chapters.json", "/chapters.json"];

    for (const url of candidates) {
      try {
        const response = await fetch(url, { cache: "no-store" });
        if (!response.ok) continue;

        const data = await response.json();
        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.chapters)) return data.chapters;
      } catch (error) {}
    }

    return [];
  }

  try {
    chapters = await loadChapters();
  } catch (error) {
    chapters = [];
  }

  if (!chapters.length) {
    console.warn("无法加载章节跳转列表 chapters.json，将保留原有上一章 / 下一章链接，并尝试按输入直接跳转。");
  }

  function pad2(num) {
    return String(num).padStart(2, "0");
  }

  function getRawHref(chapter) {
    if (!chapter) return "";

    const raw = chapter.href || chapter.url || chapter.file || chapter.filename || "";
    if (raw) return raw;

    const id = chapter.id || chapter.code || chapter.episodeCode || chapter.slug || "";
    if (!id) return "";

    return String(id).replace(/\.html$/i, "") + ".html";
  }

  function cleanHref(href) {
    let value = String(href || "").trim();
    if (!value) return "";

    value = value.split("#")[0].split("?")[0];
    value = value.replace(/\\/g, "/");
    value = value.replace(/^https?:\/\/[^/]+/i, "");
    value = value.replace(/^\.?\//, "");
    value = value.replace(/^(\.\.\/)+/, "");

    if (value.includes("/")) {
      value = value.split("/").filter(Boolean).pop() || "";
    }

    value = value.toLowerCase();

    const chapterCode = value.match(/^s(\d+)e(\d+)(?:\.html)?$/);
    if (chapterCode) {
      return `s${Number(chapterCode[1])}e${pad2(Number(chapterCode[2]))}.html`;
    }

    return value;
  }

  function pageHrefFromChapter(chapter) {
    const href = cleanHref(getRawHref(chapter));
    if (!href) return "";

    const isInsideChaptersFolder = window.location.pathname.includes("/chapters/");

    const direct = href.replace(/\.html$/i, "");
    return isInsideChaptersFolder ? direct : "chapters/" + direct;
  }

  function normalizeChapterInput(raw, defaultSeason) {
    let value = String(raw || "").trim().toLowerCase();
    if (!value) return null;

    value = value
      .replace(/[＿﹍﹎－—–]/g, "_")
      .replace(/\s+/g, "")
      .replace(/\.html$/i, "");

    let season = Number(defaultSeason || 1);
    let episode = null;

    if (/^\d+$/.test(value)) {
      episode = Number(value);
      return `s${season}e${pad2(episode)}.html`;
    }

    let m = value.match(/^e(\d+)$/);
    if (m) {
      episode = Number(m[1]);
      return `s${season}e${pad2(episode)}.html`;
    }

    m = value.match(/^s(\d+)[_-]?e[_-]?(\d+)$/);
    if (m) {
      season = Number(m[1]);
      episode = Number(m[2]);
      return `s${season}e${pad2(episode)}.html`;
    }

    m = value.match(/^s(\d+)[_-](\d+)$/);
    if (m) {
      season = Number(m[1]);
      episode = Number(m[2]);
      return `s${season}e${pad2(episode)}.html`;
    }

    return null;
  }

  function findChapter(href) {
    const target = cleanHref(href);
    if (!target) return null;

    return chapters.find((chapter) => cleanHref(getRawHref(chapter)) === target) || null;
  }

  function getChapterIndex(href) {
    const target = cleanHref(href);
    if (!target) return -1;

    return chapters.findIndex((chapter) => cleanHref(getRawHref(chapter)) === target);
  }

 function getCurrentHref(form) {
  const fromLocation = window.location.pathname.split("/").pop() || "";

  if (fromLocation) {
    return cleanHref(fromLocation);
  }

  const fromForm = form.getAttribute("data-current") || "";
  const select = form.querySelector(".chapter-jump-select");
  const fromSelect = select ? select.getAttribute("data-current") || "" : "";

  return cleanHref(fromForm || fromSelect);
}

  function getCurrentChapterTitle(currentHref) {
    const chapter = findChapter(currentHref);
    return chapter ? chapter.title || cleanHref(getRawHref(chapter)) : "";
  }

  function fillSelect(select, currentHref) {
    if (!select) return;

    select.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "选章";
    select.appendChild(placeholder);

    chapters.forEach((chapter) => {
      const href = pageHrefFromChapter(chapter);
      if (!href) return;

      const option = document.createElement("option");
      option.value = href;
      option.textContent = chapter.title || cleanHref(getRawHref(chapter));

      if (cleanHref(href) === cleanHref(currentHref)) {
        option.selected = true;
      }

      select.appendChild(option);
    });
  }

  function makeChapterLink(href, text) {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = text;
    return link;
  }

  function makeDisabledNav(text) {
    const span = document.createElement("span");
    span.className = "disabled chapter-nav-disabled";
    span.setAttribute("aria-disabled", "true");
    span.textContent = text;
    return span;
  }

  function getDirectPrevNextNodes(nav) {
    const directItems = Array.from(nav.children).filter((child) => {
      return child.matches && child.matches("a, span.disabled, span.chapter-nav-disabled");
    });

    return {
      prevNode: directItems[0] || null,
      nextNode: directItems.length ? directItems[directItems.length - 1] : null
    };
  }

  function replaceOrInsertPrev(nav, oldNode, newNode) {
    if (oldNode && oldNode.parentNode === nav) {
      nav.replaceChild(newNode, oldNode);
      return;
    }

    nav.insertBefore(newNode, nav.firstChild);
  }

  function replaceOrInsertNext(nav, oldNode, newNode) {
    if (oldNode && oldNode.parentNode === nav && oldNode !== nav.firstChild) {
      nav.replaceChild(newNode, oldNode);
      return;
    }

    nav.appendChild(newNode);
  }

  function updateAdjacentNav(form, currentHref) {
    if (!chapters.length) return;

    const nav = form.closest(".chapter-nav");
    if (!nav) return;

    const currentIndex = getChapterIndex(currentHref);
    if (currentIndex < 0) {
      console.warn("当前章节不在 chapters.json 中，无法自动判断上一章 / 下一章：", currentHref);
      return;
    }

    const prevChapter = chapters[currentIndex - 1] || null;
    const nextChapter = chapters[currentIndex + 1] || null;

    const prevElement = prevChapter
      ? makeChapterLink(pageHrefFromChapter(prevChapter), "上一章")
      : makeDisabledNav("已到第一章");

    const nextElement = nextChapter
      ? makeChapterLink(pageHrefFromChapter(nextChapter), "下一章")
      : makeDisabledNav("已到最新章节");

    const nodes = getDirectPrevNextNodes(nav);

    replaceOrInsertPrev(nav, nodes.prevNode, prevElement);
    replaceOrInsertNext(nav, nodes.nextNode, nextElement);
  }

  /* L01 · enhanced reader-owned chapter picker. The native select is populated
     first and remains usable if enhancement is unsupported, fails, or is declined.
     No new fetch, storage, gate token or chapter navigation target is introduced. */
  let picker = null;
  function setupPicker(form, select, currentHref) {
    if (!select || select.disabled || typeof HTMLDialogElement === 'undefined' ||
        typeof HTMLDialogElement.prototype.showModal !== 'function') return;
    const entries = [...select.options].filter(o=>o.value).map(o=>{
      const match=o.textContent.match(/^(S(\d+)E(\d+))\s+(.+)$/u);
      if(!match || !/^s[1-9]\d*e\d{2,3}\.html$/.test(cleanHref(o.value)) ||
        cleanHref(o.value)!==`s${Number(match[2])}e${pad2(Number(match[3]))}.html`) return null;
      return {href:o.value,code:match[1],title:match[4],label:o.textContent};
    });
    if(!entries.length || entries.some(x=>!x) || new Set(entries.map(x=>x.href)).size!==entries.length) return;
    const canOpen=()=>document.documentElement.getAttribute('data-ca-age-gate')!=='mature'||
      document.documentElement.classList.contains('ca-age-confirmed');
    if(!picker){
      const dialog=document.createElement('dialog');dialog.className='ca-chapter-picker-dialog';dialog.id='ca-chapter-picker';
      dialog.setAttribute('aria-labelledby','ca-picker-heading');
      const head=document.createElement('div');head.className='ca-picker-head';
      const heading=document.createElement('h2');heading.id='ca-picker-heading';heading.textContent='选择章节';
      const close=document.createElement('button');close.type='button';close.className='ca-picker-close';close.textContent='关闭';
      head.append(heading,close);
      const list=document.createElement('ul');list.className='ca-picker-list';list.setAttribute('aria-label','章节列表');
      const foot=document.createElement('div');foot.className='ca-picker-foot';
      const native=document.createElement('button');native.type='button';native.className='ca-picker-native';native.textContent='使用系统选章';
      foot.append(native);dialog.append(head,list,foot);document.body.append(dialog);
      let origin=null,activeSelect=null;
      const hide=()=>{if(dialog.open)dialog.close();};
      close.addEventListener('click',hide);
      dialog.addEventListener('close',()=>{
        if(dialog.open)return;
        document.documentElement.classList.remove('ca-chapter-picker-open');
        if(canOpen()&&origin&&origin.isConnected&&!origin.hidden)origin.focus({preventScroll:true});
      });
      dialog.addEventListener('click',e=>{
        if(e.target!==dialog)return;
        const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide();
      });
      native.addEventListener('click',()=>{
        if(!activeSelect||!origin)return;
        const s=activeSelect;origin.hidden=true;s.hidden=false;hide();
        if(canOpen()){
          s.focus({preventScroll:true});
          if(typeof s.showPicker==='function')try{s.showPicker();}catch(_){}
        }
      });
      window.addEventListener('pagehide',hide);
      if(typeof MutationObserver!=='undefined')new MutationObserver(()=>{if(!canOpen())hide();}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
      picker={open(trigger,s,items,current){
        if(!canOpen()||dialog.open)return;
        origin=trigger;activeSelect=s;list.replaceChildren();
        let selected=null;
        for(const item of items){
          const li=document.createElement('li'),a=document.createElement('a');a.href=item.href;
          const code=document.createElement('span');code.className='ca-picker-code';code.textContent=item.code;
          const title=document.createElement('span');title.className='ca-picker-title';title.textContent=item.title;
          const mark=document.createElement('span');mark.className='ca-picker-mark';mark.setAttribute('aria-hidden','true');
          if(cleanHref(item.href)===current){a.setAttribute('aria-current','page');mark.textContent='✓';selected=a;
            a.addEventListener('click',e=>{e.preventDefault();hide();});}
          a.append(code,title,mark);li.append(a);list.append(li);
        }
        try{dialog.showModal();document.documentElement.classList.add('ca-chapter-picker-open');
          if(selected){const lr=list.getBoundingClientRect(),sr=selected.getBoundingClientRect();list.scrollTop+=sr.top-lr.top-(list.clientHeight-sr.height)/2;}
          close.focus({preventScroll:true});
        }catch(_){trigger.hidden=true;s.hidden=false;s.focus({preventScroll:true});}
      }};
    }
    const trigger=document.createElement('button');trigger.type='button';trigger.className='ca-chapter-picker-trigger';
    trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','ca-chapter-picker');
    const label=document.createElement('span');label.className='ca-picker-label';label.textContent=select.selectedOptions[0]?.textContent||'选章';
    const chevron=document.createElement('span');chevron.className='ca-picker-chevron';chevron.setAttribute('aria-hidden','true');chevron.textContent='⌄';
    trigger.append(label,chevron);trigger.setAttribute('aria-label','选择章节：'+label.textContent);
    trigger.addEventListener('click',()=>picker.open(trigger,select,entries,cleanHref(currentHref)));
    select.before(trigger);select.hidden=true;
  }

  jumpForms.forEach((form) => {
    const input = form.querySelector(".chapter-jump-input");
    const select = form.querySelector(".chapter-jump-select");
    const current = getCurrentHref(form);
    const defaultSeason = form.getAttribute("data-default-season") || "1";

    form.setAttribute("data-current", current);
    if (select) select.setAttribute("data-current", current);

    if (input) {
      input.placeholder = "输入章号，如 3 / E3";
    }

    if (chapters.length) {
      fillSelect(select, current);
      updateAdjacentNav(form, current);
      // Enhancement failure must never remove the native selector.
      try { setupPicker(form, select, current); } catch (_) { if(select)select.hidden=false; }
    } else if (select) {
      select.innerHTML = '<option value="">选章不可用</option>';
      select.disabled = true;
    }

    if (select) {
      select.addEventListener("change", function () {
        if (this.value) {
          window.location.href = this.value;
        }
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      const targetHref = normalizeChapterInput(input ? input.value : "", defaultSeason);

      if (!targetHref) {
        alert("请输入章节号，例如 3、03、E3、S1E3。");
        return;
      }

      const targetChapter = findChapter(targetHref);

      if (chapters.length && !targetChapter) {
        alert("未找到该章节，请核对章号。");
        return;
      }

      window.location.href = targetChapter ? pageHrefFromChapter(targetChapter) : targetHref.replace(/\.html$/i, "");
    });
  });
});


/* Contextual chapter trail · progressive enhancement.
   The existing previous/next/目录 links remain usable without JavaScript.
   Does not modify chapter text, age gates, navigation targets, or reader state. */
(function () {
  "use strict";
  function addChapterTrail() {
    var main = document.querySelector("main.chapter-page");
    if (!main || main.querySelector(".site-trail")) return;
    var heading = main.querySelector(".chapter-hero h1");
    if (!heading) return;

    var nav = document.createElement("nav");
    nav.className = "site-trail";
    nav.setAttribute("aria-label", "页面路径");
    var list = document.createElement("ol");
    list.className = "site-trail__list";
    [["collAGE", "/"], ["小说", "/novel"], [heading.textContent.trim(), null]]
      .forEach(function (entry) {
        var item = document.createElement("li");
        if (entry[1]) {
          var link = document.createElement("a");
          link.href = entry[1];
          link.textContent = entry[0];
          item.appendChild(link);
        } else {
          var current = document.createElement("span");
          current.setAttribute("aria-current", "page");
          current.textContent = entry[0];
          item.appendChild(current);
        }
        list.appendChild(item);
      });
    nav.appendChild(list);
    main.insertBefore(nav, main.firstChild);
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", addChapterTrail, { once: true });
  else addChapterTrail();
})();

/* Legacy afterbody compatibility · S1E04–S1E11 only.
   These eight original chapter HTML files predate the shared reactions/notes
   markup. Add the exact existing E03 UI template BEFORE reactions.js,
   notes.js and public-notes.js register DOMContentLoaded listeners.
   This preserves all 54 authorial chapter HTML sources byte-for-byte.
   No API calls or automatic submissions are introduced here. */
(function () {
  'use strict';
  const main = document.querySelector('main.chapter-page');
  const article = main && main.querySelector('article.chapter-body');
  const nav = main && main.querySelector('.chapter-nav-bottom');
  const form = nav && nav.querySelector('.chapter-jump-form[data-current]');
  if (!article || !nav || !form) return;

  // Trust a chapter's authored form identity, not a clean-URL suffix alone.
  const current = (form.getAttribute('data-current') || '').toLowerCase();
  const match = /^(s1e(?:0[4-9]|1[01]))\.html$/.exec(current);
  if (!match) return;
  const chapterId = match[1];
  const path = (location.pathname.split('/').pop() || '').toLowerCase();
  if (path !== chapterId && path !== chapterId + '.html') return;

  // Keep partial or hand-authored layouts untouched; never duplicate modules.
  if (main.querySelector('.chapter-reactions') || main.querySelector('.reader-notes')) return;
  const title = (main.querySelector('.chapter-hero h1')?.textContent || '').trim();
  if (!title || title.length > 160) return;
  const template = document.createElement('template');
  template.innerHTML = `<section class="chapter-reactions" id="chapter-feedback" data-chapter="__CHAPTER__">
      <p class="chapter-reactions-title">反应</p>

      <div class="reaction-buttons" aria-label="快速反应，可复选">
        <button type="button" data-reaction="like" aria-pressed="false" disabled>喜欢</button>
        <button type="button" data-reaction="hurt" aria-pressed="false" disabled>心痛</button>
        <button type="button" data-reaction="smile" aria-pressed="false" disabled>笑了</button>
        <button type="button" data-reaction="struck" aria-pressed="false" disabled>被击中</button>
        <button type="button" data-reaction="continue" aria-pressed="false" disabled>想继续看</button>
      </div>

      <p class="reaction-hint">匿名，可多选，无需登录或填写昵称。</p>
    </section>

    <section class="reader-notes" data-chapter="__CHAPTER__">
      <div class="reader-notes-inner">
        <p class="eyebrow">Reader Notes</p>
        <h2>留言</h2>
        <p class="reader-notes-lead">
          留言可公开，也可仅发送给作者。公开留言经审核后显示在本章下方，可显示作者回复；仅发送给作者的留言不会公开。
        </p>

        <form class="reader-note-form" action="#" method="post">
          <input type="hidden" name="chapter_id" value="__CHAPTER__">
          <input type="hidden" name="chapter_title" value="__TITLE__">

          <div class="reader-form-row">
            <label>
              <span>署名方式</span>
              <select name="name_type">
                <option value="anonymous" selected>匿名</option>
                <option value="nickname">使用昵称</option>
              </select>
            </label>

            <label>
              <span>昵称，可选</span>
              <input type="text" name="nickname" placeholder="匿名可不填">
            </label>
          </div>

          <label>
            <span>留言方式</span>
            <select name="message_type">
              <option value="private" selected>只发送给作者，不公开</option>
              <option value="public">允许审核后公开展示在本章下方</option>
            </select>
          </label>

          <label>
            <span>联系方式，可选</span>
            <input type="text" name="contact" placeholder="如需回复提醒，可填写邮箱">
          </label>

          <label>
            <span>留言</span>
            <textarea name="message" rows="6" placeholder="留言内容"></textarea>
          </label>

          <label class="reader-note-checkbox">
            <input type="checkbox" name="reply_notify" value="yes">
            如果作者回复了我的留言，允许通过邮箱通知我。
          </label>

          <button type="button" class="reader-note-submit" disabled>提交留言</button>
          <p class="reader-note-hint">可匿名留言。公开留言须经审核。</p>
        </form>
      </div>
    </section>`;

  const reactions = template.content.querySelector('.chapter-reactions');
  const notes = template.content.querySelector('.reader-notes');
  const idInput = notes && notes.querySelector('input[name="chapter_id"]');
  const titleInput = notes && notes.querySelector('input[name="chapter_title"]');
  if (!reactions || !notes || !idInput || !titleInput) return;
  reactions.setAttribute('data-chapter', chapterId);
  notes.setAttribute('data-chapter', chapterId);
  // Keep defaults correct even if notes.js resets the form after submission.
  idInput.defaultValue = chapterId;
  titleInput.defaultValue = title;
  idInput.value = chapterId;
  titleInput.value = title;
  // Preserve exact editorial order: article → reactions → reader notes → nav.
  nav.before(reactions, notes);
})();

/* N2 · chapter end follow / bookmark affordance. No chapter HTML edits. */
(function () {
  'use strict';
  const main = document.querySelector('main.chapter-page');
  if (!main || !main.querySelector('.chapter-body') || document.getElementById('ca-reader-follow-loader')) return;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/assets/reader-follow.css';
  style.id = 'ca-reader-follow-style';
  document.head.appendChild(style);
  const script = document.createElement('script');
  script.src = '/assets/reader-follow.js';
  script.id = 'ca-reader-follow-loader';
  document.body.appendChild(script);
})();

;
document.addEventListener("DOMContentLoaded", function () {
  const reactionSections = document.querySelectorAll(".chapter-reactions");
  if (!reactionSections.length) return;

  document.body.classList.add("reactions-enabled");

  const sessionSelections = new Map();
  const pending = new Set();
  const reactionLabels = {
    like: "喜欢",
    hurt: "心痛",
    smile: "笑了",
    struck: "被击中",
    continue: "想继续看"
  };

  function normalizeChapterId(value) {
    return String(value || "").trim().toLowerCase();
  }

  function storageKey(chapterId) {
    return "collage_reactions_" + chapterId;
  }

  function getSavedReactions(chapterId) {
    const saved = new Set(sessionSelections.get(chapterId) || []);
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey(chapterId)) || "[]");
      if (Array.isArray(parsed)) parsed.filter(v => Object.hasOwn(reactionLabels, v)).forEach(v => saved.add(v));
    } catch (error) { /* Page-local selections remain usable. */ }
    sessionSelections.set(chapterId, saved);
    return Array.from(saved);
  }

  function saveReaction(chapterId, reactionType) {
    const saved = new Set(getSavedReactions(chapterId));
    saved.add(reactionType);
    sessionSelections.set(chapterId, saved);
    try {
      localStorage.setItem(storageKey(chapterId), JSON.stringify(Array.from(saved)));
      return true;
    } catch (error) { return false; }
  }

  function setHint(section, message) {
    const hint = section.querySelector(".reaction-hint");
    if (hint) hint.textContent = message;
  }

  function markButtonSelected(button) {
    button.classList.add("is-selected");
    button.setAttribute("aria-pressed", "true");
    button.disabled = true;
  }

  async function submitReaction(chapterId, reactionType) {
    const response = await fetch("/api/reactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ca_source: window.caFeedbackSource?.(),
        chapter_id: chapterId,
        reaction_type: reactionType
      })
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Reaction submit failed.");
    }

    return data;
  }

  reactionSections.forEach((section) => {
    const chapterId = normalizeChapterId(section.getAttribute("data-chapter"));
    const buttons = section.querySelectorAll("[data-reaction]");

    if (!chapterId) {
      setHint(section, "本章暂时无法记录反应。");
      buttons.forEach((button) => {
        button.disabled = true;
      });
      return;
    }

    const saved = getSavedReactions(chapterId);

    buttons.forEach((button) => {
      const reactionType = button.getAttribute("data-reaction");

      if (saved.includes(reactionType)) {
        markButtonSelected(button);
      } else {
        button.disabled = false;
      }

      button.addEventListener("click", async function () {
        if (button.classList.contains("is-selected") || getSavedReactions(chapterId).includes(reactionType)) {
          markButtonSelected(button);
          setHint(section, "已记录。可选择其他反应。");
          return;
        }

        const key = chapterId + ":" + reactionType;
        if (!Object.hasOwn(reactionLabels, reactionType) || pending.has(key)) return;
        pending.add(key);

        button.disabled = true;
        button.classList.add("is-loading");
        setHint(section, "正在记录…");

        try {
          const receipt = await submitReaction(chapterId, reactionType);

          markButtonSelected(button);
          const persisted = saveReaction(chapterId, reactionType);
          if (typeof CustomEvent === 'function' && typeof section.dispatchEvent === 'function') section.dispatchEvent(new CustomEvent('collage:feedback-confirmed',{detail:{counts:receipt.counts}}));

          const label = reactionLabels[reactionType] || reactionType;
          setHint(section, "已收到：" + label + "。" + (persisted ? "" : " 已选状态仅在本页保留。"));
        } catch (error) {
          button.disabled = false;
          setHint(section, "未能确认反应是否收到。请勿立即重复提交。");
          console.error(error);
        } finally {
          pending.delete(key);
          button.classList.remove("is-loading");
        }
      });
    });

    if (saved.length) {
      setHint(section, "已记录的反应不可重复选择。");
    } else {
      setHint(section, "匿名，可多选，无需登录或填写昵称。");
    }
  });
});

;
document.addEventListener("DOMContentLoaded", function () {
  const forms = document.querySelectorAll(".reader-note-form");
  if (!forms.length) return;

  document.body.classList.add("notes-enabled");
  const MESSAGE_LIMIT = 3000;

  function setHint(form, message, type) {
    const section = form.closest(".reader-notes");
    const hint = section ? section.querySelector(".reader-note-hint") : null;

    if (!hint) return;

    hint.textContent = message;
    hint.classList.remove("is-success", "is-error");

    if (type === "success") {
      hint.classList.add("is-success");
    }

    if (type === "error") {
      hint.classList.add("is-error");
    }
  }

  function getField(form, name) {
    const field = form.querySelector(`[name="${name}"]`);
    return field ? String(field.value || "").trim() : "";
  }

  function getChecked(form, name) {
    const field = form.querySelector(`[name="${name}"]`);
    return !!(field && field.checked);
  }

  function setFormLoading(form, loading) {
    const button = form.querySelector(".reader-note-submit");
    const fields = form.querySelectorAll("input, select, textarea");

    fields.forEach((field) => {
      if (field.type !== "hidden") {
        field.disabled = loading;
      }
    });

    if (button) {
      button.dataset.busy = String(loading);
      button.disabled = loading;
      button.classList.toggle("is-loading", loading);
      button.textContent = loading ? "正在提交..." : "发送留言";
    }
  }

  async function submitNote(payload) {
    const response = await fetch("/api/notes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Note submit failed.");
    }

    return data;
  }

  forms.forEach((form, index) => {
    const button = form.querySelector(".reader-note-submit");
    const messageBox = form.querySelector('[name="message"]');
    let submitting = false;
    const hint = form.closest(".reader-notes")?.querySelector(".reader-note-hint");
    if (hint) hint.setAttribute("role", "status");
    let updateCount = () => {};
    if (messageBox) {
      const counter = document.createElement("small");
      counter.className = "reader-note-count";
      counter.id = "reader-note-count-" + (index + 1);
      messageBox.after(counter);
      messageBox.setAttribute("aria-describedby", [messageBox.getAttribute("aria-describedby"), counter.id].filter(Boolean).join(" "));
      updateCount = () => {
        const n = getField(form, "message").length;
        counter.textContent = n + " / " + MESSAGE_LIMIT + " 字符（部分表情占两个字符）" + (n > MESSAGE_LIMIT ? "，请缩短留言。" : "");
        counter.classList.toggle("is-over-limit", n > MESSAGE_LIMIT);
        messageBox.setAttribute("aria-invalid", String(n > MESSAGE_LIMIT));
      };
      messageBox.addEventListener("input", updateCount);
      updateCount();
    }

    if (button) {
      button.disabled = false;
      button.textContent = "发送留言";
    }

    setHint(form, "", "");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
    });

    if (button) {
      button.addEventListener("click", async function () {
        if (submitting) return;
        const chapterId = getField(form, "chapter_id");
        const chapterTitle = getField(form, "chapter_title");

        const nameType = getField(form, "name_type") || "anonymous";
        const nickname = getField(form, "nickname");

        const messageType = getField(form, "message_type");
        if (messageType !== "public" && messageType !== "private") {
          setHint(form, "请选择留言方式。", "error");
          return;
        }
        const contact = getField(form, "contact");
        const message = getField(form, "message");
        const replyNotify = getChecked(form, "reply_notify");

        if (!message || message.length < 2) {
          setHint(form, "请输入留言内容（至少两个字符）。", "error");
          if (messageBox) messageBox.focus();
          return;
        }

        // Match the existing server's trimmed UTF-16 length limits without truncating input.
        if (message.length > MESSAGE_LIMIT) {
          setHint(form, "留言超过3000字符，请缩短后提交。原文已保留。", "error");
          messageBox?.focus();
          return;
        }
        if (nickname.length > 60 || contact.length > 160) {
          const fieldName = nickname.length > 60 ? "nickname" : "contact";
          setHint(form, fieldName === "nickname" ? "昵称最多60字符。" : "联系方式最多160字符。", "error");
          form.querySelector(`[name="${fieldName}"]`)?.focus();
          return;
        }
        if (nameType === "nickname" && !nickname) {
          setHint(form, "请填写昵称，或选择匿名。", "error");
          const nicknameField = form.querySelector('[name="nickname"]');
          if (nicknameField) nicknameField.focus();
          return;
        }

        if (replyNotify && !contact) {
          setHint(form, "请填写联系方式，或取消回复通知。", "error");
          const contactField = form.querySelector('[name="contact"]');
          if (contactField) contactField.focus();
          return;
        }

        const payload = {
          chapter_id: chapterId,
          chapter_title: chapterTitle,
          message_type: messageType,
          name_type: nameType,
          nickname,
          contact,
          reply_notify: replyNotify,
          message
        };

        submitting = true;
        setFormLoading(form, true);
        setHint(form, "正在提交…", "");

        try {
          const result = await submitNote(payload);

          if (messageType === "public") {
            setHint(
              form,
              "留言已提交，审核通过后公开显示。",
              "success"
            );
          } else {
            setHint(
              form,
              "留言已发送给作者，不会公开。",
              "success"
            );
          }

          form.reset();
          updateCount();

          const nameSelect = form.querySelector('[name="name_type"]');
          const typeSelect = form.querySelector('[name="message_type"]');

          if (nameSelect) nameSelect.value = "anonymous";
          if (typeSelect) typeSelect.value = form.closest(".fe-notes") ? "" : "private";

          console.log("Reader note submitted:", result);
        } catch (error) {
          console.error(error);
          setHint(form, "未能确认留言是否收到，内容已保留。请勿立即重复提交。", "error");
        } finally {
          submitting = false;
          setFormLoading(form, false);
        }
      });
    }
  });
});

;
document.addEventListener("DOMContentLoaded", function () {
  const sections = document.querySelectorAll(".reader-notes");
  if (!sections.length) return;

  function escapeHtml(str) {
    return String(str || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  function displayName(note) {
    if (note.name_type === "nickname" && note.nickname) {
      return note.nickname;
    }
    return "匿名读者";
  }

  function formatDate(value) {
    if (!value) return "";
    try {
      const date = new Date(value);
      return date.toLocaleDateString("zh-CN");
    } catch (error) {
      return "";
    }
  }

  function renderNote(note) {
    return `<article class="public-note-card">
      <div class="public-note-meta">
        <span>${escapeHtml(displayName(note))}</span>
        <span>${escapeHtml(formatDate(note.created_at))}</span>
      </div>
      <p class="public-note-message">${escapeHtml(note.message)}</p>
      ${note.author_reply ? `<div class="public-note-reply"><strong>作者回复：</strong><p>${escapeHtml(note.author_reply)}</p></div>` : ""}
    </article>`;
  }

  function loadPublicNotes(section) {
    const chapterId = String(section.getAttribute("data-chapter") || "").trim().toLowerCase();
    if (!chapterId) return;
    const inner = section.querySelector(".reader-notes-inner") || section;
    if (inner.querySelector(".public-notes")) return;
    const container = document.createElement("section");
    container.className = "public-notes";
    container.innerHTML = `
      <h3>公开留言</h3>
      <p class="public-notes-hint">仅显示审核通过的公开留言。</p>
      <div class="fe-public-index" aria-label="浏览已加载的公开留言" hidden></div>
      <div class="public-notes-list"></div>
      <p class="public-notes-status" role="status" aria-live="polite"></p>
      <button type="button" class="public-notes-more" hidden>加载更多留言</button>
    `;
    const form = inner.querySelector(".reader-note-form");
    if (form) inner.insertBefore(container, form);
    else inner.appendChild(container);
    const list = container.querySelector(".public-notes-list");
    const index = container.querySelector(".fe-public-index");
    const status = container.querySelector(".public-notes-status");
    const more = container.querySelector(".public-notes-more");
    let cursor = null;
    let started = false;
    let busy = false;
    const seen = new Set();
    const usedCursors = new Set();

    async function load() {
      if (busy || (started && cursor === null)) return;
      busy = true;
      more.disabled = true;
      status.textContent = "正在加载留言…";
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        const params = new URLSearchParams({ chapter_id: chapterId });
        if (cursor !== null) params.set("after", cursor);
        const response = await fetch("/api/public-notes?" + params, {
          cache: "no-store", signal: controller.signal
        });
        const data = await response.json();
        if (!response.ok || !data.ok || data.chapter_id !== chapterId || !Array.isArray(data.notes)) {
          throw new Error("Load public notes failed.");
        }
        // A response from the previous API may omit next_cursor. Keep the
        // first-page display compatible while the deployment propagates.
        const next = data.next_cursor ?? null;
        if (next !== null && (typeof next !== "string" || !next || next.length > 256 || next === cursor || usedCursors.has(next))) {
          throw new Error("Invalid next cursor.");
        }
        const fresh = [];
        const pageIds = new Set();
        for (const note of data.notes) {
          if (!note || !Number.isSafeInteger(Number(note.id)) || Number(note.id) < 1 || note.chapter_id !== chapterId) {
            throw new Error("Invalid note.");
          }
          const id = String(note.id);
          if (!seen.has(id) && !pageIds.has(id)) {
            pageIds.add(id);
            fresh.push(note);
          }
        }
        // Only commit state after the response is validated and rendered.
        if (!started) list.innerHTML = "";
        if (fresh.length) list.insertAdjacentHTML("beforeend", fresh.map(renderNote).join(""));
        for (const id of pageIds) seen.add(id);
        if(index && list.querySelectorAll){
          index.replaceChildren();
          const cards=Array.from(list.querySelectorAll(".public-note-card"));
          const recent=cards.slice(-100);
          for(const [i,card] of recent.entries()){
            const b=document.createElement("button");b.type="button";
            b.setAttribute("aria-label","阅读第 "+(cards.length-recent.length+i+1)+" 条已加载留言");
            b.textContent="";b.addEventListener("click",()=>{card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})});
            index.append(b);
          }
          index.hidden=recent.length===0;
        }
        if (cursor !== null) usedCursors.add(cursor);
        started = true;
        cursor = next;
        if (!seen.size && cursor === null) {
          list.innerHTML = '<p class="public-notes-empty">还没有公开留言。</p>';
        }
        more.hidden = cursor === null;
        more.textContent = "加载更多留言";
        status.textContent = "";
      } catch (_) {
        // Keep previously loaded cards and retry the same boundary.
        status.textContent = "公开留言加载失败，可重试。";
        more.hidden = false;
        more.textContent = "重试";
      } finally {
        clearTimeout(timer);
        busy = false;
        more.disabled = false;
      }
    }
    more.addEventListener("click", load);
    load();
  }

  sections.forEach(loadPublicNotes);
});

;
(function () {
  const article = document.querySelector(".chapter-body");
  if (!article) return;

  const chapterId = getChapterId();
  const storageKey = "collage_reader_bookmark_" + chapterId;
  let bookmarkRaw = null;
  let storageOK = true;
  function readBookmark() {
    if (storageOK) {
      try { bookmarkRaw = localStorage.getItem(storageKey); }
      catch (error) { storageOK = false; }
    }
    return bookmarkRaw;
  }
  function writeBookmark(raw) {
    bookmarkRaw = raw;
    if (storageOK) {
      try {
        if (raw === null) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, raw);
      } catch (error) { storageOK = false; }
    }
    return storageOK;
  }

  const paragraphs = Array.from(article.querySelectorAll("p")).filter((p) => {
    return !p.classList.contains("paragraph-space");
  });

  paragraphs.forEach((p, index) => {
    if (!p.id) p.id = "reader-p-" + (index + 1);
  });

  // A separate, text-free checkpoint. A bookmark remains an explicit choice.
  const autoKey='ca.position.4:'+location.pathname.replace(/\.html$/,'');
  const canRead=()=>!document.hidden && article.getClientRects().length &&
    (document.documentElement.dataset.caAgeGate!=='mature'||document.documentElement.classList.contains('ca-age-confirmed')) &&
    (!document.documentElement.hasAttribute('data-ca-guard')||document.documentElement.classList.contains('ca-open'));
  // A deferred account client claims the first scroll before DOMContentLoaded.
  let claim='local',interacted=false,visit=0;
  // Interactive can precede deferred scripts. Let the sync client claim first.
  let clientsReady=document.readyState==='complete';
  if(!clientsReady)document.addEventListener('DOMContentLoaded',()=>{clientsReady=true;schedule()},{once:true});
  function takeControl(event){
    if(!canRead()||event.target?.closest?.('#ca-age-gate'))return;
    if(event.type==='keydown'&&!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))return;
    interacted=true;
  }
  for(const type of ['wheel','touchmove','pointerdown','keydown'])addEventListener(type,takeControl,{passive:true,capture:true});
  article.caReadingStart={
    claim(){if(claim==='local'&&!settled)claim='account'},
    resolve(useLocal){
      if(claim!=='account')return false;
      claim='done';
      if(useLocal&&!interacted&&!location.hash){schedule();return false}
      settled=true;
      return !interacted&&canRead()&&['','#f8-read','#f8-mark'].includes(location.hash)
    }
  };
  let settled=false, dirty=false, timer, latest=null;
  function record(){
    if(!settled||!canRead()||document.querySelector('dialog[open]'))return;
    const comments=document.getElementById('f19');
    if(comments&&comments.getClientRects().length&&comments.getBoundingClientRect().top<innerHeight)return;
    const p=getCurrentParagraph();
    if(!p)return;
    latest={i:paragraphs.indexOf(p),n:paragraphs.length,at:Date.now(),
      offset:p.getBoundingClientRect().top/innerHeight};
    dirty=true;
    flush();
  }
  let posDB;
  function position(value){
    if(!posDB)posDB=new Promise((ok,no)=>{
      const request=indexedDB.open('ca.position.4',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('place');
      request.onsuccess=()=>ok(request.result);
      request.onerror=request.onblocked=()=>no(Error('storage'));
    });
    return posDB.then(db=>new Promise((ok,no)=>{
      const t=db.transaction('place',value?'readwrite':'readonly',{durability:'strict'});
      const store=t.objectStore('place'), prior=store.get(autoKey);
      prior.onsuccess=()=>{if(value&&(!prior.result||prior.result.at<=value.at))store.put(value,autoKey)};
      t.oncomplete=()=>ok(prior.result);
      t.onabort=()=>no(Error('storage'));
    }));
  }
  function flush(){
    if(!dirty)return;
    position(latest).catch(()=>{});
    try{localStorage.setItem(autoKey,JSON.stringify(latest));dirty=false}catch{}
  }
  async function resume(){
    if(settled||claim==='account'||!canRead()||!clientsReady)return;
    const epoch=visit;
    settled=true;
    if(location.hash||interacted)return;
    try{
      const start=scrollY;
      let v;
      try{v=JSON.parse(localStorage.getItem(autoKey))}catch{}
      const stable=await Promise.race([position().catch(()=>null),new Promise(ok=>setTimeout(()=>ok(null),350))]);
      if(epoch!==visit||interacted||!canRead()||location.hash||Math.abs(scrollY-start)>2)return;
      if(stable&&(!v||stable.at>v.at))v=stable;
      if(!v||!Number.isInteger(v.i)||v.n!==paragraphs.length||!Number.isFinite(v.offset)||
        !(v.at<=Date.now()&&Date.now()-v.at<30*86400000))return;
      const p=paragraphs[v.i];if(!p||!p.getClientRects().length)return;
      window.scrollBy({top:p.getBoundingClientRect().top-innerHeight*v.offset,behavior:'instant'});
    }catch{}
  }
  function schedule(){requestAnimationFrame(()=>requestAnimationFrame(resume))}
  addEventListener('pageshow',schedule);
  addEventListener('resize',schedule);
  if(document.readyState!=='loading')schedule();else document.addEventListener('DOMContentLoaded',schedule);
  addEventListener('scroll',()=>{
    if(!settled||timer)return;
    timer=setTimeout(()=>{timer=null;record()},140);
  },{passive:true});
  addEventListener('scrollend',record);
  addEventListener('pagehide',()=>{clearTimeout(timer);timer=null;flush();visit++;interacted=true;settled=true;claim="done"});
  document.addEventListener('visibilitychange',()=>document.hidden?flush():schedule());
  const panel = document.createElement("div");
  panel.className = "reader-progress-tools";
  panel.innerHTML = `
    <button type="button" class="reader-progress-btn" data-action="top">↑ 顶部</button>
    <button type="button" class="reader-progress-btn" data-action="mark">标记</button>
    <button type="button" class="reader-progress-btn" data-action="goto">回书签</button>
    <button type="button" class="reader-progress-btn" data-action="bottom">↓ 底部</button>
    <button type="button" class="reader-progress-btn reader-progress-clear" data-action="clear">清除</button>
    <span class="reader-progress-percent">0%</span>
  `;

  const rail = document.createElement("div");
  rail.className = "reader-scroll-rail";
  rail.innerHTML = `
    <div class="reader-scroll-fill"></div>
    <div class="reader-scroll-thumb" role="slider" aria-label="阅读进度拖动条"></div>
  `;

  document.body.appendChild(panel);
  document.body.appendChild(rail);

  const fill = rail.querySelector(".reader-scroll-fill");
  const thumb = rail.querySelector(".reader-scroll-thumb");
  const percentText = panel.querySelector(".reader-progress-percent");

  let activeTimer = null;
  let isDragging = false;

  panel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    setActive();

    const action = button.dataset.action;

    if (action === "top") {
      scrollToTop();
    } else if (action === "bottom") {
      scrollToBottom();
    } else if (action === "mark") {
      saveBookmark();
    } else if (action === "goto") {
      goToBookmark();
    } else if (action === "clear") {
      clearBookmark();
    }
  });

  rail.addEventListener("pointerdown", (event) => {
    isDragging = true;
    rail.setPointerCapture(event.pointerId);
    setActive();
    jumpByPointer(event);
  });

  rail.addEventListener("pointermove", (event) => {
    if (!isDragging) return;
    setActive();
    jumpByPointer(event);
  });

  rail.addEventListener("pointerup", () => {
    isDragging = false;
    setActive();
  });

  rail.addEventListener("pointercancel", () => {
    isDragging = false;
  });

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  updateProgress();
  restoreButtonState();
  setActive();

  function getChapterId() {
    const fromReaction = document.querySelector(".chapter-reactions")?.dataset.chapter;
    const fromNotes = document.querySelector(".reader-notes")?.dataset.chapter;
    const fromBody = document.body?.dataset.chapter;

    if (fromReaction) return fromReaction;
    if (fromNotes) return fromNotes;
    if (fromBody) return fromBody;

    const file = location.pathname.split("/").pop() || "chapter";
    return file.replace(/\.html?$/i, "") || "chapter";
  }

  function getScrollMax() {
    const doc = document.documentElement;
    const body = document.body;

    const scrollHeight = Math.max(
      doc.scrollHeight,
      body.scrollHeight,
      doc.offsetHeight,
      body.offsetHeight
    );

    return Math.max(1, scrollHeight - window.innerHeight);
  }

  function getProgressRatio() {
    return clamp(window.scrollY / getScrollMax(), 0, 1);
  }

  function updateProgress() {
    const ratio = getProgressRatio();
    const percent = Math.round(ratio * 100);

    if (fill) fill.style.height = percent + "%";
    if (thumb) thumb.style.top = percent + "%";
    if (percentText) percentText.textContent = percent + "%";

    thumb?.setAttribute("aria-valuenow", String(percent));
  }

  function jumpByPointer(event) {
    const rect = rail.getBoundingClientRect();
    const ratio = clamp((event.clientY - rect.top) / rect.height, 0, 1);

    window.scrollTo({
      top: getScrollMax() * ratio,
      behavior: "auto"
    });

    updateProgress();
  }

  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function scrollToBottom() {
    window.scrollTo({
      top: getScrollMax(),
      behavior: "smooth"
    });
  }

  function saveBookmark() {
    const current = getCurrentParagraph();
    const paragraphIndex = current ? paragraphs.indexOf(current) : -1;

    const data = {
      chapter_id: chapterId,
      paragraph_id: current?.id || "",
      paragraph_index: paragraphIndex,
      scroll_y: window.scrollY,
      saved_at: new Date().toISOString(),
      snippet: getSnippet(current)
    };

    const persisted = writeBookmark(JSON.stringify(data));
    restoreButtonState();
    showToast(persisted ? "已标记当前位置" : "已标记，本页有效；刷新后可能丢失。");
  }

  function goToBookmark() {
    const raw = readBookmark();

    if (!raw) {
      showToast("还没有书签");
      return;
    }

    try {
      const data = JSON.parse(raw);
      const target =
        data.paragraph_id ? document.getElementById(data.paragraph_id) : null;

      // A reader can now choose a bookmark before the browser finishes reload
      // restoration. Give this explicit jump priority only for that navigation.
      if ((target || typeof data.scroll_y === "number") && document.readyState !== "complete") {
        try {
          if (window.history.scrollRestoration === "auto") {
            window.history.scrollRestoration = "manual";
            const restore = () => {
              window.removeEventListener("pagehide", restore);
              window.history.scrollRestoration = "auto";
            };
            window.addEventListener("pageshow", () => requestAnimationFrame(restore), { once: true });
            window.addEventListener("pagehide", restore, { once: true });
          }
        } catch (_) { /* Restricted storage must not block a bookmark jump. */ }
      }
      if (target) {
        // A pending sticky stage compensates scrollY when its images arrive.
        // Land first so that compensation cannot interrupt a smooth bookmark jump.
        const pendingStage = article.querySelector?.("#e61-stage[hidden]");
        target.scrollIntoView({
          behavior: pendingStage ? "instant" : "smooth",
          block: "center"
        });

        flashTarget(target);
      } else if (typeof data.scroll_y === "number") {
        window.scrollTo({
          top: data.scroll_y,
          behavior: "smooth"
        });
      } else {
        showToast("书签位置已经失效");
      }
    } catch (error) {
      showToast("书签读取失败");
    }
  }

  function clearBookmark() {
    const persisted = writeBookmark(null);
    restoreButtonState();
    showToast(persisted ? "已清除书签" : "已清除本页书签；原有保存状态无法确认。");
  }

  function restoreButtonState() {
    const hasBookmark = !!readBookmark();
    panel.classList.toggle("has-bookmark", hasBookmark);
  }

  function getCurrentParagraph() {
    if (!paragraphs.length) return null;

    const anchorY = window.innerHeight * 0.42;
    let best = null;
    let bestDistance = Infinity;

    paragraphs.forEach((p) => {
      const rect = p.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const distance = Math.abs(center - anchorY);

      if (rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight && distance < bestDistance) {
        best = p;
        bestDistance = distance;
      }
    });

    return best;
  }

  function getSnippet(paragraph) {
    if (!paragraph) return "";
    return paragraph.textContent.trim().replace(/\s+/g, " ").slice(0, 80);
  }

  function flashTarget(target) {
    target.classList.remove("reader-bookmark-flash");
    void target.offsetWidth;
    target.classList.add("reader-bookmark-flash");

    setTimeout(() => {
      target.classList.remove("reader-bookmark-flash");
    }, 1800);
  }

  function showToast(message) {
    let toast = document.querySelector(".reader-progress-toast");

    if (!toast) {
      toast = document.createElement("div");
      toast.className = "reader-progress-toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("is-visible");

    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 1600);
  }

  function setActive() {
    document.body.classList.add("reader-tools-active");

    clearTimeout(activeTimer);
    activeTimer = setTimeout(() => {
      document.body.classList.remove("reader-tools-active");
    }, 2600);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
})();

;
document.addEventListener("DOMContentLoaded", function () {
  const chapterBody = document.querySelector(".chapter-body");
  if (!chapterBody) return;

  const sizes = [
    { key: "small", label: "小" },
    { key: "medium", label: "中" },
    { key: "large", label: "大" },
    { key: "xlarge", label: "特大" }
  ];

  const storageKey = "collage_reader_font_size";

  let stored = true;
  let saved = "medium";
  try { saved = localStorage.getItem(storageKey) || "medium"; } catch (error) { stored = false; }
  const storageHint = document.createElement("small");
  storageHint.className = "reader-storage-hint";
  storageHint.setAttribute("role", "status");
  function showStorageState() {
    storageHint.hidden = stored;
    storageHint.textContent = stored ? "" : "字号仅在本页保留。";
  }

  function applySize(sizeKey, persist = true) {
    const valid = sizes.some((item) => item.key === sizeKey);
    const finalSize = valid ? sizeKey : "medium";

    document.body.classList.remove(
      "reader-size-small",
      "reader-size-medium",
      "reader-size-large",
      "reader-size-xlarge"
    );

    document.body.classList.add("reader-size-" + finalSize);
    if (persist && stored) {
      try { localStorage.setItem(storageKey, finalSize); } catch (error) { stored = false; }
    }
    showStorageState();

    document.querySelectorAll(".reader-settings button").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.size === finalSize);
      button.setAttribute("aria-pressed", String(button.dataset.size === finalSize));
    });
  }

  const panel = document.createElement("div");
  panel.className = "reader-settings";
  panel.setAttribute("aria-label", "阅读字号设置");

  const label = document.createElement("span");
  label.textContent = "字号";
  panel.appendChild(label);

  sizes.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.dataset.size = item.key;

    button.addEventListener("click", function () {
      applySize(item.key);
    });

    panel.appendChild(button);
  });

  panel.appendChild(storageHint);
  document.body.appendChild(panel);
  applySize(saved, false);
});

;window.addEventListener('load',function(){
 if(navigator.connection && navigator.connection.saveData)return;
 document.querySelectorAll('head style[data-ca-start]').forEach(function(style){
  const link=document.createElement('link');
  link.rel='stylesheet';link.media='not all';link.fetchPriority='low';
  link.href=style.dataset.caStart;document.head.appendChild(link);
 });
},{once:true});
