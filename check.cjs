// npm install --no-save playwright-core, set CHROME_PATH to a local Chromium executable.
const {chromium}=require('playwright-core');
const check=require('node:assert/strict');
const demo='http://127.0.0.1:4794/?v=54';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try {
  const failures=[];
  await Promise.all([390,900,1440].map(async width=>{
   const page=await browser.newPage({viewport:{width,height:900}});
   page.setDefaultTimeout(4500);
   page.on('pageerror',err=>failures.push(err.message));
   page.on('requestfailed',req=>failures.push([req.url(),req.failure()]));
   page.on('response',res=>{if(res.status()>=400)failures.push(res.url())});
   await page.goto(demo);
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))});
   const metrics=await page.evaluate(()=>{
     const style=q=>getComputedStyle(document.querySelector(q));
     const green=style('html').getPropertyValue('--green').trim();
     const el=document.createElement('span');el.style.color=green;document.body.append(el);
     const reference=getComputedStyle(el).color;el.remove();
     const sections=[...document.querySelectorAll('main>section')].map(e=>e.getBoundingClientRect());
     return {gap:style('main').gap,gaps:sections.slice(1).map((s,i)=>Math.round(s.top-sections[i].bottom)),
       accent:['.notice b','#net','.paidNow','.earned','.keySent'].filter(q=>style(q).color!==reference),
       extra:document.documentElement.scrollWidth>innerWidth};
   });
   console.log(width,metrics);
   check.deepEqual(metrics.accent,[]);
   check.equal(metrics.extra,false);
   if(width>=881)check(await page.locator('.salesMap .paths').evaluate(svg=>{
     const dots=svg.querySelectorAll('circle'),paths=svg.querySelectorAll('path:not(.pulse)');
     return dots.length===4&&[...dots].every((dot,i)=>{
       const box=dot.getBoundingClientRect(),path=paths[i];
       const point=path.getPointAtLength(i===3?path.getTotalLength():0).matrixTransform(path.getScreenCTM());
       return Math.abs(box.width-6)<.01&&Math.abs(box.height-6)<.01&&
         Math.hypot(box.x+3-point.x,box.y+3-point.y)<.1;
     });
   }),'Round hero endpoints aligned with the connectors');
   check(metrics.gaps.every(g=>g===(width===390?56:80)));
   check.equal(await page.locator('#tiles a').count(),8);
   check(await page.evaluate(()=>{
     const first=document.querySelector('#tiles a'),next=first.nextElementSibling;
     const height=first.offsetHeight;
     return [...first.querySelectorAll('b,small')].every(e=>{
       const old=e.textContent;
       e.textContent='Длинное название товара '.repeat(20);
       const s=getComputedStyle(e);
       const ok=s.textOverflow==='ellipsis'&&s.whiteSpace==='nowrap'&&s.overflow==='hidden'&&e.clientWidth<e.scrollWidth&&first.offsetHeight===height&&next.offsetHeight===height;
       e.textContent=old;
       return ok
     });
   }));
   const click=q=>page.locator(q).click();
   await click('#filters button:nth-child(2)');
   check.equal(await page.locator('#tiles a').count(),4);
   await click('#filters button:nth-child(3)');
   check.equal(await page.locator('#tiles a').count(),4);
   await click('#filters button:first-child');
   await page.locator('#calc').scrollIntoViewIfNeeded();
   await page.waitForTimeout(1530);
   const coords=()=>page.locator('#calc .controls,.printer,.receiptBody a,#summary').evaluateAll(ns=>ns.map(n=>{const r=n.getBoundingClientRect();return [r.x,Math.round(r.y+scrollY),r.width,r.height]}));
   const initial=await coords();
   const num=async()=>Number((await page.locator('#net').textContent()).replace(/[^0-9,−-]/g,'').replace('−','-').replace(',','.'));
   check.equal(await num(),40500);
   const rate=page.locator('#rate'),cost=page.locator('#cost');
   await rate.click();
   check(await rate.evaluate(f=>f.selectionStart===f.selectionEnd&&getComputedStyle(f).outlineStyle==='none'));
   await rate.fill('');
   await rate.pressSequentially('5.25',{delay:24});
   check.equal(await rate.inputValue(),'5,25');
   await rate.press('Tab');
   await cost.pressSequentially('1234',{delay:28});
   check.equal((await cost.inputValue()).replace(/\s/g,' '),'1 234');
   check.equal(await num(),5617.5);
   check.deepEqual(await coords(),initial);
   await cost.evaluate(f=>f.setSelectionRange(2,2));
   await cost.press('Backspace');
   check.equal(await cost.inputValue(),'234');
   await cost.fill('1 234');
   await cost.evaluate(f=>f.setSelectionRange(1,1));
   await cost.press('Delete');
   check.equal(await cost.inputValue(),'134');
   await cost.fill('');
   await page.waitForTimeout(210);
   check.equal(await num(),42637.5);
   await cost.press('Enter');
   await click('.resetCalc');
   check.equal(await num(),40500);
   await page.fill('#v0','100000');await page.fill('#v1','1000');
   await page.waitForTimeout(380);
   check.equal(await num(),90000000);
   check.deepEqual(await coords(),initial);
   await page.fill('#cost','100000');
   await page.waitForTimeout(350);
   check.equal(await num(),-10000000);
   check.deepEqual(await coords(),initial);
   await click('.resetCalc');check.equal(await num(),40500);
   await page.locator('#deal').scrollIntoViewIfNeeded();
   const targets={
     buyer:[['.featured .listing','.demo-cta'],['.sbp .radio','.demo-cta'],['.demo-cta'],['.demo-cta']],
     seller:[['.demo-cta'],['.waiting'],['.send-button'],['.wallet-link']]
   };
   for(const role of ['buyer','seller']){
     await click('.roles [data-role='+role+']');
     for(let i=0;i<4;i++){
       await click('[data-step="'+i+'"]');
       check.equal(await page.locator('.scene .show').getAttribute('data-scene'),role+'-'+i);
       const hits=await page.locator('.scene .show').evaluate((panel,selectors)=>{
         const cursor=panel.querySelector('.pointer svg');
         const loop=panel.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations===Infinity);
         loop.forEach(a=>a.pause());
         return selectors.every((selector,k)=>{
          let hitBox;
          return [0,85,255].every(offset=>{
           loop.forEach(a=>a.currentTime=(k?2610:1150)+offset);
           const tip=new DOMPoint(5,5).matrixTransform(cursor.getScreenCTM());
           // The product row lifts away after release. The click stays anchored.
           if(!offset)hitBox=panel.querySelector(selector).getBoundingClientRect();
           const ring=panel.querySelector('.click-ring').getBoundingClientRect();
           return Math.hypot(tip.x-ring.x-ring.width/2,tip.y-ring.y-ring.height/2)<.5
             &&tip.x>=hitBox.left&&tip.x<=hitBox.right&&tip.y>=hitBox.top&&tip.y<=hitBox.bottom;
          });
         });
       },targets[role][i]);
       check(hits,'Missed click in '+role+'-'+i+' at '+width);
     }
   }
   const snippets=page.locator('.benefits .snippet');
   check.equal(await snippets.count(),3);
   for(const i of [0,2,1]){
     const scene=snippets.nth(i);
     await scene.hover();
     check(await scene.evaluate(el=>{
       const count=()=>el.getAnimations({subtree:true}).length;
       const started=count();
       el.click();
       return started>0&&count()===started&&getComputedStyle(el,'::before').content==='none';
     }),'One animation per preview on hover, including a click during playback');
   }
   check(await page.locator('.orderSlip').evaluate(el=>{
     const bounds=sel=>el.querySelector(sel).getBoundingClientRect();
     const line=bounds('.tearLine'),slip=bounds('.slip');
     const center=(line.bottom+slip.bottom-2.5)/2; // midpoint of the 5px serrations
     return Math.abs(line.top-bounds('.itemRow').bottom-14)<.1 &&
       Math.abs(bounds('.stateLine').top+bounds('.stateLine').height/2-center)<.5;
   }));
   const delivery=page.locator('.stockScene');
   await page.waitForFunction(()=>document.querySelector('.stockScene .ticket').getAnimations().length>0);
   check(await delivery.evaluate(card=>{
     const tracks=card.getAnimations({subtree:true});
     const opacity=sel=>Number(getComputedStyle(card.querySelector(sel)).opacity);
     tracks.forEach(a=>a.pause());
     for(let t=0;t<=1850;t+=25){
       tracks.forEach(a=>a.currentTime=t);
       if(opacity('.queued')>0&&opacity('.keySent')>0)return false;
       if(t===600&&opacity('.queued')!==1)return false;
       const transform=getComputedStyle(card.querySelector('.ticket')).transform;
       if(transform==='none')return false;
       const pose=new DOMMatrixReadOnly(transform);
       if(pose.a!==1||pose.d!==1||(t>=1030&&pose.f!==0))return false;
     }
     const ticket=card.querySelector('.ticket').getBoundingClientRect(),box=card.getBoundingClientRect();
     return card.querySelectorAll('.ticket').length===1&&opacity('.keySent')===1&&
       Math.abs(ticket.top+ticket.bottom-box.top-box.bottom)<.1&&
       Math.abs(ticket.left+ticket.right-box.left-box.right)<.1;
   }));
   for(const selector of ['.payCopy .ask','#faq .ask']){
     const questions=page.locator(selector);
     check.equal(await questions.count(),selector.startsWith('#')?5:3);
     await questions.first().scrollIntoViewIfNeeded();
     const ok=await questions.evaluateAll(async buttons=>{
       const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
       const replies=buttons.map(btn=>document.getElementById(btn.getAttribute('aria-controls')));
       const toggle=()=>buttons.forEach(btn=>btn.click());
       toggle();
       await wait(95);
       const opening=replies.every(r=>!r.inert&&r.offsetHeight>0);
       toggle();
       await wait(60);
       toggle();
       await wait(350);
       const open=replies.every(r=>!r.inert&&r.offsetHeight===r.firstElementChild.scrollHeight&&r.scrollWidth<=r.clientWidth+1);
       toggle();
       await wait(300);
       return opening&&open&&replies.every(r=>r.inert&&r.offsetHeight===0);
     });
     check(ok,'Interrupted accordion '+selector+' at '+width);
   }
   const fees=page.locator('[aria-controls=payout-fee]');
   await fees.press('Enter');
   check.equal(await fees.getAttribute('aria-expanded'),'true');
   await fees.press('Space');
   check.equal(await fees.getAttribute('aria-expanded'),'false');
   await click('[aria-controls=answer-2]');
   await click('[data-safe]');
   check(await page.locator('dialog').isVisible());
   await page.keyboard.press('Escape');
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>[...document.querySelectorAll('.benefits .snippet')].every(el=>el.disabled&&!el.getAnimations({subtree:true}).length));
   await page.locator('[aria-controls=payout-time]').evaluate(btn=>btn.click());
   check(await page.locator('#payout-time').evaluate(r=>r.offsetHeight>0&&!r.getAnimations({subtree:true}).length));
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.mini.show .pointer')).display==='none');
   await page.locator('#start').scrollIntoViewIfNeeded();
   await page.waitForTimeout(400);
   check.equal(await page.locator("#start .btn").getAttribute("href"),"https://izi.market/sell");
   check.equal(await page.locator('#start .keyboard .btn').textContent(),'Создать лот');
   await page.waitForFunction(()=>document.querySelector('.shield').currentSrc.endsWith('/shield-poster.webp'));
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.waitForFunction(()=>document.querySelector('.shield').currentSrc.endsWith('/shield-spin.webp'));
   await page.locator('.shield').evaluate(img=>img.decode());
   await page.goto(demo+'&motion=shelf#start');
   await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>document.querySelector('.shield').currentSrc.endsWith('/shield-poster.webp'));
   await page.locator('.shield').evaluate(img=>img.decode());
   check(await page.locator("#start .shelf").evaluate(el=>[...el.querySelectorAll("img")].length >= 6 && [...el.querySelectorAll("img")].every(i=>i.naturalWidth>0) && !el.getAnimations({subtree:true}).length));
   await page.close();
  }));
  check.deepEqual(failures,[]);
  console.log('Seller checks passed');
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
