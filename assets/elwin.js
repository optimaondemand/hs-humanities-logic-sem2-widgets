/* Professor Elwin's opening mini-lesson: Play shows the beats one at a time. Same behaviour as the Sociology card. */
(function(){var c=document.querySelector('[data-pe]');if(!c)return;c.classList.add('pe-js');
var b=[].slice.call(c.querySelectorAll('.pe-beat')),a=c.querySelector('audio'),play=c.querySelector('.pe-play'),
cnt=c.querySelector('.pe-count'),i=-1,t=null,on=false,w=b.map(function(x){return x.querySelector('.pe-say').textContent.split(/\s+/).length;}),
tot=w.reduce(function(p,q){return p+q;},0);
function show(n){i=Math.max(-1,Math.min(b.length-1,n));b.forEach(function(x,k){x.classList.toggle('pe-on',k<=i);x.classList.toggle('pe-now',k===i);});
cnt.textContent=(i+1)+' of '+b.length;}
function stop(){on=false;clearTimeout(t);if(a)a.pause();play.textContent=i>=b.length-1?'Replay':'Play';}
function step(){if(!on)return;if(i>=b.length-1){stop();return;}show(i+1);t=setTimeout(step,w[i]*400+900);}
function start(){if(i>=b.length-1)show(-1);on=true;play.textContent='Pause';
if(a){if(i<0||a.ended)a.currentTime=0;a.play().catch(function(){a=null;step();});}else step();}
if(a){a.addEventListener('timeupdate',function(){if(!on||!a.duration)return;var k=0,s=0,f;
if(b[0].hasAttribute('data-t')){for(var j=0;j<b.length;j++){if(a.currentTime+0.15>=parseFloat(b[j].getAttribute('data-t')))k=j;}}
else{f=a.currentTime/a.duration*tot;for(;k<w.length;k++){s+=w[k];if(f<s)break;}}show(Math.min(k,b.length-1));});a.addEventListener('ended',function(){show(b.length-1);stop();});
a.addEventListener('error',function(){a=null;});}
play.addEventListener('click',function(){on?stop():start();});
function seek(){if(a&&i>=0&&b[i].hasAttribute('data-t'))a.currentTime=parseFloat(b[i].getAttribute('data-t'));}
c.querySelector('.pe-back').addEventListener('click',function(){stop();show(i-1);seek();play.textContent='Play';});
c.querySelector('.pe-next').addEventListener('click',function(){stop();show(i+1);seek();});show(-1);})();
