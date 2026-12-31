'use strict';
const rows=Array.from(document.querySelectorAll('.matrix a')),sheets=Array.from(document.querySelectorAll('.working article'));
function select(i) {
 rows.forEach((link,j)=>link.setAttribute('aria-current',i===j?'true':'false'));
 sheets.forEach((sheet,j)=>sheet.hidden=j!==i);
}
select(Math.max(0,sheets.findIndex(s=>'#'+s.id===location.hash)));
rows.forEach((row,i)=>{
 row.setAttribute('aria-controls',sheets[i].id);
 row.addEventListener('click',e=>{e.preventDefault();select(i)});
 row.addEventListener('keydown',e=>{
  if(e.key===' '){e.preventDefault();select(i)}
  if(!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();const next=(i+(e.key==='ArrowUp'?-1:1)+rows.length)%rows.length;
  rows[next].focus();select(next)
 })
});
document.querySelector('#print').addEventListener('click',()=>window.print());
