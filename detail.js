const $=selector=>document.querySelector(selector);
const escapeHTML=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const defaultHamsterImageUrl='https://upload.wikimedia.org/wikipedia/commons/5/5a/A_pet_hamster_named_Peach.jpg';
let story=null;

try{
  story=JSON.parse(sessionStorage.getItem('trpdiaActiveStory')||'null');
}catch(error){
  console.error('상세 콘텐츠를 불러오지 못했습니다.',error);
}

function getComments(id){
  try{return JSON.parse(localStorage.getItem('indexComments_'+id)||'[]')}
  catch(error){console.error('댓글을 불러오지 못했습니다.',error);return []}
}

function renderComments(id){
  const comments=getComments(id);
  $('#commentCount').textContent=comments.length;
  $('#commentList').innerHTML=comments.length
    ?comments.map(comment=>`<div class="comment-item"><div class="comment-item-head"><span class="comment-item-name">${escapeHTML(comment.name||'익명')}</span><span class="comment-item-date">${escapeHTML(comment.date||'')}</span></div><p>${escapeHTML(comment.text||'')}</p></div>`).join('')
    :'<p class="empty-comments">아직 댓글이 없습니다. 첫 번째 의견을 남겨보세요.</p>';
}

function renderStory(post){
  const imageData=typeof post.imageData==='string'&&post.imageData.startsWith('data:image/')?post.imageData:null;
  $('#detailCover').innerHTML=`<img src="${escapeHTML(imageData||defaultHamsterImageUrl)}" alt="햄스터 임시 이미지">`;
  $('#detailTitle').textContent=post.title||'';
  $('#detailSubtitle').textContent=post.desc||'';
  $('#detailDate').textContent=post.date||'';

  const body=Array.isArray(post.body)?post.body:[String(post.body||'').split(/\n+/)];
  $('#articleBody').innerHTML=Array.isArray(post.body)
    ?`<p>${escapeHTML(body[0]||'')}</p><h3>시선을 조금 늦추면</h3><p>${escapeHTML(body[1]||'')}</p><div class="article-quote">“${escapeHTML(body[2]||'')}”</div><p>${escapeHTML(body[2]||'')}</p>`
    :body[0].map(paragraph=>`<p>${escapeHTML(paragraph)}</p>`).join('');

  const info=post.meta||{};
  const minutes=Number(info.time)||0;
  const displayTime=minutes?(minutes<60?`${minutes}분`:minutes%60?`${Math.floor(minutes/60)}시간 ${minutes%60}분`:`${minutes/60}시간`):'-';
  const rows=[
    ['장르',(info.genre||[]).join(' · ')||'-'],
    ['플레이 인원',`${info.players||'-'}명`],
    ['플레이 시간',displayTime],
    ['룰 및 시스템',(info.rules||[]).join(' · ')||'-']
  ];
  $('#storyInfo').innerHTML=rows.map(([label,value])=>`<div class="story-info-row"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong></div>`).join('');
  document.title=`TRPDIA | ${post.title||'상세'}`;
  renderComments(post.id);
}

const requestedId=Number(new URLSearchParams(location.search).get('id'));
if(story&&Number(story.id)===requestedId){
  renderStory(story);
}else{
  $('#detailLayout').hidden=true;
  $('#detailError').hidden=false;
}

$('#commentForm').addEventListener('submit',event=>{
  event.preventDefault();
  if(!story)return;
  const text=$('#commentText').value.trim();
  if(!text)return;
  const comments=getComments(story.id);
  comments.push({name:$('#commentName').value.trim()||'익명',text,date:new Date().toLocaleDateString('ko-KR')});
  try{localStorage.setItem('indexComments_'+story.id,JSON.stringify(comments))}
  catch(error){toast('댓글을 저장하지 못했어요. 브라우저 저장 공간을 확인해주세요.');return}
  $('#commentText').value='';
  renderComments(story.id);
  toast('댓글을 등록했어요.');
});

function loadListState(){
  try{return JSON.parse(sessionStorage.getItem('trpdiaListState')||'null')}
  catch(error){console.error('목록 상태를 불러오지 못했습니다.',error);return null}
}
$('#stickySearchInput').value=loadListState()?.search||'';
$('#stickySearchInput').addEventListener('input',()=>{
  const state=loadListState()||{};
  state.search=$('#stickySearchInput').value;
  try{sessionStorage.setItem('trpdiaListState',JSON.stringify(state))}
  catch(error){toast('검색 상태를 저장하지 못했어요.')}
});

$('#shareBtn').addEventListener('click',()=>{
  if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(()=>toast('페이지 주소를 복사했어요.'));
  else toast('주소 복사를 지원하지 않는 브라우저예요.');
});

function closeAbout(){
  if(!$('#aboutModal').classList.contains('show'))return;
  $('#aboutModal').classList.remove('show');
  $('#aboutBtn').focus();
}
$('#aboutBtn').addEventListener('click',()=>{
  $('#aboutModal').classList.add('show');
  $('#aboutClose').focus();
});
$('#aboutClose').addEventListener('click',closeAbout);
$('#aboutModal').addEventListener('click',event=>{
  if(event.target.id==='aboutModal')closeAbout();
});
window.addEventListener('keydown',event=>{
  if(event.key==='Escape')closeAbout();
});
window.addEventListener('scroll',()=>$('#header').classList.toggle('scrolled',window.scrollY>10));

function toast(message){
  $('#toast').textContent=message;
  $('#toast').classList.add('show');
  setTimeout(()=>$('#toast').classList.remove('show'),2300);
}
