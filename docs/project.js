"use strict";
const find=q=>document.querySelector(q);
const range=find("#cache"),toggle=find("#switch");
const usd=n=>"$"+(n/1e6).toFixed(6).replace(/0+$/,"").replace(/\.$/,"")+(n===0?".00":"");
const set=(q,v)=>{find(q).textContent=v};
function calculate(){
 const count=Number(range.value)*100,on=toggle.getAttribute("aria-checked")==="true";
 const fresh=(10000-count)*2,cache=count*(on ? 0.5 : 2),out=4000,total=fresh+cache+out;
 const digits=n=>n.toLocaleString("en-US");
 set("#normal",digits(10000-count));set("#reads",digits(count));set("#readout",digits(count));
 set("#share",range.value+"%");set("#costin",usd(fresh));set("#costread",usd(cache));
 set("#estimate",usd(total));set("#ticker",usd(total));set("#saved",usd(24000-total));
 const perThousand=BigInt(24000-total)*1000n;
 const digitsUSD=perThousand.toString().padStart(7,"0");
 set("#volume","$"+digitsUSD.slice(0,-6)+"."+digitsUSD.slice(-6).replace(/0+$/,"").padEnd(2,"0"));
 document.querySelectorAll(".graph span").forEach((e,i)=>e.style.width=([fresh,cache,out][i]/24000*100)+"%");
 const link=find("#receipt a"),next=new URL(link.href);
 next.searchParams.set("cache",range.value);
 if(perThousand>0n)next.searchParams.set("view","volume");else next.searchParams.delete("view");
 link.textContent=perThousand>0n?"Inspect the repeated difference ↗":"Inspect the matching amounts ↗";
 if(on)next.searchParams.delete("regular");else next.searchParams.set("regular","1");
 link.href=next.href;
}
toggle.addEventListener("click",()=>{
 toggle.setAttribute("aria-checked",toggle.getAttribute("aria-checked")==="true"?"false":"true");
 calculate();
});
range.addEventListener("input",calculate);
calculate();
const copy=find("#copy");
copy.addEventListener("click",async()=>{
 try{
   await navigator.clipboard.writeText(find("#command").textContent);
   copy.textContent="Copied";
 }catch{
   const span=document.createRange();
   span.selectNodeContents(find("#command"));
   const select=window.getSelection();
   select.removeAllRanges();select.addRange(span);
   copy.textContent="Select & copy";
 }
 setTimeout(()=>{copy.textContent="Copy command"},2500);
});
const reduce=matchMedia("(prefers-reduced-motion:reduce)");
if("IntersectionObserver" in window && !reduce.matches){
 const io=new IntersectionObserver(items=>items.forEach(({isIntersecting,target})=>{
   if(isIntersecting){target.classList.remove("waiting");io.unobserve(target)}
 }),{rootMargin:"100px 0px 0px 0px"});
 document.querySelectorAll(".reveal").forEach(el=>{
    if(el.getBoundingClientRect().top>innerHeight && !el.matches(":target")){el.classList.add("waiting");io.observe(el)}
 });
 const ins=find(".intro"),sculpt=find(".instrument");
 let lastX=.5,frame=0;
 function adjust(){
   frame=0;
   if(!reduce.matches)sculpt.style.setProperty("--turn",((lastX-.5)*18).toFixed(2)+"deg");
 }
 ins.addEventListener("pointermove",e=>{
   if(e.pointerType!=="mouse")return;
   lastX=e.clientX/innerWidth;
   if(!frame)frame=requestAnimationFrame(adjust);
 });
 ins.addEventListener("pointerleave",()=>{lastX=.5;adjust()});
}
