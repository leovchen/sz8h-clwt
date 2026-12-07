/* 深圳八上历史 · 材料问答题库 */
(function(){
const DATA=window.BANK_DATA||[];
const LS_W='sz8h_clwt_wrong',LS_F='sz8h_clwt_fav';
const LESSONS={"1":"鸦片战争","2":"第二次鸦片战争","3":"太平天国运动","4":"洋务运动和边疆危机","5":"甲午中日战争与列强瓜分中国狂潮","6":"戊戌变法","7":"义和团运动和八国联军侵华","8":"中国同盟会","9":"辛亥革命","10":"帝制复辟与军阀割据","11":"五四运动","12":"中国共产党诞生","13":"国共合作与北伐战争","14":"毛泽东开辟井冈山道路","15":"中国工农红军长征与遵义会议","16":"从九一八事变到西安事变","17":"七七事变与全民族抗战","18":"全民族抗战中的正面战场和敌后战场","19":"抗日战争的胜利","20":"国民党挑起内战","21":"人民解放战争的胜利","22":"探寻红色文化的历史基因"},UNITS={"1":"第一单元 中国开始沦为半殖民地半封建社会","2":"第二单元 早期现代化的初步探索和民族危机加剧","3":"第三单元 资产阶级民主革命与中华民国的建立","4":"第四单元 新民主主义革命的兴起","5":"第五单元 从国共合作到农村革命根据地的建立","6":"第六单元 中华民族的抗日战争","7":"第七单元 人民解放战争"},L2U={"1":1,"2":1,"3":1,"4":2,"5":2,"6":2,"7":2,"8":3,"9":3,"10":3,"11":4,"12":4,"13":5,"14":5,"15":5,"16":6,"17":6,"18":6,"19":6,"20":7,"21":7,"22":7};
const $ = s=>document.querySelector(s);
const store={wrong:new Set(JSON.parse(localStorage.getItem(LS_W)||'[]')),fav:new Set(JSON.parse(localStorage.getItem(LS_F)||'[]'))};
const S={view:'list',idx:0,list:[]};
function save(){localStorage.setItem(LS_W,JSON.stringify([...store.wrong]));localStorage.setItem(LS_F,JSON.stringify([...store.fav]));}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),1600);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function uniq(a){return [...new Set(a.filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y),'zh'));}
function lname(n){return n?((UNITS[L2U[n]]||'')+' · '+LESSONS[n]):'综合';}
function setNav(){
  const items=[['list','题库浏览'],['practice','背诵练习'],['wrong','错题本'],['fav','收藏夹']];
  $('#nav').innerHTML=items.map(([k,t])=>'<button data-v="'+k+'" class="'+(S.view===k?'on':'')+'">'+t+'</button>').join('');
  $('#nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{S.view=b.dataset.v;S.idx=0;setNav();apply();window.scrollTo({top:0,behavior:'smooth'});});
  const cta=[['practice','进入练习','p'],['list','浏览题库','g'],['wrong','查看错题','g']];
  $('#cta').innerHTML=cta.map(([v,t,c])=>'<button class="btn '+c+'" data-v="'+v+'">'+t+'</button>').join('');
  $('#cta').querySelectorAll('button').forEach(b=>b.onclick=()=>{S.view=b.dataset.v;S.idx=0;setNav();apply();document.getElementById('main').scrollIntoView({behavior:'smooth'});});
}
function buildFilters(){
  const years=uniq(DATA.map(q=>q.year)),stages=uniq(DATA.map(q=>q.stage)),schools=uniq(DATA.map(q=>q.school)),lessons=uniq(DATA.map(q=>q.lesson));
  const g=[['year','学年',years],['stage','阶段',stages],['school','学校/区',schools],['lesson','课次',lessons]];
  $('#filters').innerHTML=g.map(([k,l,a])=>'<div><label>'+l+'</label><select id="f_'+k+'"><option value="">全部</option>'+a.map(v=>'<option value="'+esc(v)+'">'+(k==='lesson'?esc(LESSONS[v]||'综合'):esc(v))+'</option>').join('')+'</select></div>').join('')+
    '<div><label>排序</label><select id="f_sort"><option value="seq">学年先后</option><option value="rand">随机打乱</option></select></div>'+
    '<div><label>范围</label><select id="f_scope"><option value="">全部题目</option><option value="wrong">仅错题</option><option value="fav">仅收藏</option></select></div>';
  ['f_year','f_stage','f_school','f_lesson','f_sort','f_scope'].forEach(id=>$('#'+id).onchange=apply);
  $('#search').oninput=apply;
  $('#coverNum').innerHTML=DATA.length+'<span>道</span>';
  const subs=DATA.reduce((n,q)=>n+(q.subs||[]).length,0);
  $('#coverMini').innerHTML=[['真题套数',uniq(DATA.map(q=>q.paper)).length],['小问总数',subs],['覆盖课次',lessons.length],['含图题目',DATA.filter(q=>(q.assets||[]).some(a=>typeof a==='string'&&a.startsWith('images/'))).length]]
    .map(([k,v])=>'<div><b>'+v+'</b>'+k+'</div>').join('');
}
function apply(){
  const f=k=>$('#f_'+k).value,kw=$('#search').value.trim();
  let list=DATA.filter(q=>{
    if(f('year')&&q.year!==f('year'))return false;
    if(f('stage')&&q.stage!==f('stage'))return false;
    if(f('school')&&q.school!==f('school'))return false;
    if(f('lesson')&&String(q.lesson)!==f('lesson'))return false;
    if(f('scope')==='wrong'&&!store.wrong.has(q.id))return false;
    if(f('scope')==='fav'&&!store.fav.has(q.id))return false;
    if(S.view==='wrong'&&!store.wrong.has(q.id))return false;
    if(S.view==='fav'&&!store.fav.has(q.id))return false;
    if(kw&&!(q.stem+' '+q.body+' '+q.paper+' '+q.point+' '+(q.ocr||'')).toLowerCase().includes(kw.toLowerCase()))return false;
    return true;
  });
  if(f('sort')==='rand')list=[...list].sort(()=>Math.random()-.5);
  S.list=list;S.idx=Math.min(S.idx,Math.max(0,list.length-1));
  $('#stat').innerHTML='当前 <b>'+list.length+'</b> 道';
  render();
}
function assets(q){let h=(q.assets||[]).map(a=>typeof a==='string'&&a.startsWith('images/')?'<div class="asset"><img loading="lazy" src="'+a+'" alt="材料图片"></div>':(typeof a==='string'&&a.startsWith('<table')?'<div class="asset">'+a+'</div>':'')).join('');if(q.ocr)h+='<details class="ocrbox"><summary>图片文字（自动识别，可对照原图）</summary><div class="exp">'+esc(q.ocr)+'</div></details>';return h;}
function bodyHTML(q){return esc(q.body).replace(/\n/g,'<br>');}
function renderList(){
  const list=S.list;
  if(!list.length){$('#main').innerHTML='<div class="panel empty">没有符合条件的题目。</div>';return;}
  $('#main').innerHTML='<div class="grid">'+list.map((q,i)=>'<article class="mcard" data-i="'+i+'"><h3>'+esc(q.stem)+'</h3>'+
    '<div class="mstrip">'+esc(q.body||'')+'</div><div class="foot"><span class="chip g">'+esc(LESSONS[q.lesson]||'综合')+'</span><span class="chip">'+esc(q.year)+' · '+esc(q.stage)+'</span><span class="chip b">'+(q.subs||[]).length+' 小问</span>'+(store.fav.has(q.id)?'<span class="chip y">★</span>':'')+'</div></article>').join('')+'</div>';
  $('#main').querySelectorAll('.mcard').forEach(c=>c.onclick=()=>{S.idx=+c.dataset.i;S.view='practice';setNav();apply();window.scrollTo({top:0,behavior:'smooth'});});
}
function renderPractice(){
  const q=S.list[S.idx];
  if(!q){$('#main').innerHTML='<div class="panel empty">没有符合条件的题目，试试调整筛选条件。</div>';return;}
  const pct=Math.round((S.idx+1)/S.list.length*100);
  $('#main').innerHTML='<div class="qbar"><span class="pos">第 <b>'+(S.idx+1)+'</b> / '+S.list.length+' 道</span><div class="progress"><i style="width:'+pct+'%"></i></div></div>'+
   '<article class="qcard"><div class="qmeta"><span class="chip g">'+esc(lname(q.lesson))+'</span><span class="chip y">'+esc(q.point)+'</span><span class="chip">'+esc(q.year)+' · '+esc(q.stage)+'</span><span class="chip b">'+esc(q.school)+'</span><span>'+esc(q.paper)+' 第'+q.num+'题</span></div>'+
   '<div class="stem">'+esc(q.stem)+'</div><div class="exp" style="white-space:normal">'+bodyHTML(q)+'</div>'+assets(q)+
   '<div class="ttl" style="font-size:12px;font-weight:700;color:var(--ink3);margin:18px 0 7px">题目设问</div>'+
   (q.subs||[]).map((s,i)=>'<div class="opt" style="margin-bottom:7px;cursor:default"><span class="k">'+(i+1)+'</span><span>'+esc(s.replace(/^[（(]\d+[）)]\s*/,''))+'</span></div>').join('')+
   '<div class="acts"><button class="btn p s" id="showAns">显示参考答案</button><button class="btn g s" id="showExp">显示解析</button>'+
   '<button class="iconbtn '+(store.fav.has(q.id)?'on':'')+'" id="fav">'+(store.fav.has(q.id)?'★ 已收藏':'☆ 收藏')+'</button>'+
   '<button class="iconbtn bad '+(store.wrong.has(q.id)?'on':'')+'" id="bad">'+(store.wrong.has(q.id)?'✓ 已掌握':'标记错题')+'</button>'+
   '<div class="right"><button class="btn g s" id="prev">← 上一题</button><button class="btn p s" id="next">下一题 →</button></div></div>'+
   '<div class="fb" id="ansBox" hidden><div class="ttl">参考答案</div><div class="exp">'+esc(q.ans)+'</div></div>'+
   '<div class="fb" id="expBox" hidden><div class="ttl">答案解析</div><div class="exp">'+esc(q.exp||'暂无解析')+'</div></div>'+
   '</article>';
  $('#showAns').onclick=()=>{const b=$('#ansBox');b.hidden=!b.hidden;$('#showAns').textContent=b.hidden?'显示参考答案':'收起参考答案';};
  $('#showExp').onclick=()=>{const b=$('#expBox');b.hidden=!b.hidden;$('#showExp').textContent=b.hidden?'显示解析':'收起解析';};
  $('#prev').onclick=()=>{if(S.idx>0){S.idx--;render();scrollQ();}};
  $('#next').onclick=()=>{if(S.idx<S.list.length-1){S.idx++;render();scrollQ();}else toast('已经是最后一题了');};
  $('#fav').onclick=()=>{store.fav.has(q.id)?store.fav.delete(q.id):store.fav.add(q.id);save();render();toast('收藏已更新');};
  $('#bad').onclick=()=>{store.wrong.has(q.id)?store.wrong.delete(q.id):store.wrong.add(q.id);save();render();toast('错题本已更新');};
}
function scrollQ(){const e=document.querySelector('.qbar');if(e)window.scrollTo({top:e.offsetTop-70,behavior:'smooth'});}
document.addEventListener('keydown',e=>{
  if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName))return;
  if(S.view!=='practice')return;
  if(e.key==='ArrowRight'&&S.idx<S.list.length-1){S.idx++;render();scrollQ();}
  if(e.key==='ArrowLeft'&&S.idx>0){S.idx--;render();scrollQ();}
});
function render(){S.view==='list'?renderList():renderPractice();}
setNav();buildFilters();apply();
})();
