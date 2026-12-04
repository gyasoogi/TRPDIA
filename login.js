const authStorageKey='trpdiaTemporaryUser';

function getAuthUser(){
  try{
    const value=localStorage.getItem(authStorageKey);
    if(!value)return null;
    const user=JSON.parse(value);
    return user&&typeof user.email==='string'?user:null;
  }catch(error){
    console.error('임시 로그인 상태를 불러오지 못했습니다.',error);
    return null;
  }
}

function showAuthToast(message){
  const toast=document.querySelector('#toast');
  if(!toast)return;
  toast.textContent=message;
  toast.classList.add('show');
  setTimeout(()=>toast.classList.remove('show'),2300);
}

function updateAuthActions(){
  const user=getAuthUser();
  document.querySelectorAll('[data-auth-action]').forEach(action=>{
    action.textContent=user?'로그아웃':'회원가입 / 로그인';
    action.href=user?'#logout':'login.html';
    action.setAttribute('aria-label',user?`로그아웃 (${user.email})`:'회원가입 / 로그인');
  });
}

document.querySelectorAll('[data-auth-action]').forEach(action=>action.addEventListener('click',event=>{
  if(!getAuthUser())return;
  event.preventDefault();
  try{
    localStorage.removeItem(authStorageKey);
  }catch(error){
    console.error('임시 로그인 상태를 종료하지 못했습니다.',error);
    showAuthToast('로그아웃하지 못했어요. 브라우저 저장 공간을 확인해주세요.');
    return;
  }
  updateAuthActions();
  showAuthToast('로그아웃했어요.');
}));

const loginForm=document.querySelector('#loginForm');
if(loginForm){
  loginForm.addEventListener('submit',event=>{
    event.preventDefault();
    const email=document.querySelector('#loginEmail').value.trim();
    if(!email||!loginForm.reportValidity())return;
    try{
      localStorage.setItem(authStorageKey,JSON.stringify({email}));
    }catch(error){
      console.error('임시 로그인 상태를 저장하지 못했습니다.',error);
      showAuthToast('로그인하지 못했어요. 브라우저 저장 공간을 확인해주세요.');
      return;
    }
    window.location.href='index.html';
  });
}

updateAuthActions();
