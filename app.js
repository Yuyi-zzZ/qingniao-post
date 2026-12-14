"use strict";
const $ = selector => document.querySelector(selector);
const filled = value => typeof value === "string" && value.trim().length > 0;
const display = (value, fallback = "—") => filled(value) ? value.trim() : fallback;
const node = (tag, className, value) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (value !== undefined) el.textContent = value;
  return el;
};
const text = (selector, value) => { const el = $(selector); if (el) el.textContent = value; };
const pad = number => String(number).padStart(2, "0");
const topRoutes = ["home", "category-1", "category-2", "category-3", "category-4", "category-5", "policies", "about", "notes"];

function safeUrl(value, protocols = ["https:", "mailto:"]) {
  if (!filled(value)) return null;
  try { const url = new URL(value); return protocols.includes(url.protocol) ? url.href : null; } catch { return null; }
}
function localAsset(value, svg = false) {
  if (!filled(value)) return null;
  const asset = value.startsWith("./") ? value : "./" + value;
  const pattern = svg ? /^\.\/assets\/[a-zA-Z0-9_./-]+\.(svg|png|jpe?g|webp)$/i : /^\.\/assets\/[a-zA-Z0-9_./-]+\.(png|jpe?g|webp)$/i;
  return pattern.test(asset) && !asset.includes("..") ? asset : null;
}
function localImage(value) { return localAsset(value); }
function localSystemIcon(value) { return localAsset(value, true); }

function parseHash(hash, current = "home") {
  const raw = typeof hash === "string" ? hash.replace(/^#/, "") : "";
  const separator = raw.indexOf(":");
  let page = separator < 0 ? raw : raw.slice(0, separator);
  let target = separator < 0 ? "" : raw.slice(separator + 1);
  try { target = decodeURIComponent(target); } catch { target = ""; }
  if (!/^[a-z][a-z0-9-]*$/.test(target)) target = "";
  if (page === "main") page = current;
  if (page === "process" || page === "guide") { page = "policies"; target = ""; }
  if (page === "contact") { page = "about"; target = "contact"; }
  if (page === "services") page = "category-1";
  if (!topRoutes.includes(page)) { page = "home"; target = ""; }
  return { page, target, hash: "#" + page + (target ? ":" + target : "") };
}

function inlineText(parent, value) {
  const source = display(value, "").replace(/（#(?:policies:asking|about:contact)）/g, "");
  const references = /【如何提一个好问题】|【预约规则】|【关于我】|#(?:category-[1-5]|policies|about|notes|home)(?::[a-z][a-z0-9-]*)?/g;
  let previous = 0;
  for (const match of source.matchAll(references)) {
    parent.append(document.createTextNode(source.slice(previous, match.index)));
    const token = match[0], link = node("a", "inline-link", token);
    link.href = token === "【如何提一个好问题】" ? "#policies:asking" : token === "【预约规则】" ? "#policies" : token === "【关于我】" ? "#about:contact" : token;
    parent.append(link); previous = match.index + token.length;
  }
  parent.append(document.createTextNode(source.slice(previous)));
}
function paragraphs(parent, value, className = "") {
  for (const paragraph of display(value).split(/\n\s*\n/)) {
    const p = node("p", className); inlineText(p, paragraph); parent.append(p);
  }
}

let toastTimer;
function notify(message) {
  const toast = $("#toast"); toast.replaceChildren(); inlineText(toast, message);
  toast.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 4000);
}
async function copyText(value, source, button, status) {
  try {
    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(value); copied = true; } catch {}
    }
    if (!copied) {
      const selection = window.getSelection(), range = document.createRange();
      range.selectNodeContents(source); selection.removeAllRanges(); selection.addRange(range);
      try { copied = document.execCommand("copy"); } finally { selection.removeAllRanges(); button.focus(); }
    }
    if (!copied) throw new Error("copy unavailable");
    if (status) status.textContent = "✓ 问卷已复制，填好后请联系我。";
    else notify("账号已复制。");
  } catch {
    const message = "未能自动复制，请选中文字手动复制。";
    if (status) status.textContent = message;
    else notify(message);
  }
}

function renderHome(callouts) {
  const chart = $(".constellation"), stations = $(".stations");
  chart.replaceChildren();
  stations.querySelectorAll(".station").forEach(link => link.remove());
  for (const item of callouts) {
    if (!topRoutes.includes(item.target?.slice(1)) || item.target === "#home") continue;
    const id = item.target.slice(1);
    const primary = id.startsWith("category-");
    const link = node("a", primary ? "portal" : "station");
    link.href = item.target;
    if (primary) {
      link.dataset.seal = id.slice(-1);
      link.append(node("span", "", item.label));
      chart.append(link);
    } else {
      link.textContent = item.label;
      stations.insertBefore(link, stations.lastElementChild);
    }
  }
}

function setupFinder(services, categories) {
  const branches = [
    ["想知道接下来会怎样", "你想看多远？", [
      ["一周、一个月或下一季的趋势", "fortune"],
      ["一件事接下来会怎么发展", "tarot", "astro-dice"],
      ["事业、感情等某个领域的长期走向", "single-system"]
    ]],
    ["有件事拿不定主意", "你希望怎么聊这件事？", [
      ["只问一个具体问题，想听简短的解读", "astro-dice", "tarot"],
      ["想比较几个选择，弄清各自的影响", "tarot"],
      ["更想看现实细节或吉凶落点", "other-divination"],
      ["还说不清问题，想先聊聊", "talk"]
    ]],
    ["想和梦中的对方交流", "你希望以什么方式交流？", [
      ["像平时一样即时对话", "ordinary-message"],
      ["想聊更私密、情绪更强烈的话题", "special-message"],
      ["想收到一封可以反复读的信", "letters"],
      ["一起读书，看看对方的批注", "reading"]
    ]],
    ["想委托一件作品或仪式", "你想要什么？", [
      ["一件实体护符，搭配保护仪式", "snake-ring"],
      ["围绕某个愿望定制仪式", "rituals"],
      ["海报、价目表或其他平面设计", "graphic-design"]
    ]],
    ["还没想好，想先找个方向", "哪种情况更接近你的近况？", [
      ["心里有很多话，想有人陪我梳理", "talk"],
      ["没什么具体的事，想看看近期状态", "fortune"],
      ["同一类困惑反复出现，想深入了解", "single-system", "talk"]
    ]]
  ];
  const dialog = $("#finder"), title = $("#finder-title");
  const options = $(".finder-options"), actions = $(".finder-actions");
  function choice(parent, label, handler) {
    const button = node("button", "", label);
    button.onclick = handler;
    parent.append(button);
  }
  function render(branch, ids) {
    title.textContent = ids ? "适合你的业务" : branch ? branch[1] : "你想寻找什么？";
    options.replaceChildren();
    actions.replaceChildren();
    if (ids) {
      for (const id of ids) {
        const service = services.find(item => item.id === id);
        const category = categories.findIndex(item => item.id === service.category);
        const link = node("a", "finder-result");
        link.href = "#category-" + (category + 1) + ":" + id;
        link.append(node("strong", "", service.name + " ↗"), node("span", "", service.dictionary?.lead || service.summary));
        link.onclick = () => dialog.close();
        options.append(link);
      }
      choice(actions, "上一题", () => render(branch));
      choice(actions, "重新选择", () => render());
    } else if (branch) {
      for (const [label, ...matches] of branch[2]) choice(options, label, () => render(branch, matches));
      choice(actions, "上一题", () => render());
    } else {
      for (const item of branches) choice(options, item[0], () => render(item));
    }
    dialog.scrollTop = 0;
    title.focus({preventScroll:true});
  }
  $("#seek").onclick = () => { dialog.showModal(); document.dispatchEvent(new Event("finderchange")); render(); };
  dialog.addEventListener("close", () => document.dispatchEvent(new Event("finderchange")));
  $(".finder-close").onclick = () => dialog.close();
  window.addEventListener("hashchange", () => { if (dialog.open) dialog.close(); });
}

function showModule(body, id) {
  for (const panel of body.querySelectorAll(".detail-module")) panel.hidden = panel.id !== id;
  for (const button of body.querySelectorAll(".service-jump button")) {
    button.setAttribute("aria-expanded", String(button.getAttribute("aria-controls") === id));
  }
}

function moduleBlock(number, title) {
  const el = node("section", "detail-module"), heading = node("h4", "module-heading");
  heading.append(node("span", "mono", pad(number)), document.createTextNode(title));
  const body = node("div", "module-copy"); el.append(heading, body); return { el, body };
}
function renderService(service, index) {
  const article = node("article", "service-entry"); article.dataset.serviceId = service.id;
  const details = node("details", "service-disclosure"); details.id = service.id; details.open = true;
  const summary = node("summary", "service-row"), name = node("div", "service-name");
  name.append(node("h3", "", display(service.name)), node("p", "service-summary", display(service.dictionary?.lead, display(service.summary))));
  const facts = [filled(service.price) ? service.price + (/^[\d\s–~+]+$/.test(service.price) ? " 元" : "") : "", service.delivery, service.duration].filter(filled);
  if (facts.length) name.append(node("p", "service-facts", facts.join(" ｜ ")));
  if (filled(service.dictionary?.boundary)) name.append(node("p", "service-boundary", service.dictionary.boundary));
  const mark = node("span", "disclosure-mark"); mark.setAttribute("aria-hidden", "true");
  summary.append(node("span", "service-number mono", display(service.number, pad(index + 1))), name, node("span", "service-price", display(service.price)), mark);
  const body = node("div", "service-body"), quotation = moduleBlock(1, "报价明细"), rates = node("dl", "service-rates");
  quotation.el.id = service.id + "-rates";
  if (Array.isArray(service.dictionary?.comparison) && service.dictionary.comparison.length) {
    const table = node("table", "comparison-table"), head = node("thead"), headRow = node("tr"), tableBody = node("tbody");
    ["档位", "价格", "查看范围", "关注方向", "详细程度"].forEach(value => headRow.append(node("th", "", value)));
    head.append(headRow); table.append(head, tableBody);
    service.dictionary.comparison.forEach(entry => {
      const row = node("tr"); [entry.label, entry.price, entry.period, entry.focus, entry.detail].forEach(value => row.append(node("td", "", display(value)))); tableBody.append(row);
    });
    quotation.body.append(table);
    if (Array.isArray(service.dictionary.choose)) {
      const guide = node("ul", "choice-guide"); service.dictionary.choose.filter(filled).forEach(value => guide.append(node("li", "", value))); quotation.body.append(guide);
    }
  } else {
  for (const rate of Array.isArray(service.rates) && service.rates.length ? service.rates : [{ label: service.name, price: service.price }]) {
    const row = node("div", "rate-row"), label = node("dt", "", display(rate.label));
    if (filled(rate.note)) label.append(node("small", "", rate.note));
    row.append(label, node("dd", "", display(rate.price))); rates.append(row);
  }
  quotation.body.append(rates);
  }
  if (filled(service.badge) || filled(service.priceNote)) quotation.body.append(node("p", "meta", [service.badge, service.priceNote].filter(filled).join(" · ")));
  const intro = moduleBlock(2, "项目介绍"); intro.el.id = service.id + "-intro";
  if (filled(service.dictionary?.intro)) paragraphs(intro.body, service.dictionary.intro);
  else paragraphs(intro.body, service.summary);
  if (!filled(service.dictionary?.intro) && Array.isArray(service.includes) && service.includes.some(filled)) {
    const list = node("ul", "includes-list"); service.includes.filter(filled).forEach(value => { const li = node("li"); inlineText(li, value); list.append(li); }); intro.body.append(list);
  }
  if (service.id === "fortune") { const glossary = node("a", "inline-link", "查看名词说明"); glossary.href = "#category-1:glossary"; intro.body.append(glossary); }
  const suitable = moduleBlock(3, "适合人群"); suitable.el.id = service.id + "-suitable";
  if (Array.isArray(service.dictionary?.suitable) && service.dictionary.suitable.length) {
    const list = node("ul", "includes-list"); service.dictionary.suitable.forEach(value => list.append(node("li", "", value))); suitable.body.append(list);
  } else paragraphs(suitable.body, service.suitable);
  if (Array.isArray(service.dictionary?.notSuitable) && service.dictionary.notSuitable.length) {
    suitable.body.append(node("h5", "subheading", "不适合"));
    const list = node("ul", "includes-list"); service.dictionary.notSuitable.forEach(value => list.append(node("li", "", value))); suitable.body.append(list);
  }
  if (Array.isArray(service.dictionary?.related) && service.dictionary.related.length) {
    const cross = node("p", "cross-references"); cross.append(document.createTextNode("也可查看："));
    service.dictionary.related.forEach((entry, i) => { if (i) cross.append(document.createTextNode(" · ")); const link = node("a", "inline-link", entry.label); link.href = entry.target; cross.append(link); }); suitable.body.append(cross);
  }
  const questionnaire = moduleBlock(4, "专属需求问卷"), template = display(service.questionnaire?.template);
  questionnaire.el.id = service.id + "-questionnaire";
  if (filled(service.dictionary?.minimum)) questionnaire.body.append(node("p", "questionnaire-minimum", service.dictionary.minimum));
  const pre = node("pre", "questionnaire-template", template);
  const actions = node("div", "commission-actions"), status = node("p", "copy-status");
  status.setAttribute("role", "status");
  const copy = node("button", "", "复制委托问卷 ↗");
  copy.type = "button";
  copy.addEventListener("click", () => copyText(template, pre, copy, status));
  const rules = node("a", "", "查看预约规则"), contact = node("a", "", "前往联系方式 ↗");
  rules.href = "#policies";
  contact.href = "#about:contact";
  actions.append(copy, rules, contact);
  questionnaire.body.append(pre, actions, status);
  if (filled(service.questionnaire?.example)) {
    const example = node("details", "questionnaire-example");
    example.append(node("summary", "", "填写示例"), node("pre", "", service.questionnaire.example)); questionnaire.body.append(example);
  }
  const jump = node("nav", "service-jump"); jump.setAttribute("aria-label", display(service.name) + "页内目录");
  for (const [label, panel] of [["报价与档位", quotation.el], ["项目介绍", intro.el], ["适合与否", suitable.el], ["委托问卷", questionnaire.el]]) {
    panel.hidden = true;
    const button = node("button", "", label);
    button.type = "button";
    button.setAttribute("aria-controls", panel.id);
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      showModule(body, panel.hidden ? panel.id : null);
      const page = article.closest(".catalog-group").id;
      history.replaceState(null, "", "#" + page + ":" + (panel.hidden ? service.id : panel.id));
    });
    jump.append(button);
  }
  body.append(jump, quotation.el, intro.el, suitable.el, questionnaire.el); details.append(summary, body); article.append(details); return article;
}

function renderSystems(systems) {
  const section = node("section", "systems-index"); section.append(node("h2", "", "十个命理体系"));
  const list = node("ol", "systems-grid");
  systems.forEach((system, index) => {
    const item = node("li", "system-option"), slot = node("span", "system-icon-slot");
    slot.dataset.psSlot = "system-icon-" + pad(index + 1);
    const source = localSystemIcon(system.icon);
    if (source) {
      const icon = node("img", "system-icon"); icon.alt = display(system.name, ""); icon.width = 64; icon.height = 64; icon.loading = "lazy"; icon.decoding = "async";
      icon.addEventListener("error", () => { icon.remove(); slot.classList.add("asset-empty"); }, { once: true }); icon.src = source; slot.append(icon);
    } else slot.classList.add("asset-empty");
    const copy = node("div", "system-copy"), heading = node("div", "system-heading");
    heading.append(node("span", "system-number mono", display(system.number, pad(index + 1))), node("h3", "", display(system.name)));
    copy.append(heading, node("p", "", display(system.text))); item.append(slot, copy); list.append(item);
  });
  section.append(list); return section;
}
function renderPortfolio(items) {
  const section = node("section", "portfolio-section"); section.append(node("h2", "", "作品例图"));
  const grid = node("div", "portfolio-grid");
  items.forEach((item, index) => {
    const fig = node("figure", "portfolio-figure"), art = node("div", "portfolio-art portfolio-art-" + (index + 1)), caption = node("figcaption");
    art.dataset.psSlot = "portfolio-" + (index + 1);
    const source = localSystemIcon(item.image);
    const placeholder = () => {
      art.replaceChildren(node("span", "portfolio-orbit"), node("span", "portfolio-cut"), node("span", "halftone"), node("span", "figure-number mono", pad(index + 1)));
      art.setAttribute("aria-hidden", "true");
      caption.replaceChildren(node("span", "mono", display(item.fig, "FIG." + pad(index + 1))), node("span", "", "作品图待上传"));
    };
    if (source) {
      const image = node("img", "portfolio-image"); image.alt = display(item.alt, ""); image.loading = "lazy"; image.decoding = "async";
      image.addEventListener("error", placeholder, { once: true }); image.src = source; art.append(image);
      caption.append(node("span", "mono", display(item.fig, "FIG." + pad(index + 1))));
      if (filled(item.caption)) caption.append(node("span", "", item.caption));
    } else placeholder();
    fig.append(art, caption); grid.append(fig);
  });
  section.append(grid); return section;
}

function renderGlossary() {
  const section = node("section", "glossary-index"); section.id = "glossary";
  section.append(node("h2", "", "名词说明"));
  const entries = [
    ["四季牌阵", "在二分二至时查看下一季度的运势与课题。"],
    ["二分二至", "春分、夏至、秋分与冬至。"],
    ["裸看", "不提供近期背景，直接查看运势。"],
    ["语音条", "以录制的语音消息交付解读。"]
  ];
  const list = node("dl", "glossary-list"); entries.forEach(([term, definition]) => { const item = node("div", "glossary-entry"); item.append(node("dt", "", term), node("dd", "", definition)); list.append(item); });
  section.append(list); return section;
}
function renderCatalog(services, categories, portfolio) {
  const list = $("#service-list"), navigation = $("#business-navigation"); list.replaceChildren(); navigation.replaceChildren();
  categories.forEach((category, index) => {
    const entries = services.filter(service => service.category === category.id);
    const group = node("section", "catalog-group"); group.id = "category-" + (index + 1); group.dataset.label = category.name;
    const number = display(category.number, pad(index + 1)), link = node("a"); link.href = "#" + group.id;
    link.append(document.createTextNode(category.name)); navigation.append(link);
    const heading = node("header", "section-heading catalog-heading"), title = node("h1");
    title.append(node("span", "section-number mono", number), document.createTextNode(category.name)); heading.append(title); group.append(heading);
    const toc = node("nav", "catalog-toc"); toc.setAttribute("aria-label", category.name + "服务索引");
    entries.forEach((service, serviceIndex) => { const anchor = node("a", "", pad(serviceIndex + 1) + " " + display(service.name)); anchor.href = "#" + group.id + ":" + service.id; toc.append(anchor); }); group.append(toc);
    entries.forEach((service, serviceIndex) => group.append(renderService(service, serviceIndex)));
    if (index === 0) group.append(renderGlossary());
    const systems = entries.flatMap(service => Array.isArray(service.systems) ? service.systems : []);
    if (systems.length) group.append(renderSystems(systems));
    if (category.id === "design") group.append(renderPortfolio(portfolio));
    list.append(group);
  });
}

function numberedHeading(number, title) {
  const heading = node("h2");
  heading.append(node("span", "mono", pad(number)), document.createTextNode(display(title).replace(/^\d+\s*/, ""))); return heading;
}
function contractRow(number, label, value) {
  const row = node("div", "contract-row"), copy = node("div", "contract-copy");
  row.append(numberedHeading(number, label)); paragraphs(copy, value); row.append(copy); return row;
}
function renderAskingGuide(guide) {
  const details = node("details", "asking-guide"); details.id = "asking";
  const summary = node("summary", "asking-summary"), intro = node("div", "contract-copy"), mark = node("span", "disclosure-mark");
  mark.setAttribute("aria-hidden", "true"); paragraphs(intro, guide.intro); summary.append(numberedHeading(3, guide.title), intro, mark);
  const body = node("div", "asking-body");
  for (const section of guide.sections || []) {
    body.append(node("h3", "", display(section.heading)));
    const list = node("ul");
    for (const value of section.items || []) { const item = node("li"); inlineText(item, value); list.append(item); }
    body.append(list);
  }
  if (Array.isArray(guide.examples) && guide.examples.length) {
    body.append(node("h3", "", "问法改造示例"));
    guide.examples.forEach(example => {
      const pair = node("dl", "asking-example"), before = node("dd"), after = node("dd");
      inlineText(before, example.bad); inlineText(after, example.good);
      pair.append(node("dt", "", "原问法"), before, node("dt", "", "改写"), after); body.append(pair);
    });
  }
  details.append(summary, body); return details;
}
function renderPolicies(policies, guide) {
  const list = $("#policy-list"); list.replaceChildren();
  const order = [["boundary", "服务边界与免责声明"], ["booking", "委托流程与排期"], ["asking", ""], ["refund", "取消与退款"], ["revision", "补充提问与修改"], ["privacy", "隐私与资料使用"]];
  order.forEach(([key, fallback], index) => {
    if (key === "asking") { if (guide) list.append(renderAskingGuide(guide)); return; }
    const policy = policies[key], row = contractRow(index + 1, typeof policy === "object" ? policy?.title : fallback, typeof policy === "object" ? policy?.body : policy);
    row.id = "policy-" + key; list.append(row);
  });
}
function renderAbout(about, categories) {
  const list = $("#about-list");
  list.replaceChildren(contractRow(1, "称呼", about.name), contractRow(2, "个人介绍", about.text), contractRow(3, "业务范围", categories.map(category => category.name).join(" / ")));
}
function renderContacts(contacts) {
  const list = $("#contact-list"); list.replaceChildren();
  for (const contact of contacts) {
    if (!contact || typeof contact !== "object") continue;
    const url = safeUrl(contact.url), image = localImage(contact.qrImage);
    if (!filled(contact.value) && !url && !image) continue;
    const item = node("div", "contact-item"); item.append(node("span", "meta", display(contact.label, "联系方式")));
    if (filled(contact.value)) {
      const value = node("strong", "contact-value", contact.value), copy = node("button", "text-button", "复制账号"); copy.type = "button";
      copy.addEventListener("click", () => copyText(contact.value, value, copy)); item.append(value, copy);
    }
    if (url) {
      const link = node("a", "text-link", display(contact.linkLabel, "打开联系平台")); link.href = url;
      if (url.startsWith("https:")) { link.target = "_blank"; link.rel = "noopener noreferrer"; } item.append(link);
    }
    if (image) {
      const qr = node("img", "contact-qr"); qr.alt = display(contact.label, "联系") + "二维码"; qr.loading = "lazy";
      qr.addEventListener("error", () => qr.remove(), { once: true }); qr.src = image; item.append(qr);
    }
    list.append(item);
  }
  if (!list.children.length) list.append(node("p", "pending", "联络渠道整理中"));
}
function renderNotes(notes) {
  const list = $("#notes-list"); list.replaceChildren();
  const published = notes.filter(note => note && note.draft !== true);
  if (!published.length) { list.append(node("p", "pending", "暂无随笔")); return; }
  published.forEach((note, index) => {
    const item = node("details", "note-entry"), summary = node("summary"), copy = node("div"), mark = node("span", "disclosure-mark");
    copy.append(node("h2", "", display(note.title))); if (filled(note.date)) copy.append(node("span", "meta", note.date));
    mark.setAttribute("aria-hidden", "true"); summary.append(node("span", "mono", display(note.number, pad(index + 1))), copy, mark);
    const body = node("div", "note-body"); paragraphs(body, note.body);
    for (const entry of Array.isArray(note.images) ? note.images : []) {
      const source = localImage(typeof entry === "string" ? entry : entry.src);
      if (!source) continue;
      const image = node("img", "note-image"); image.alt = typeof entry === "object" ? display(entry.alt, "") : ""; image.loading = "lazy";
      image.addEventListener("error", () => image.remove(), { once: true }); image.src = source; body.append(image);
    }
    item.append(summary, body); list.append(item);
  });
}

function initializeViews() {
  const panels = [...document.querySelectorAll("#main > section")], groups = [...document.querySelectorAll(".catalog-group")];
  const routes = [{ id: "home", label: "首页", panel: $("#home") }, ...groups.map(group => ({ id: group.id, label: group.dataset.label, panel: $("#services"), group })), ...[["policies", "预约规则"], ["about", "关于我"], ["notes", "碎碎念"]].map(([id, label]) => ({ id, label, panel: $("#" + id) }))];
  const select = $("#section-select"); select.replaceChildren();
  routes.forEach(route => { const option = node("option", "", route.label); option.value = route.id; select.append(option); }); const contactOption = node("option", "", "联系方式");
  contactOption.value = "about:contact";
  select.append(contactOption);
  select.disabled = false;
  const baseTitle = document.title, motion = matchMedia("(prefers-reduced-motion: reduce)"); let current = "home", navigationEpoch = 0;
  function activate() {
    const parsed = parseHash(location.hash, current), route = routes.find(route => route.id === parsed.page) || routes[0], epoch = ++navigationEpoch;
    if (location.hash !== parsed.hash) history.replaceState(null, "", parsed.hash);
    panels.forEach(panel => { panel.hidden = panel !== route.panel; }); groups.forEach(group => { group.hidden = group !== route.group; });
    document.querySelectorAll(".sidebar-navigation a").forEach(link => { if (link.hash === "#" + route.id) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current"); });
    current = route.id; select.value = parsed.hash === "#about:contact" ? contactOption.value : current; document.body.dataset.view = current;
    document.title = current === "home" ? baseTitle : route.label + " · " + baseTitle;
    const target = parsed.target ? document.getElementById(parsed.target) : null, scope = route.group || route.panel;
    if (target && scope.contains(target)) {
      if (target.matches(".detail-module")) {
        target.closest("details").open = true;
        showModule(target.parentElement, target.id);
      }
      if (target instanceof HTMLDetailsElement) target.open = true;
      requestAnimationFrame(() => {
        if (epoch !== navigationEpoch) return;
        target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true });
        (target.matches(".detail-module") ? target.parentElement : target).scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "start" });
      });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      if (!document.body.classList.contains("loading-entrance")) $("#main").focus({ preventScroll: true });
    }
    document.dispatchEvent(new Event("viewchange"));
  }
  select.addEventListener("change", () => { location.hash = select.value; }); window.addEventListener("hashchange", activate); activate();
}
async function init() {
  try {
    const response = await fetch("./content.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("content unavailable");
    const data = await response.json();
    if (!data?.site || !Array.isArray(data.services) || !Array.isArray(data.contacts) || !Array.isArray(data.categories)) throw new Error("invalid content");
    const siteName = display(data.site.name, "青鸟邮局");
    text("#site-name", siteName); text("#brand-name", siteName); text(".mobile-brand-name", siteName); document.title = siteName;
    renderHome(Array.isArray(data.home?.callouts) ? data.home.callouts : []);
    renderCatalog(data.services, data.categories, Array.isArray(data.portfolio) ? data.portfolio : []);
    setupFinder(data.services, data.categories);
    renderPolicies(data.policies || {}, data.askingGuide); renderAbout(data.about || {}, data.categories);
    renderContacts(data.contacts); renderNotes(Array.isArray(data.notes) ? data.notes : []);
    if (data.ready === true && data.contacts.some(contact => contact && (filled(contact.value) || safeUrl(contact.url) || localImage(contact.qrImage)))) $("#robots").content = "index,follow";
    initializeViews();
  } catch {
    document.body.classList.add("load-error"); text("#load-error", "内容加载失败，请刷新重试。"); $("#load-error").hidden = false;
    $("#business-navigation").replaceChildren(); $("#service-list").replaceChildren(node("p", "pending", "服务资料暂时无法加载。"));
    $("#contact-list").replaceChildren(node("p", "pending", "联系方式暂时无法加载。")); initializeViews();
  }
  document.dispatchEvent(new Event("contentready"));
}
init();
