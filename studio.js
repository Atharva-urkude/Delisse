(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const header=document.querySelector('.site-header,.header');
  const frame=document.querySelector('.hero-video-frame');
  const video=frame?.querySelector('video');
  const ribbons=[...document.querySelectorAll('.hero-ribbon,.side-ribbon')];
  const whatsapp=document.querySelector('.whatsapp-float');
  const footer=document.querySelector('.site-footer,.footer');
  let motionQueued=false;
  const updateWhatsAppPosition=()=>{
    if(!whatsapp||!footer)return;
    const buttonStyle=getComputedStyle(whatsapp);
    const rootFontSize=parseFloat(getComputedStyle(document.documentElement).fontSize);
    const baseBottom=parseFloat(buttonStyle.getPropertyValue('--whatsapp-bottom'))*rootFontSize;
    const footerBounds=footer.getBoundingClientRect();
    const buttonTop=innerHeight-baseBottom-whatsapp.offsetHeight;
    const buttonBottom=innerHeight-baseBottom;
    let lift=0;
    if(footerBounds.top<buttonBottom&&footerBounds.bottom>0){
      lift=Math.min(buttonBottom-footerBounds.top+8,Math.max(0,buttonTop-8));
    }
    whatsapp.style.setProperty('--whatsapp-footer-lift',`${lift}px`);
  };
  let smoothY=scrollY,rafScroll=null;
  const heroInner=document.querySelector('.hero-inner');
  const heroScrollBar=document.querySelector('.hero-scroll');
  const storyPhoto=document.querySelector('.story-photo');
  const showcaseCard=document.querySelector('.home-showcase');

  const updateScroll=()=>{
    const targetY=scrollY;
    smoothY+=(targetY-smoothY)*0.18;
    if(Math.abs(targetY-smoothY)<0.4)smoothY=targetY;

    header?.classList.toggle('is-scrolled',targetY>60);
    if(!reduced.matches){
      ribbons.forEach((r,i)=>r.style.backgroundPosition=`0 ${(smoothY*.1*(i?-1:1)).toFixed(1)}px`);
      if(video){
        const vy=Math.min(smoothY,innerHeight)*.035;
        video.style.transform=`translate3d(0,${vy.toFixed(1)}px,0) scale(1.04)`;
      }
      if(heroInner&&frame){
        const fh=frame.offsetHeight||520;
        const enter=Math.min(1,Math.max(0,(smoothY-fh*0.22)/(fh*0.72)));
        const drift=Math.max(-18,(1-enter)*26);
        heroInner.style.setProperty('--scroll-lift',`${drift.toFixed(2)}px`);
        heroInner.style.setProperty('--scroll-scale',(0.975+enter*0.025).toFixed(4));
      }
      if(heroScrollBar){
        const fade=Math.max(0.25,1-smoothY/520);
        heroScrollBar.style.opacity=fade.toFixed(3);
      }
      if(storyPhoto){
        const r=storyPhoto.getBoundingClientRect();
        const center=(r.top+r.height/2-innerHeight/2)/innerHeight;
        storyPhoto.style.setProperty('--scroll-tilt',`${(Math.max(-1,Math.min(1,center))*-16).toFixed(2)}px`);
      }
      if(showcaseCard){
        const r=showcaseCard.getBoundingClientRect();
        const center=(r.top+r.height/2-innerHeight/2)/innerHeight;
        showcaseCard.style.setProperty('--showcase-drift',`${(Math.max(-1,Math.min(1,center))*-14).toFixed(2)}px`);
      }
    }else{
      if(video)video.style.transform='';
      heroInner?.style.removeProperty('--scroll-lift');
      heroInner?.style.removeProperty('--scroll-scale');
      storyPhoto?.style.removeProperty('--scroll-tilt');
      showcaseCard?.style.removeProperty('--showcase-drift');
    }
    updateWhatsAppPosition();
    if(Math.abs(targetY-smoothY)>=0.4&&!reduced.matches){
      rafScroll=requestAnimationFrame(updateScroll);
    }else{
      rafScroll=null;
      motionQueued=false;
    }
  };
  const queueScroll=()=>{if(!rafScroll&&!motionQueued){motionQueued=true;rafScroll=requestAnimationFrame(updateScroll)}};
  addEventListener('scroll',queueScroll,{passive:true});
  addEventListener('resize',queueScroll,{passive:true});
  reduced.addEventListener('change',()=>{ribbons.forEach(r=>r.style.backgroundPosition='0 0');queueScroll()});
  updateScroll();

  // Smooth intro progress animation, gated by critical media readiness without layout jumps.
  const loader=document.getElementById('page-loader');
  if(loader){
    window.__delisseLoaderActive=true;
    const content=loader.querySelector('.loader-content');
    let cake=content.querySelector('.loader-cake');
    if(!cake){
      cake=document.createElement('div');cake.className='loader-cake';cake.setAttribute('aria-hidden','true');
      const drawing=document.createElement('img');drawing.src='./tiramisu-doodle.svg';drawing.alt='';cake.append(drawing);
      content.prepend(cake);
    }
    let track=content.querySelector('.coffee-track');
    if(!track){
      track=document.createElement('div');track.className='coffee-track';track.setAttribute('role','progressbar');track.setAttribute('aria-label','Preparing your visit');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');
      const f=document.createElement('span');f.className='coffee-fill';track.append(f);
      content.append(track);
    }
    const fill=track.querySelector('.coffee-fill');
    let stageEl=content.querySelector('.loader-stage');
    let percent=content.querySelector('.loader-percent');
    if(!percent){
      percent=document.createElement('span');percent.className='loader-percent';percent.setAttribute('aria-hidden','true');
      content.append(percent);
    }

    let ready=document.readyState==='complete',readyAt=ready?performance.now():null,finished=false,progress=0;
    const started=performance.now();
    const minDuration=reduced.matches?200:850;
    const finishTail=reduced.matches?100:320;
    const critical=[...document.querySelectorAll('header img')];
    const resources=critical.map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});setTimeout(resolve,1800)}));
    if(video&&video.readyState<2)resources.push(new Promise(resolve=>{video.addEventListener('loadeddata',resolve,{once:true});video.addEventListener('error',resolve,{once:true});setTimeout(resolve,2200)}));
    Promise.allSettled(resources).then(()=>{if(!ready){ready=true;readyAt=performance.now()}});

    let lastFrame=started;
    const tick=now=>{
      if(finished)return;
      const dt=Math.min(64,Math.max(0,now-lastFrame))/1000;
      lastFrame=now;
      const elapsed=now-started;
      const target=ready&&elapsed>=minDuration
        ? 100
        : Math.min(88,(elapsed/minDuration)*88);
      if(ready&&readyAt!==null&&now-readyAt<finishTail&&progress<100){
        const easeTarget=Math.min(100,Math.max(target,progress+(100-progress)*Math.min(1,dt*8.5)));
        progress=Math.max(progress,easeTarget);
      }else if(target>progress){
        const speed=ready?Math.max(38,(100-progress)*6.5):Math.max(18,(target-progress)*4.5);
        progress=Math.min(target,progress+speed*dt);
      }
      if(ready&&elapsed>=minDuration+finishTail)progress=100;

      const shown=Math.min(100,Math.round(progress));
      track.style.setProperty('--progress',`${progress.toFixed(2)}%`);
      fill.style.setProperty('--progress',`${progress.toFixed(2)}%`);
      percent.textContent=String(shown).padStart(2,'0')+'%';
      if(stageEl){
        stageEl.textContent=shown>=100?'Pronto!':shown>=72?'Dusting cocoa':shown>=36?'Folding mascarpone':'Brewing espresso';
      }
      track.setAttribute('aria-valuenow',String(shown));
      if(shown>=100){
        finished=true;
        setTimeout(()=>{
          loader.classList.add('is-hidden','hidden');
          setTimeout(()=>loader.remove(),480);
        },140);
      }else{
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
    setTimeout(()=>{if(!ready){ready=true;readyAt=performance.now()}},3000);
  }

  // Background brand film: pure silent visual without overlay buttons or music toggles.
  if(frame&&video){
    let visible=true;
    const tryPlay=async()=>{try{await video.play()}catch{}};
    if('IntersectionObserver'in window){
      new IntersectionObserver(entries=>{
        visible=entries[0].isIntersecting;
        if(!visible)video.pause();
        else if(!reduced.matches&&!document.hidden)tryPlay();
      },{threshold:.08}).observe(frame);
    }
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)video.pause();
      else if(visible&&!reduced.matches)tryPlay();
    });
    reduced.addEventListener('change',()=>{if(reduced.matches)video.pause();else if(visible)tryPlay()});
    if(reduced.matches){video.autoplay=false;video.pause()}
  }

  // Pointer movement stays on imagery; native scrolling and touch remain intact.
  const halo=document.createElement('div');halo.className='cursor-halo';halo.setAttribute('aria-hidden','true');halo.textContent='EXPLORE';document.body.append(halo);
  let activeImage=null,pointerQueued=false,lastX=0,lastY=0;
  const paintPointer=()=>{
    pointerQueued=false;
    if(!fine.matches||reduced.matches){halo.classList.remove('active');return}
    halo.style.transform=`translate3d(${lastX-38}px,${lastY-38}px,0)`;
    if(activeImage){const rect=activeImage.getBoundingClientRect();const x=(lastX-rect.left)/rect.width-.5,y=(lastY-rect.top)/rect.height-.5;activeImage.style.setProperty('--image-x',x*12+'px');activeImage.style.setProperty('--image-y',y*10+'px');activeImage.style.setProperty('--image-rotate',x*1.4+'deg')}
  };
  const clearImage=()=>{if(activeImage){activeImage.style.removeProperty('--image-x');activeImage.style.removeProperty('--image-y');activeImage.style.removeProperty('--image-rotate')}activeImage=null;halo.classList.remove('active')};
  document.addEventListener('pointermove',event=>{
    if(!fine.matches||reduced.matches)return;
    lastX=event.clientX;lastY=event.clientY;
    const image=event.target.closest('.gallery-item,.product-image,.story-photo');
    if(image!==activeImage){clearImage();activeImage=image;halo.classList.toggle('active',!!image&&!image.classList.contains('story-photo'))}
    if(!pointerQueued){pointerQueued=true;requestAnimationFrame(paintPointer)}
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',clearImage);
  reduced.addEventListener('change',clearImage);fine.addEventListener('change',clearImage);

  const zoom=document.createElement('dialog');zoom.className='image-dialog';zoom.setAttribute('aria-label','Product image detail');
  const close=document.createElement('button');close.type='button';close.className='close';close.setAttribute('aria-label','Close image detail');close.textContent='×';
  const zoomImage=document.createElement('img');zoomImage.alt='';const caption=document.createElement('p');zoom.append(close,zoomImage,caption);document.body.append(zoom);
  let zoomFocus=null;
  close.addEventListener('click',()=>zoom.close());zoom.addEventListener('click',event=>{if(event.target===zoom){const r=zoom.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)zoom.close()}});
  zoom.addEventListener('close',()=>{document.body.style.overflow='';zoomFocus?.focus()});
  const initImageZoom = () => {
    document.querySelectorAll('.gallery-item, .product-image').forEach(container => {
      const img = container.querySelector('img');
      if (!img || container.querySelector('.image-open')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'image-open';
      button.setAttribute('aria-label', 'View ' + img.alt);
      const hint = document.createElement('span');
      hint.className = 'image-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = 'VIEW DETAIL ↗';
      container.append(button, hint);
      button.addEventListener('click', () => {
        if (typeof zoom.showModal !== 'function') return;
        zoomFocus = button;
        zoomImage.src = img.currentSrc || img.src;
        zoomImage.alt = img.alt;
        caption.textContent = container.querySelector('figcaption')?.textContent || img.alt;
        document.body.style.overflow = 'hidden';
        clearImage();
        zoom.showModal();
      });
    });
  };
  initImageZoom();
  document.addEventListener('delisse-products-rendered', initImageZoom);

  const mobile=document.getElementById('mobile-nav'),toggle=document.getElementById('menu-toggle');
  const closeNav=restore=>{if(!mobile?.classList.contains('open'))return;mobile.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation menu');toggle.textContent='☰';if(restore)toggle.focus()};
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeNav(true)});
  document.addEventListener('click',event=>{if(!mobile?.contains(event.target)&&!toggle?.contains(event.target))closeNav(false)});
  mobile?.addEventListener('click',event=>{if(event.target.closest('a'))toggle?.setAttribute('aria-label','Open navigation menu')});
  matchMedia('(min-width:1151px)').addEventListener('change',event=>{if(event.matches)closeNav(false)});
  const theme=document.getElementById('theme-toggle');
  let themeFeedbackTimer=null;
  const announceTheme=(isNight)=>{
    let pill=document.getElementById('theme-feedback');
    if(!pill){
      pill=document.createElement('div');
      pill.id='theme-feedback';
      pill.className='theme-feedback';
      pill.setAttribute('role','status');
      pill.setAttribute('aria-live','polite');
      document.body.append(pill);
    }
    pill.textContent=isNight?'Espresso Night mode — cozy cocoa theme':'Mascarpone Day mode — sunlit cream theme';
    pill.classList.add('is-visible');
    clearTimeout(themeFeedbackTimer);
    themeFeedbackTimer=setTimeout(()=>pill.classList.remove('is-visible'),2400);
  };
  try{const saved=localStorage.getItem('delisse-original-theme');if(['day','night'].includes(saved)&&saved!==document.documentElement.dataset.theme)theme?.click()}catch{}
  theme?.addEventListener('click',()=>{
    const isNight=document.documentElement.dataset.theme==='night';
    try{localStorage.setItem('delisse-original-theme',isNight?'night':'day')}catch{}
    theme.classList.remove('is-toggled');
    void theme.offsetWidth;
    theme.classList.add('is-toggled');
    announceTheme(isNight);
  });

  const sections=[...document.querySelectorAll('main>section[id]')];
  if('IntersectionObserver'in window){const tracker=new IntersectionObserver(entries=>entries.forEach(entry=>{if(!entry.isIntersecting)return;document.querySelectorAll('.nav-links a[href^="#"]').forEach(link=>{if(link.hash==='#'+entry.target.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')})}),{rootMargin:'-20% 0px -55% 0px'});sections.forEach(section=>tracker.observe(section))}

  const form=document.getElementById('customer-form');
  if(form){
    const states=['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];
    const select=document.getElementById('customer-state');states.forEach(state=>{const option=document.createElement('option');option.value=state;option.textContent=state;if(state==='Maharashtra')option.selected=true;select.append(option)});
    const preview=document.getElementById('address-preview');
    form.addEventListener('input',()=>{const data=Object.fromEntries(new FormData(form));preview.textContent=data.building||data.area||data.city?window.DelisseOrder.formatAddress(data):'Your delivery address will appear here.'});
    // Only the non-personal bag items and customizations are retained. Address fields stay in this page.
    const saveBag=()=>{try{localStorage.setItem('delisse-studio-bag',JSON.stringify([...cart.values()].map(item=>({id:item.product.id,quantity:item.quantity,dietary:item.dietary||'Veg (Eggless)',coffee:item.coffee||'Classic Espresso',sweetness:item.sweetness||'Classic',topping:item.topping||'Classic Cocoa',customNote:item.customNote||''}))))}catch{}};
    try{
      const saved=JSON.parse(localStorage.getItem('delisse-studio-bag')||'[]');
      if(Array.isArray(saved))saved.forEach(entry=>{
        const isPair=Array.isArray(entry);
        const id=isPair?entry[0]:entry?.id;
        const quantity=isPair?entry[1]:entry?.quantity;
        const product=products.find(p=>p.id===id);
        if(!product||!Number.isInteger(quantity)||quantity<=0||quantity>99)return;
        const cfg={
          dietary:isPair?'Veg (Eggless)':(entry.dietary||'Veg (Eggless)'),
          coffee:isPair?'Classic Espresso':(entry.coffee||'Classic Espresso'),
          sweetness:isPair?'Classic':(entry.sweetness||'Classic'),
          topping:isPair?'Classic Cocoa':(entry.topping||'Classic Cocoa'),
          customNote:isPair?'':(entry.customNote||'')
        };
        const key=typeof makeItemKey==='function'?makeItemKey(id,cfg):String(id);
        cart.set(key,{product,quantity,...cfg});
      });
      renderCart();
    }catch{}
    document.addEventListener('click',event=>{if(event.target.closest('[data-add],[data-card-key],[data-qty]')){saveBag();const button=event.target.closest('[data-add],[data-card-key],[data-qty]');const key=button.dataset.qty||button.dataset.cardKey;const scope=button.closest('#drawer-list')?'#drawer-list':'#product-grid';const kind=scope==='#drawer-list'?'data-qty':'data-card-key';const delta=button.dataset.change||'1';const next=key?document.querySelector(`${scope} [${kind}="${CSS.escape(key)}"][data-change="${delta}"]`):null;if(next)next.focus();else if(document.getElementById('drawer').classList.contains('open'))document.getElementById('close-drawer').focus()}});
    document.getElementById('drawer-list').addEventListener('change',saveBag);
    document.addEventListener('delisse-bag-updated',saveBag);
    const drawer=document.getElementById('drawer');
    new MutationObserver(()=>{const open=drawer.classList.contains('open');document.querySelectorAll('main,header,footer').forEach(element=>element.inert=open)}).observe(drawer,{attributes:true,attributeFilter:['class']});
  }
})();