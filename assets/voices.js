class SoulstoneVoices extends HTMLElement {
 connectedCallback(){
  if(this.controller)return;
  this.controller=new AbortController();
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:this.controller.signal});
  const video=this.querySelector('video'), clips=[...this.querySelectorAll('[data-clip]')];
  const reviews=[...this.querySelectorAll('blockquote')], count=this.querySelector('[data-count]');
  const pause=this.querySelector('[data-pause]'), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clip=0,current=0,paused=reduced,visible=false,manualVideoPause=reduced,failures=0;
  const display=()=>{reviews.forEach((el,i)=>el.hidden=i!==current);if(count)count.textContent=(current+1)+' / '+reviews.length};
  const timer=()=>{clearInterval(this.timer);if(visible&&!document.hidden&&!paused&&reviews.length>1)this.timer=setInterval(()=>{current=(current+1)%reviews.length;display()},3000);if(pause){pause.textContent=paused?'Play reviews':'Pause reviews';pause.setAttribute('aria-pressed',String(paused))}};
  const play=()=>{if(video&&visible&&!document.hidden&&!manualVideoPause)video.play().catch(()=>{})};
  const switchClip=()=>{if(!clips.length)return;clip=(clip+1)%clips.length;video.src=clips[clip].dataset.clip;video.setAttribute('aria-label',clips[clip].dataset.title);video.load();play()};
  if(video&&clips.length){
   video.muted=true;
   listen(video,'ended',switchClip);
   listen(video,'playing',()=>{manualVideoPause=false;failures=0});
   listen(video,'pause',()=>{if(visible&&!document.hidden&&!video.ended&&!video.error)manualVideoPause=true});
   listen(video,'error',()=>{if(++failures<clips.length)switchClip()});
  }
  if(pause)listen(pause,'click',()=>{paused=!paused;timer()});
  const next=this.querySelector('[data-next]');
  if(next)listen(next,'click',()=>{current=(current+1)%reviews.length;display();timer()});
  const sync=()=>{timer();if(visible&&!document.hidden)play();else video?.pause()};
  listen(document,'visibilitychange',sync);
  this.observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{threshold:.15});
  this.observer.observe(this);display();timer();
 }
 disconnectedCallback(){this.controller?.abort();this.controller=null;this.observer?.disconnect();clearInterval(this.timer)}
}
if(!customElements.get('soulstone-voices'))customElements.define('soulstone-voices',SoulstoneVoices);
