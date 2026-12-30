/* BriefReady analyzer. Pure and rule-based: every Confirmed or Unclear point carries
   the exact characters it came from, so nothing in the review can be invented. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BriefReady = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Core decisions every brief needs, in the order a client should settle them.
  const FIELDS = [
    ['deliverable', 'Main deliverable', 'What exactly should be delivered (for example a website, an app or a logo)?'],
    ['deadline', 'Deadline', 'What exact date does this need to be finished by, and is that date fixed?'],
    ['features', 'Features', 'What must a visitor or user be able to do? Please list the must-have features.'],
    ['pages', 'Pages', 'How many pages or screens are needed, and what are they called?'],
    ['content', 'Content and responsibilities', 'Who will provide the text, images and logo, and by when?'],
    ['done', 'Definition of done', 'How will we agree the work is finished, and who gives the final approval?'],
    ['budget', 'Budget', 'What budget or price range has been set for this work?'],
    ['audience', 'Audience', 'Who will mainly use this, and what do they need from it?'],
    ['constraints', 'Constraints', 'Are there any tools, brand rules or technical limits we must follow?']
  ].map(([id, title, question]) => ({ id, title, question }));

  const NUM = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a|an)';
  const COUNT = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)';
  const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const DAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day';
  const MONEY = '(?:(?:₹|\\$|€|£|rs\\.?\\s?|inr\\s?|usd\\s?|eur\\s?|gbp\\s?)\\d[\\d,]*(?:\\.\\d+)?\\s?(?:k|lakhs?)?\\b|\\b\\d[\\d,]*(?:\\.\\d+)?\\s?(?:k\\s)?(?:rupees|dollars|euros|pounds|lakhs?|inr|usd|eur|gbp)\\b)';

  // [field, label (null = use the wording itself), pattern, reason it is unclear even when stated plainly]
  const RULES = [
    ['deliverable', null, /\b(?:(?:mobile|web|android|ios|iphone|desktop)\s+app(?:lication)?|landing page|online (?:store|shop)|e-?commerce (?:site|website|store)|portfolio(?: (?:site|website))?|web ?site|web ?page|dashboard|web portal|portal|logo|brochure|chatbot|app|site)\b/gi],
    ['pages', null, new RegExp(`\\b${COUNT}(?:\\s?(?:-|–|to|or)\\s?${COUNT})?[\\s-](?:pages?|screens?)\\b`, 'gi')],
    ['pages', null, /\b(?:home|about(?: us)?|contact(?: us)?|services|pricing|products?|gallery|menu|faq|team|testimonials|careers|privacy policy)(?:\s*(?:,\s*and|,\s*&|,|and|&)\s*(?:home|about(?: us)?|contact(?: us)?|services|pricing|products?|gallery|menu|faq|blog|team|testimonials|careers|privacy policy))*\s+(?:page|pages|screens?)\b/gi],
    ['pages', null, /(?<=\bpages?\s?(?::|-|–|are|should be|will be|called|named)\s?)[a-z][a-z ,&]+(?=[.;\n]|$)/gi],
    ['features', 'Contact form', /\b(?:contact|enquiry|inquiry|feedback) form\b/gi],
    ['features', 'Online booking', /\b(?:(?:online |table |appointment )?(?:bookings?|reservations?)(?: (?:form|system|calendar))?|book (?:a |an )?(?:table|appointment|class|slot|room|session)s?(?: online)?|appointment scheduling)\b/gi],
    ['features', 'User accounts or login', /\b(?:log ?ins?|log in|sign ?ups?|sign up|sign in|user accounts?|user registration|member(?:s'|'s)? area)\b/gi],
    ['features', 'Payments', /\b(?:online payments?|payments?|pay online|checkout|razorpay|stripe|paypal|upi)\b/gi],
    ['features', 'Shopping cart', /\b(?:shopping )?cart\b/gi],
    ['features', 'Search', /\bsearch(?: (?:bar|function|box|feature))?\b(?! engine)/gi],
    ['features', 'Blog', /\b(?:blog|news section)\b/gi],
    ['features', 'Photo gallery', /\b(?:photo|image|picture|project)s? gallery\b|\bgallery\b(?!\s+pages?)/gi],
    ['features', 'Map or directions', /\b(?:google maps?|location map|directions)\b/gi],
    ['features', 'Admin panel', /\b(?:admin (?:panel|area|dashboard)|cms|content management system)\b/gi],
    ['features', 'Notifications', /\b(?:push |email |sms |whatsapp )?(?:notifications?|reminders?)\b/gi],
    ['features', 'Chat', /\b(?:live chat|whatsapp (?:button|chat|link)|chat (?:feature|support|widget))\b/gi],
    ['features', 'Newsletter sign-up', /\b(?:newsletter|mailing list)\b/gi],
    ['features', 'Customer reviews', /\b(?:customer |user )?(?:reviews|ratings)\b/gi],
    ['features', 'Order tracking', /\b(?:order tracking|track (?:their |my |the )?orders?)\b/gi],
    ['features', 'File upload', /\b(?:file uploads?|upload (?:files?|photos?|images?|documents?|resumes?))\b/gi],
    ['features', 'Social media links', /\b(?:social media (?:links|icons|feed)|instagram feed|links? to (?:our )?(?:instagram|facebook))\b/gi],
    ['features', 'Reports or analytics', /\b(?:analytics|sales reports?|reports)\b/gi],
    ['deadline', null, new RegExp(`\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}|${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?)\\b(?:,?\\s+\\d{4}\\b)?|\\b\\d{4}-\\d{2}-\\d{2}\\b`, 'gi')],
    ['deadline', null, /\b\d{1,2}[/.]\d{1,2}[/.]\d{2,4}\b/g, 'The day and month could be read in either order.'],
    ['deadline', null, new RegExp(`\\b(?:(?:by|before|on)\\s+)?(?:(?:this|next|coming)\\s+(?:week|month|${DAY})|(?:the\\s+)?end of (?:the |this |next )?(?:week|month|year|${MONTH})|${DAY}|tomorrow|tonight|(?:by|before|in)\\s+${MONTH}(?!\\s+\\d))\\b`, 'gi'), 'This needs an exact calendar date.'],
    ['deadline', null, new RegExp(`\\b(?:in|within)\\s+(?:the next\\s+)?${NUM}(?:\\s?(?:-|–|to|or)\\s?${NUM})?\\s+(?:days?|weeks?|months?)\\b`, 'gi'), 'The start date is not stated, so the end date is not known.'],
    ['deadline', null, /\b(?:asap|as soon as possible|quick(?:ly)?|fast|soon|urgent(?:ly)?|immediately)\b(?!\s*(?:-|\s)?(?:loading|load))/gi, 'This is a sense of urgency, not a date.'],
    ['budget', null, new RegExp(`${MONEY}(?:\\s?(?:-|–|to)\\s?${MONEY})?`, 'gi')],
    ['budget', null, /\b(?:cheap(?:ly)?|affordable|low[- ]budget|small budget|tight budget|limited budget|reasonable price|low[- ]cost)\b/gi, 'No amount is given.'],
    ['content', null, /\b(?:we|i|you|the (?:client|designer|developer|team|agency)|our (?:team|designer|photographer|writer)|my (?:team|designer|partner))(?:\s+(?:will|can|shall|should|must|are going to)|(?:'|’)ll)\s+(?:also\s+)?(?:provide|supply|send|write|share|give|prepare|create|handle|take care of|upload|design|host|maintain)\b[^.;!?\n]*/gi],
    ['content', null, /\b(?:text|content|photos|images|copy|logo)[^.;!?\n]{0,30}\b(?:will be|is|are)\s+(?:provided|supplied|written|sent|ready)\b[^.;!?\n]*/gi],
    ['done', null, /\b(?:(?:it is|it's|project is|work is|we(?:'ll| will) consider it)\s+(?:done|finished|complete)\s+(?:when|once|if)|(?:final )?(?:approval|sign[- ]off)\s+(?:by|from|is given)|acceptance criteria|must be approved by)\b[^.;!?\n]*/gi],
    ['audience', null, /\b(?:aimed at|targeted at|target audience is|target(?:ing)? (?=\w+)|audience is|users are|customers are|visitors are|used by|intended for|designed for)\s*[^.;,!?\n]+/gi],
    ['audience', null, /\bfor\s+(?:our\s+)?(?:young |new |local |existing |busy |small )?(?:customers|students|parents|teachers|freelancers|tourists|families|patients|members|clients|children|kids|teenagers|professionals|shoppers|employees|staff|small businesses)\b/gi],
    ['constraints', null, /\b(?:wordpress|shopify|wix|squarespace|webflow|react|next\.?js|flutter|laravel|django|figma)\b/gi],
    ['constraints', null, /\b(?:mobile[- ](?:friendly|responsive|first)|responsive|work(?:s)? on (?:mobiles?|phones?|tablets?)(?: and (?:mobiles?|phones?|tablets?|desktops?|laptops?))?|wcag(?: [\d.]+)?(?: aa?a?)?|gdpr|screen readers?)\b/gi],
    ['constraints', null, /\b(?:in|both)\s+(?:english|hindi|kannada|tamil|telugu|marathi|bengali|spanish|french|german|arabic)(?:\s*(?:,|and|&)\s*(?:english|hindi|kannada|tamil|telugu|marathi|bengali|spanish|french|german|arabic))*\b/gi],
    ['constraints', null, /\b(?:must (?:use|match|follow|keep|work with)|(?:use|using|match|follow) our (?:existing |current )?(?:brand|colou?rs|logo|domain|hosting|fonts?))\b[^.;,!?\n]*/gi]
  ];

  const VAGUE = {
    modern: 'look', simple: 'scope', clean: 'look', nice: 'look', beautiful: 'look', professional: 'look', sleek: 'look',
    attractive: 'look', stylish: 'look', elegant: 'look', minimal: 'look', cool: 'look', 'eye-catching': 'look', premium: 'look',
    'user-friendly': 'ease of use', 'easy to use': 'ease of use', intuitive: 'ease of use', basic: 'scope', standard: 'scope',
    'the usual': 'scope', etc: 'scope', 'and so on': 'scope', 'some pages': 'scope', 'a few pages': 'scope', 'several pages': 'scope',
    'few features': 'scope', robust: 'quality', 'high quality': 'quality', 'high-quality': 'quality', scalable: 'quality', good: 'quality',
    flexible: 'scope', innovative: 'scope', smart: 'scope'
  };
  const VAGUE_RE = new RegExp('\\b(?:' + Object.keys(VAGUE).sort((a, b) => b.length - a.length).join('|') + ')\\b', 'gi');

  const RESET = /\b(?:but|however|just|(?:we|i|it|you|they|users?|customers?|visitors?)\s+(?:do\s+|also\s+|really\s+|definitely\s+)*(?:need|want|must|should|require)s?|must have)\b/i;
  const NEG = /\b(?:no(?! later| more than| doubt)|not(?! only| just| sure| certain| decided)|without|(?:don['’]?t|do not|doesn['’]?t|does not|won['’]?t|will not)\s+(?:need|want|require|include|have|add|be needing)|exclud(?:e|es|ing)|skip|avoid)\b/gi;
  const HEDGE_PRE = /\b(?:maybe|perhaps|possibly|might|may(?=\s+(?:want|need|add|be|also|have|include))|could|ideally|not sure|unsure|not certain|not decided|undecided|thinking (?:of|about)|considering|something like|similar to|around|about(?=\s+[\d₹$€£])|roughly|approximately|approx|competitors?|(?:current|existing|old) (?:site|website|app)|later|eventually|optional(?:ly)?)\b/gi;
  const HEDGE_POST = /\b(?:would be (?:nice|great|good|a bonus)|if possible|if there(?:'|’)?s time|if time allows|is optional|or so|not sure|not decided|to be decided|tbd|later on|in (?:the )?future|(?:in )?phase (?:2|two))\b/gi;

  const last = (re, s) => { let m, r = null; re.lastIndex = 0; while ((m = re.exec(s))) r = m; return r; };

  function segmentAt(text, start, end) {
    let a = start, b = end;
    const stop = i => /[\n;!?]/.test(text[i]) || (text[i] === '.' && !/\w/.test(text[i + 1] || ' '));
    while (a > 0 && !stop(a - 1)) a--;
    while (b < text.length && !stop(b)) b++;
    return { a, b, question: text[b] === '?' };
  }

  // How the words around a match change its meaning.
  function context(text, start, end, field) {
    const s = segmentAt(text, start, end);
    const before = text.slice(s.a, start), after = text.slice(end, s.b);
    if (s.question) return { status: 'unclear', note: 'This is asked as a question, not stated as a requirement.' };
    const hedge = last(HEDGE_PRE, before);
    if (hedge && !RESET.test(before.slice(hedge.index + hedge[0].length)))
      return { status: 'unclear', note: `The request says “${hedge[0]}”, so this is not settled.` };
    HEDGE_POST.lastIndex = 0;
    const post = HEDGE_POST.exec(after);
    if (post && !RESET.test(after.slice(0, post.index)) && !/,\s*(?:and|maybe)?/i.test(after.slice(0, post.index + post[0].length)))
      return { status: 'unclear', note: `The request says “${post[0]}”, so this is not settled.` };
    if (['features', 'constraints', 'deliverable', 'pages'].includes(field)) {
      const neg = last(NEG, before);
      if (neg) {
        const between = before.slice(neg.index + neg[0].length);
        if (!RESET.test(between)) return between.includes(',')
          ? { status: 'unclear', note: 'This follows a “no” or “not”, so it may be excluded.' }
          : { status: 'confirmed', excluded: true, from: s.a + neg.index };
      }
      if (/^\s*(?:is|are)\s+not\s+(?:needed|required|necessary)/i.test(after)) return { status: 'confirmed', excluded: true, to: end + after.match(/^\s*(?:is|are)\s+not\s+\w+/i)[0].length };
      if (/^\s*or\s+(?:an?\s+)?\w+/i.test(after) && field !== 'features') return { status: 'unclear', note: 'The request offers a choice here.' };
    }
    return { status: 'confirmed' };
  }

  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const norm = s => s.toLowerCase().replace(/\s+/g, ' ').trim();

  function analyze(input) {
    const text = String(input || '');
    const items = [];
    if (text.trim()) {
      for (const [field, label, re, unclear] of RULES) {
        re.lastIndex = 0;
        for (const m of text.matchAll(re)) {
          let quote = m[0].replace(/\s+$/, '');
          if (!quote) continue;
          let start = m.index, end = start + quote.length;
          const c = context(text, start, end, field);
          if (c.from !== undefined) start = c.from;
          if (c.to !== undefined) end = c.to;
          quote = text.slice(start, end);
          let status = c.status, note = c.note || '';
          if (unclear && status === 'confirmed') { status = 'unclear'; note = unclear; }
          if (field === 'deadline' && status === 'confirmed' && !/\d{4}/.test(quote)) note = 'No year is stated.';
          if (field === 'pages' && status === 'confirmed' && /\d\s?(?:-|–|to|or)\s?\d|\bor\b/i.test(quote)) { status = 'unclear'; note = 'This is a range, not a fixed number.'; }
          if (field === 'content' && /\b(?:can|should)\b/i.test(quote) && status === 'confirmed') { status = 'unclear'; note = 'This is an offer or suggestion, not a commitment.'; }
          items.push({ field, label: label || cap(m[0].trim()), status, note, excluded: !!c.excluded, start, end, quote });
        }
      }
      for (const m of text.matchAll(VAGUE_RE)) {
        const kind = VAGUE[m[0].toLowerCase()];
        items.push({ field: 'wording', label: `“${m[0]}”`, kind, status: 'unclear', excluded: false, start: m.index, end: m.index + m[0].length, quote: m[0],
          note: `People read this word differently. It does not define the ${kind}.` });
      }
    }

    // Drop matches sitting inside a longer match for the same field, and repeats.
    let kept = items.filter((x, i) => !items.some((y, j) => i !== j && x.field === y.field && y.start <= x.start && y.end >= x.end &&
      (y.end - y.start > x.end - x.start || j < i) && (x.field !== 'features' || x.label === y.label)));
    // A page called “Gallery” is a page, not also a gallery feature.
    kept = kept.filter(x => x.field !== 'features' || !kept.some(y => y.field === 'pages' && y.start <= x.start && y.end >= x.end));
    const seen = new Map();
    kept.sort((a, b) => a.start - b.start);
    kept = kept.filter(x => {
      const k = [x.field, norm(x.label), x.status, x.excluded].join('|');
      if (seen.has(k)) return false;
      seen.set(k, x); return true;
    });

    const conflict = (list, note) => list.forEach(x => { x.status = 'unclear'; x.note = note; x.conflict = true; });
    for (const [f, note] of [['deadline', 'More than one date is given. Which one is the final deadline?'], ['budget', 'More than one amount is given. Which one applies?']]) {
      const c = kept.filter(x => x.field === f && x.status === 'confirmed');
      if (c.length > 1) conflict(c, note);
    }
    const counts = kept.filter(x => x.field === 'pages' && x.status === 'confirmed' && new RegExp(`^${COUNT}[\\s-]`, 'i').test(x.quote));
    if (counts.length > 1) conflict(counts, 'Different page counts are given.');
    for (const x of kept.filter(x => x.excluded)) {
      const y = kept.find(z => z !== x && !z.excluded && z.field === x.field && norm(z.label) === norm(x.label));
      if (y) { conflict([x, y], 'The request both asks for this and rules it out.'); x.excluded = false; }
    }

    if (text.trim()) for (const f of FIELDS)
      if (!kept.some(x => x.field === f.id && !x.excluded))
        kept.push({ field: f.id, label: f.title, status: 'missing', note: 'The request does not say.', excluded: false, start: -1, end: -1, quote: '' });

    const used = {};
    for (const x of kept) {
      const base = `${x.field}:${norm(x.label)}:${x.status}`;
      used[base] = (used[base] || 0) + 1;
      x.id = used[base] > 1 ? `${base}:${used[base]}` : base;
    }
    return { text, items: kept };
  }

  // An answer only settles a point if it is not itself undecided or vague.
  function answerProblem(answer, field) {
    const a = String(answer || '').trim();
    if (!a) return 'Type or paste the client’s answer first.';
    if (/\b(?:maybe|perhaps|not sure|unsure|tbd|tbc|to be (?:confirmed|decided)|don['’]?t know|possibly|might|whatever|up to you)\b/i.test(a)) return 'This answer is still undecided, so the point stays open.';
    if (field === 'deadline' && !/\d/.test(a)) return 'Please add an exact date. This point stays open until then.';
    if (field === 'budget' && !/\d/.test(a)) return 'Please add an amount. This point stays open until then.';
    VAGUE_RE.lastIndex = 0;
    const v = VAGUE_RE.exec(a);
    if (v && a.split(/\s+/).length < 5) return `“${v[0]}” is still vague, so the point stays open.`;
    return '';
  }

  const isOpen = (x, answers) => x.status !== 'confirmed' && !answers[x.id];
  const TBC = 'To be confirmed';

  function buildBrief(result, answers = {}) {
    if (!result.text.trim()) return [];
    const sections = FIELDS.map(f => {
      const list = result.items.filter(x => x.field === f.id && !x.excluded);
      const lines = [];
      list.forEach(x => {
        if (x.status === 'confirmed') lines.push(`- ${x.label}`);
        else if (answers[x.id]) lines.push(`- ${x.status === 'missing' ? '' : x.label + ': '}${answers[x.id]} (client answer)`);
      });
      const open = list.filter(x => isOpen(x, answers));
      open.forEach(x => lines.push(x.status === 'missing' ? `- ${TBC}` : `- ${TBC}: “${x.quote}”`));
      return { id: f.id, title: f.title, text: [...new Set(lines)].join('\n') };
    });
    const out = result.items.filter(x => x.excluded).map(x => `- ${x.label}`);
    if (out.length) sections.push({ id: 'excluded', title: 'Out of scope', text: out.join('\n') });
    const words = result.items.filter(x => x.field === 'wording');
    if (words.length) sections.push({ id: 'wording', title: 'Wording to define', text: words.map(x => answers[x.id] ? `- ${x.label}: ${answers[x.id]} (client answer)` : `- ${TBC}: ${x.label}`).join('\n') });
    return sections;
  }

  function buildChecklist(result, answers = {}) {
    const lines = [];
    for (const f of ['deliverable', 'pages', 'features', 'constraints', 'content'])
      for (const x of result.items.filter(x => x.field === f && !x.excluded)) {
        if (x.status === 'confirmed') lines.push(`[ ] ${x.label}`);
        else if (answers[x.id]) lines.push(`[ ] ${x.status === 'missing' ? '' : x.label + ': '}${answers[x.id]}`);
      }
    return [...new Set(lines)].join('\n') || (result.text.trim() ? 'Nothing is confirmed yet. Send the questions first.' : '');
  }

  function buildQuestions(result, answers = {}, max = 7) {
    const qs = [];
    const join = l => l.map(x => `“${x.quote}”`).join(' and ');
    for (const f of FIELDS) {
      const open = result.items.filter(x => x.field === f.id && isOpen(x, answers));
      if (!open.length) continue;
      if (open.some(x => x.status === 'missing')) qs.push(f.question);
      else if (open.some(x => x.conflict)) qs.push(`You mentioned ${join(open)}. Which one is correct?`);
      else if (f.id === 'features') qs.push(`Should these be included in this project: ${open.map(x => x.label.toLowerCase()).join(', ')}?`);
      else qs.push(`You wrote ${join(open)}. ${f.question}`);
    }
    const words = result.items.filter(x => x.field === 'wording' && isOpen(x, answers));
    const look = words.filter(x => x.kind === 'look'), rest = words.filter(x => x.kind !== 'look');
    const extra = [];
    if (look.length) extra.push(`What does ${join(look)} look like to you? Two or three example links would help.`);
    if (rest.length) extra.push(`What would ${join(rest)} mean in practice for this project?`);
    // Settle scope and dates first, then wording, then the lower-priority gaps.
    const all = [...qs.slice(0, 4), ...extra, ...qs.slice(4)];
    return { list: all.slice(0, max), more: Math.max(0, all.length - max) };
  }

  return { analyze, buildBrief, buildChecklist, buildQuestions, answerProblem, FIELDS };
});
