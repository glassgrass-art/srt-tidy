'use strict';
const Tidy = (() => {
  function ms(t) {
    const m = /^(\d{1,5}):([0-5]\d):([0-5]\d)[,.](\d{1,3})$/.exec(t);
    if (!m) throw Error('Invalid timestamp / 时间格式错误: ' + t);
    return (+m[1]*3600 + +m[2]*60 + +m[3])*1000 + +m[4].padEnd(3,'0');
  }
  function stamp(t) {
    const pad = n => String(Math.floor(n)).padStart(2,'0');
    return pad(t/3600000)+':'+pad(t/60000%60)+':'+pad(t/1000%60)+','+String(t%1000).padStart(3,'0');
  }
  function parse(raw) {
    const text = raw.replace(/\r\n?/g,'\n').trim();
    if (!text) throw Error('Empty file / 空文件');
    return text.split(/\n[ \t]*\n+/).map((block,i) => {
      const lines = block.trim().split('\n');
      if (/^\d+$/.test(lines[0].trim())) lines.shift();
      const parts = lines.shift().trim().split(/\s*-->\s*/);
      const body = lines.join('\n').trim();
      if (parts.length !== 2 || !body || lines.some(l=>l.includes('-->')))
        throw Error('Check block / 请检查字幕块 '+(i+1));
      const a=ms(parts[0]), b=ms(parts[1]);
      if (a>=b) throw Error('Invalid duration / 时长错误 #'+(i+1));
      return {a,b,body};
    });
  }

  // Slice at each boundary, combining only simultaneously visible lines.
  function stack(rows) {
    const events = new Map(), active = new Set(), out = [];
    for (const r of rows) {
      for (const t of [r.a,r.b]) {
        if (!events.has(t)) events.set(t,[]);
        events.get(t).push(r);
      }
    }
    let prev=0;
    for (const t of [...events.keys()].sort((a,b)=>a-b)) {
      if (active.size) {
        const body=[...active].map(r=>r.body).join('\n');
        const last=out.at(-1);
        if (last && last.b===prev && last.body===body) last.b=t;
        else out.push({a:prev,b:t,body});
      }
      for (const r of events.get(t)) {
        if (r.a===t) active.add(r);
        else active.delete(r);
      }
      if (active.size>50) throw Error('Too many simultaneous captions / 同时字幕超过 50 条');
      prev=t;
    }
    return out;
  }

  function clean(raw,{offset=0,mode='keep',dedup=false,format='srt'}={}) {
    if (!Number.isSafeInteger(offset) || Math.abs(offset)>86400000 ||
        !['keep','trim','stack'].includes(mode) || !['srt','vtt'].includes(format))
      throw Error('Check settings / 请检查参数');
    let rows=parse(raw).sort((x,y)=>x.a-y.a);
    const input=rows.length, seen=new Set();
    if (dedup) rows=rows.filter(r=>{
      const key=JSON.stringify(r);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const duplicates=input-rows.length;
    let overlaps=0, end=0, clipped=0;
    rows.forEach((r,i)=>{
      r.a+=offset; r.b+=offset;
      if (r.b<=0) throw Error('Shift removes cue / 偏移将删除字幕 #'+(i+1));
      if (r.a<0) {r.a=0; clipped++;}
      if (r.a<end) overlaps++;
      end=Math.max(end,r.b);
      if (mode==='trim' && i && rows[i-1].b>r.a) {
        if (rows[i-1].a===r.a) throw Error('Same start: use Stack / 同起点请选择叠放');
        rows[i-1].b=r.a;
      }
    });
    if (mode==='stack') rows=stack(rows);
    const vtt=format==='vtt';
    const time=t=>vtt?stamp(t).replace(',','.'):stamp(t);
    const text=(vtt?'WEBVTT\n\n':'')+rows.map((r,i)=>
      (vtt?'':(i+1)+'\n')+time(r.a)+' --> '+time(r.b)+'\n'+r.body
    ).join('\n\n')+'\n';
    return {text,input,output:rows.length,overlaps,duplicates,clipped};
  }
  return {parse,clean};
})();
if (typeof module!=='undefined') module.exports=Tidy;
