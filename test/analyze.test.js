const test = require('node:test'), assert = require('node:assert');
const B = require('../analyze.js');
const get = (t, f) => B.analyze(t).items.filter(x => x.field === f);
const feat = (t, l) => get(t, 'features').find(x => x.label === l);
const DETAILED = `Hi, we run a bakery and need a 5-page website for local customers. Pages: Home, About, Menu, Gallery and Contact.
We need a contact form and online booking. Maybe a blog later. No login or payments.
We will provide the text and photos. Budget is $1,200. It must be live by 15 March 2027. It should be mobile-friendly and modern.
It is done when Priya approves the live site.`;

test('the example in the problem statement confirms no pages, date or features', () => {
  const r = B.analyze('Build a modern website quickly');
  assert.equal(r.items.find(x => x.field === 'deliverable').status, 'confirmed');
  assert.equal(r.items.find(x => x.field === 'pages').status, 'missing');
  assert.equal(r.items.find(x => x.field === 'deadline').status, 'unclear');
  assert.equal(r.items.find(x => x.field === 'features').status, 'missing');
  assert.ok(r.items.some(x => x.field === 'wording' && x.quote === 'modern'));
  assert.equal(B.buildChecklist(r), '[ ] Website');
});
test('a detailed request is extracted', () => {
  const r = B.analyze(DETAILED), c = (f) => r.items.filter(x => x.field === f && x.status === 'confirmed' && !x.excluded).map(x => x.label);
  assert.ok(c('pages').includes('5-page'));
  assert.ok(c('pages').some(x => /Home, About/.test(x)));
  assert.deepEqual(c('features'), ['Contact form', 'Online booking']);
  assert.deepEqual(c('deadline'), ['15 March 2027']);
  assert.deepEqual(c('budget'), ['$1,200']);
  assert.equal(c('content').length, 1); assert.equal(c('done').length, 1); assert.equal(c('audience').length, 1);
  assert.equal(feat(DETAILED, 'Blog').status, 'unclear');
  assert.ok(feat(DETAILED, 'User accounts or login').excluded && feat(DETAILED, 'Payments').excluded);
});
test('every quote is an exact slice of the request', () => {
  for (const t of [DETAILED, 'Build a modern website quickly', 'We don’t need a login — maybe payments? ₹50,000, ASAP 😀 simple app'])
    for (const x of B.analyze(t).items) {
      if (x.status === 'missing') assert.equal(x.quote, '');
      else { assert.ok(x.quote); assert.equal(t.slice(x.start, x.end), x.quote); }
    }
});
test('negation, hedges and questions are never confirmed as included', () => {
  assert.ok(feat("We don't need a login, but we need a contact form", 'User accounts or login').excluded);
  assert.equal(feat("We don't need a login, but we need a contact form", 'Contact form').excluded, false);
  assert.equal(feat('No login, payments or blog', 'Payments').status, 'unclear');
  assert.equal(feat('We need a contact form and maybe a blog', 'Contact form').status, 'confirmed');
  assert.equal(feat('We need a contact form and maybe a blog', 'Blog').status, 'unclear');
  assert.equal(feat('A blog would be nice', 'Blog').status, 'unclear');
  assert.equal(feat('Can you add payments?', 'Payments').status, 'unclear');
  assert.equal(feat('Our current website has a blog', 'Blog').status, 'unclear');
});
test('relative dates, ranges and conflicts stay unclear', () => {
  for (const t of ['Website by Friday', 'Website in two weeks', 'Website by 03/04/2027', 'Website by 1 May 2027. Launch is 9 June 2027.'])
    assert.ok(get(t, 'deadline').every(x => x.status === 'unclear'), t);
  assert.equal(get('A website with 4-5 pages', 'pages')[0].status, 'unclear');
  assert.equal(get('A website, budget around $500', 'budget')[0].status, 'unclear');
  assert.ok(get('A 3 page website. Actually a 5 page website.', 'pages').every(x => x.status === 'unclear'));
});
test('unresolved fields say To be confirmed, and answers settle them', () => {
  const r = B.analyze('Build a modern website quickly'), d = r.items.find(x => x.field === 'deadline');
  const line = a => B.buildBrief(r, a).find(s => s.id === 'deadline').text;
  assert.match(line({}), /To be confirmed/);
  assert.match(line({ [d.id]: '4 May 2027' }), /4 May 2027 \(client answer\)/);
  assert.ok(B.answerProblem('not sure yet', 'pages') && B.answerProblem('soon', 'deadline'));
  assert.equal(B.answerProblem('4 May 2027', 'deadline'), '');
});
test('questions are short, ordered and capped', () => {
  const q = B.buildQuestions(B.analyze('Build a modern website quickly'));
  assert.ok(q.list.length <= 7); assert.match(q.list[0], /date/);
});
test('empty and unrelated input is safe', () => {
  for (const t of ['', '   ', null]) assert.equal(B.analyze(t).items.length, 0);
  assert.ok(B.analyze('Hello there').items.every(x => x.status === 'missing'));
});
