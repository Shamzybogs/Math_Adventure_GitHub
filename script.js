(function(){
  var $=function(id){return document.getElementById(id)};
  var game=$('game'),qbar=$('qbar'),pad=$('pad');
  var slowT=0,mult=1,autoLeft=0,autoCd=0,used={},php=100,pmax=100,over=false,level=1,maxHp=50,hp=50,hits=0,left=10,running=false,paused=false,a=0,b=0,op='+',target=0,typed='',last=0;

  var POS={1:[370,335],2:[456,335],3:[541,335],4:[370,406],5:[456,406],6:[541,406],7:[370,485],8:[456,485],9:[541,485],0:[456,559],'⌫':[541,559]};
  // build number pad
  [1,2,3,4,5,6,7,8,9,'⌫',0].forEach(function(k){
    var el=document.createElement('button');
    el.className='btn'+(k==='⌫'?' back':'');var P=POS[k];el.style.left=P[0]/10+'%';el.style.top=P[1]/6.21+'%';el.textContent=k;
    el.setAttribute('aria-label',k==='⌫'?'Delete':String(k));
    el.addEventListener('click',function(){press(k)});
    pad.appendChild(el);
  });

  function show(id){
    document.querySelectorAll('.scr').forEach(function(s){s.classList.toggle('on',s.id===id)});
  }
  function r(n){return Math.floor(Math.random()*n)+1}

  function newQ(){
    var ops=level===1?['+']:level===2?['+','-']:['+','-','×'];
    op=ops[Math.floor(Math.random()*ops.length)];
    var max=level===1?10:level===2?20:12;
    a=r(max);b=r(op==='×'?9:max);
    if(op==='-'&&b>a){var t=a;a=b;b=t}
    target=op==='+'?a+b:op==='-'?a-b:a*b;
    typed='';draw();
  }
  function draw(){qbar.textContent=a+' '+op+' '+b+' = '+(typed||'?')}

  function press(k){
    if(!running||paused||autoLeft>0)return;
    if(k==='⌫'){typed=typed.slice(0,-1);draw();return}
    if(typed.length>=3)return;
    typed+=k;draw();
    var want=String(target);
    if(typed===want){
      addHit();
      qbar.className='ok';
      setTimeout(function(){qbar.className=''},150);
      newQ();
    }else if(typed.length>=want.length){
      qbar.className='bad';
      setTimeout(function(){qbar.className='';typed='';draw()},300);
      typed=typed; // locked until the shake finishes
    }
  }

  var SL={atk:"assets/slime-atk.png",idle:"assets/slime-idle.png",hurt:"assets/slime-hurt.png",down:"assets/slime-down.png"};
  Object.keys(SL).forEach(function(k){var i=new Image();i.src=SL[k]});
  function setSlime(k){$('slimeImg').src=SL[k]}

  function setHp(){
    $('hpBar').style.width=Math.max(0,hp/maxHp*100)+'%';
    $('hpTxt').textContent='Slime '+Math.max(0,hp)+'/'+maxHp;
  }

  function setPhp(){
    $('pBar').style.width=Math.max(0,php/pmax*100)+'%';
    $('pTxt').textContent='You '+Math.max(0,php)+'/'+pmax;
  }

  function addHit(){
    hits++;$('score').textContent='Hits: '+hits;
    if(hits%3===0){
      left+=2;
      var f=document.createElement('div');f.className='float';f.textContent='+2s';
      f.style.left='56%';f.style.top='4%';f.style.color='#1b8a2f';f.style.fontSize='4cqw';
      game.appendChild(f);setTimeout(function(){f.remove()},1200);
    }
  }

  function refreshBuffs(){
    [['bSlow','slow',slowT>0],['bDmg','dmg',mult>1],['bSafe','safe',autoLeft>0]].forEach(function(x){
      var el=$(x[0]);el.disabled=!!used[x[1]]||!running;el.classList.toggle('on',x[2]);
    });
  }

  function startRound(){
    $('result').classList.remove('on');
    hits=0;left=10;running=true;paused=false;slowT=0;mult=1;autoLeft=0;used={};refreshBuffs();
    $('score').textContent='Hits: 0';
    $('timer').className='';$('timer').textContent='10';
    newQ();last=performance.now();
    requestAnimationFrame(loop);
  }
  function loop(now){
    if(!running)return;
    var dt=(now-last)/1000;last=now;
    if(!paused){
      var rate=slowT>0?0.5:1;
      if(slowT>0){slowT-=dt;if(slowT<=0)refreshBuffs()}
      left-=dt*rate;
      if(autoLeft>0){
        autoCd-=dt;
        if(autoCd<=0){
          addHit();
          qbar.className='ok';setTimeout(function(){qbar.className=''},150);
          autoLeft--;newQ();autoCd=.45;
          if(autoLeft>0){typed=String(target);draw()}else refreshBuffs();
        }
      }
      var s=Math.max(0,Math.ceil(left));
      $('timer').textContent=s;
      $('timer').className=(s<=3?'low':'')+(slowT>0?' slow':'');
      if(left<=0){endRound();return}
    }
    requestAnimationFrame(loop);
  }

  function endRound(){
    running=false;
    autoLeft=0;slowT=0;refreshBuffs();
    var dmg=hits*5*mult;
    qbar.textContent='Attack!';
    var st=$('stick');st.classList.add('lunge','run');
    setTimeout(function(){
      var sb=$('slimeBox');
      if(dmg>0){
        sb.classList.add('hit');setSlime('hurt');
        var f=document.createElement('div');f.className='float';f.textContent='-'+dmg;
        f.style.left='78%';f.style.top='8%';game.appendChild(f);
        setTimeout(function(){f.remove();sb.classList.remove('hit')},1200);
      }
      hp-=dmg;setHp();
      if(dmg>0)setTimeout(function(){setSlime(hp<=0?'down':'idle')},450);
    },450);
    setTimeout(function(){st.classList.remove('lunge')},900);
    setTimeout(function(){st.classList.remove('run')},1350);
    var pdmg=10+level*5, slimeAlive=hp-dmg>0;
    if(slimeAlive){
      var sb2=$('slimeBox');
      setTimeout(function(){sb2.classList.add('atk');setSlime('atk')},1100);
      setTimeout(function(){
        php-=pdmg;setPhp();if(php<=0)st.classList.add('ko');
        st.classList.add('hurt');
        var f=document.createElement('div');f.className='float';f.textContent='-'+pdmg;
        f.style.left='10%';f.style.top='14%';game.appendChild(f);
        setTimeout(function(){f.remove();st.classList.remove('hurt')},1200);
      },1450);
      setTimeout(function(){sb2.classList.remove('atk');setSlime('idle')},1900);
    }
    setTimeout(function(){
      var msg;
      if(hp<=0){
        $('slimeBox').classList.add('dead');$('stick').classList.add('cheer');
        msg='<b>Slime defeated!</b>'+hits+' hits for '+dmg+' damage.<br>You recover 20 HP. A tougher slime is coming.';
        setTimeout(function(){
          level++;maxHp+=25;hp=maxHp;setHp();
          php=Math.min(pmax,php+20);setPhp();
          $('slimeBox').classList.remove('dead');setSlime('idle');$('stick').classList.remove('cheer');
        },1000);
      }else if(php<=0){
        over=true;
        msg='<b>Game over</b>The slime hit you for '+pdmg+'. You reached round '+level+'.';
        $('nextBtn').textContent='TRY AGAIN';
      }else{
        startRound();return;
      }
      $('resTxt').innerHTML=msg;
      $('result').classList.add('on');
      $('nextBtn').focus();
    },slimeAlive?2500:1500);
  }

  function reset(){level=1;maxHp=50;hp=50;setHp();setSlime('idle');$('slimeBox').classList.remove('dead');$('stick').classList.remove('ko','cheer','run');php=pmax;setPhp();over=false;$('nextBtn').textContent='NEXT ROUND';running=false;paused=false;
    $('pause').classList.remove('on');$('result').classList.remove('on')}

  $('playBtn').onclick=function(){reset();show('play');startRound()};
  $('nextBtn').onclick=function(){if(over)reset();startRound()};
  $('bSlow').onclick=function(){if(!running||paused||used.slow)return;used.slow=true;slowT=5;refreshBuffs()};
  $('bDmg').onclick=function(){if(!running||paused||used.dmg)return;used.dmg=true;mult=2;refreshBuffs()};
  $('bSafe').onclick=function(){if(!running||paused||used.safe)return;used.safe=true;autoLeft=3;autoCd=.5;typed=String(target);draw();refreshBuffs()};
  $('pauseBtn').onclick=function(){if(running){paused=true;$('pause').classList.add('on')}};
  $('resumeBtn').onclick=function(){paused=false;last=performance.now();$('pause').classList.remove('on')};
  $('quitBtn').onclick=function(){reset();show('title')};

  document.addEventListener('keydown',function(e){
    if(/^[0-9]$/.test(e.key))press(+e.key);
    else if(e.key==='Backspace')press('⌫');
    else if(e.key==='Escape'){
      if(paused)$('resumeBtn').click();else $('pauseBtn').click();
    }
  });
  setHp();setPhp();setSlime('idle');
})();
