const test=require('node:test');
const assert=require('node:assert/strict');
const {parse,clean}=require('./tidy.js');
const a='1\n00:00:00,100 --> 00:00:02,000\n你好\nHello';
const b='2\n00:00:01,000 --> 00:00:03,000\nB';
const sample=b+'\n\n'+a;
test('BOM, CRLF, sorting and stable renumbering',()=>{
  const r=clean('\ufeff'+sample.replaceAll('\n','\r\n'));
  assert.equal(r.text,a+'\n\n'+b+'\n');
  assert.equal(r.overlaps,1);
  assert.equal(clean(r.text).text,r.text);
});
test('drop exact duplicates only on request',()=>{
  const input=a+'\n\n'+a;
  assert.equal(clean(input).output,2);
  assert.equal(clean(input,{dedup:true}).duplicates,1);
});
test('nested dialogue survives stack',()=>{
  const r=clean(a+'\n\n'+b.replace('03,000','01,500'),{mode:'stack'});
  assert.deepEqual(parse(r.text).map(x=>x.body),['你好\nHello','你好\nHello\nB','你好\nHello']);
  assert.equal(clean(r.text).overlaps,0);
});
test('trim and simultaneous starts',()=>{
  assert.equal(parse(clean(sample,{mode:'trim'}).text)[0].b,1000);
  assert.throws(()=>clean(a+'\n\n'+a,{mode:'trim'}));
});
test('offset crosses zero safely',()=>{
  const r=clean(a,{offset:-200});
  assert.equal(r.clipped,1);
  assert.equal(parse(r.text)[0].a,0);
  assert.throws(()=>clean(a,{offset:-2000}));
});
test('WebVTT header and decimal',()=>{
  assert.equal(clean(b,{format:'vtt',offset:50}).text,'WEBVTT\n\n00:00:01.050 --> 00:00:03.050\nB\n');
});
test('reject malformed or missing cues',()=>{
  for(const raw of ['','junk',a+'\n'+b,a.replace('02,000','00,000'),b.replace('03,000','60,000')])
    assert.throws(()=>clean(raw));
});
test('minute rollover and dot decimals',()=>{
  assert.match(clean(a.replace('00,100','00.1'),{offset:60000}).text,/00:01:00,100/);
});
