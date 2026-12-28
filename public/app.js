(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let power=50,mode='Healing',recognition=null,listening=false,hyperTimer=null,cooldownTimer=null,hyperEnds=0,cooldownEnds=0,activeEnds=0,activeTimer=null,activeMilestone=false,webs=8,shield=100,sense='Standby',effects=true,chatHistory=[],selectedVoice='';
const events=[];
const cfg={voice:true,sound:true,reduced:false,rate:1};
function logEvent(t){const stamp=new Date().toLocaleTimeString();events.unshift({stamp,t});events.splice(35);renderEvents()}
function renderEvents(){const el=$('#eventHistory');if(el)el.innerHTML=events.map(x=>'<div class="historyitem"><time>'+x.stamp+'</time><span>'+esc(x.t)+'</span></div>').join('')||'<p class="muted">No activity yet.</p>'}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let ttsVoices=[];let ttsReady=false;
function loadTtsVoices(){if(!('speechSynthesis'in window))return;ttsVoices=speechSynthesis.getVoices()||[];ttsReady=ttsVoices.length>0;populateVoiceChoices()}
function populateVoiceChoices(){
 const select=$('#voiceChoice');if(!select)return;let voices=[];
 try{const native=window.SpideyNativeTts;if(native&&typeof native.getVoices==='function'){const list=JSON.parse(native.getVoices()||'[]');if(Array.isArray(list))voices=list.map(v=>({name:v.name,lang:v.lang||'unknown'}));}}catch{}
 if(!voices.length)voices=ttsVoices.map(v=>({name:v.name,lang:v.lang||'unknown'}));
 const keep=selectedVoice||localStorage.getItem('spidey-voice-name')||'';select.innerHTML='';
 const def=document.createElement('option');def.value='';def.textContent='System default voice';select.append(def);
 voices.forEach(v=>{const o=document.createElement('option');o.value=v.name;o.textContent=v.name+' ('+v.lang+')';select.append(o)});
 selectedVoice=voices.some(v=>v.name===keep)?keep:'';select.value=selectedVoice;
 if(selectedVoice&&window.SpideyNativeTts?.setVoice)try{window.SpideyNativeTts.setVoice(selectedVoice)}catch{}
}
if('speechSynthesis'in window){loadTtsVoices();speechSynthesis.onvoiceschanged=loadTtsVoices}
function say(t){
 if(!cfg.voice)return;
 const text=String(t||'').trim();if(!text)return;
 const status=$('#aiStatus');
 const native=window.SpideyNativeTts;
 if(native&&typeof native.speak==='function'){
  try{if(selectedVoice&&native.setVoice)native.setVoice(selectedVoice);const result=native.speak(text,Number(cfg.rate)||1,.94);if(result!=='UNAVAILABLE'){if(status)status.textContent='JARVIS voice queued through Android Text-to-Speech.';return;}}catch(e){if(status)status.textContent='Native speech issue: '+(e.message||'unknown')+'; trying browser speech.';}
 }
 if(!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window)){
  if(status)status.textContent='Speech output is unavailable. Install or enable an Android Text-to-speech engine in system settings.';return;
 }
 const synth=window.speechSynthesis;
 try{
  synth.cancel();synth.resume();loadTtsVoices();
  const u=new SpeechSynthesisUtterance(text);u.lang='en-IN';u.rate=cfg.rate;u.pitch=.94;u.volume=1;
  const voice=ttsVoices.find(v=>/^en-IN$/i.test(v.lang))||ttsVoices.find(v=>/^en-(GB|US)$/i.test(v.lang))||ttsVoices.find(v=>/^en/i.test(v.lang));
  if(voice)u.voice=voice;
  u.onstart=()=>{if(status)status.textContent='JARVIS speaking'+(voice?' • '+voice.name:'')+'.'};
  u.onend=()=>{if(status)status.textContent='JARVIS voice ready.'};
  u.onerror=e=>{if(status)status.textContent='Speech error: '+(e.error||'unknown')+'. Check the Android Text-to-speech engine.';logEvent('Speech output error: '+(e.error||'unknown'))};
  synth.speak(u);setTimeout(()=>{if(synth.paused)synth.resume()},300);
 }catch(e){if(status)status.textContent='Unable to start JARVIS speech: '+(e.message||'unknown error');}
}
window.onSpideyTtsState=function(state){
 const s=$('#aiStatus');if(!s)return;
 if(state==='started')s.textContent='JARVIS speaking through Android Text-to-speech.';
 else if(state==='done')s.textContent='JARVIS voice ready.';
 else if(state==='error')s.textContent='Android Text-to-speech reported an output error. Check the system TTS engine and audio volume.';
};
window.onSpideyTtsReady=function(ok,detail){
 const s=$('#aiStatus');if(s)s.textContent=ok?'Native Android voice engine ready.':('Android voice engine unavailable: '+(detail||'check system Text-to-speech settings')+'.');
 populateVoiceChoices();
 logEvent(ok?'Native Android Text-to-speech ready':'Native Android Text-to-speech unavailable');
};
function tone(freq=520,duration=.12){if(!cfg.sound)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.frequency.value=freq;o.type='sine';g.gain.setValueAtTime(.045,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+duration);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+duration);o.onended=()=>c.close()}catch{}}
function addMsg(who,t){const p=document.createElement('p');p.className='msg '+who;p.textContent=(who==='bot'?'SPIDEY: ':'YOU: ')+t;$('#log')?.append(p);if($('#log'))$('#log').scrollTop=$('#log').scrollHeight}
function announce(t){addMsg('bot',t);say(t);logEvent(t)}
function setPower(n,quiet=false){power=Math.max(0,Math.min(100,Math.round(Number(n)||0)));['#power','#power2'].forEach(s=>{if($(s))$(s).value=power});['#powerText','#powerText2'].forEach(s=>{if($(s))$(s).textContent=power+'%'});['#ring','#page-power .ring'].forEach(s=>{if($(s))$(s).style.background='conic-gradient(#48e6ae '+power+'%,#263653 0)'});['#ringText','#ringText2'].forEach(s=>{if($(s))$(s).textContent=power});if($('#powerLabel'))$('#powerLabel').textContent=power>75?'MAX OUTPUT':power>50?'ENHANCED OUTPUT':power<26?'LOW OUTPUT':'BALANCED OUTPUT';if(!quiet){tone(420+power*5);announce('Virtual suit output set to '+power+' percent.')} }
function timerText(ms){const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function tickTimers(){const now=Date.now();if(hyperEnds){const left=hyperEnds-now;if(left<=0){hyperEnds=0;clearInterval(hyperTimer);hyperTimer=null;startCooldown();$('#modeTimer').textContent='CRITICAL ALERT';if($('#modeTimer2'))$('#modeTimer2').textContent='CRITICAL ALERT';$('#suitState').textContent='VIRTUAL ALERT';$('#systemLine').textContent='MULTIPLE VIRTUAL ORGAN SYSTEMS OFFLINE';$('#avatarStage')?.classList.add('alert');$('#scannerStage')?.classList.add('alert');announce('Warning. Multiple virtual organ systems have failed in the simulation. This is a fictional game alert.');}else{$('#modeTimer').textContent=timerText(left);if($('#modeTimer2'))$('#modeTimer2').textContent=timerText(left)}}else if(activeEnds){const left=activeEnds-now;const total=mode==='Extreme Healing'?600000:1800000;if((mode==='Healing'||mode==='Extreme Healing')&&!activeMilestone&&left<=total/2){activeMilestone=true;announce('50% healing done.')}if(left<=0){activeEnds=0;clearInterval(activeTimer);activeTimer=null;$('#modeTimer').textContent='COMPLETE';if($('#modeTimer2'))$('#modeTimer2').textContent='COMPLETE';if(mode==='Healing'||mode==='Extreme Healing'){announce('100% healing done.');$('#suitState').textContent='FULLY RESTORED'}else if(mode==='Medium Mode'){triggerVirtualOrganFailures(7,'Medium Mode')}else if(mode==='Lower Power'){triggerVirtualOrganFailures(2,'Lower Power')}else announce(mode+' sequence complete.');}else{$('#modeTimer').textContent=timerText(left);if($('#modeTimer2'))$('#modeTimer2').textContent=timerText(left)}}else if(cooldownEnds){const left=cooldownEnds-now;if(left<=0){cooldownEnds=0;clearInterval(cooldownTimer);cooldownTimer=null;$('#modeTimer').textContent='READY';if($('#modeTimer2'))$('#modeTimer2').textContent='READY';$('#coolValue').textContent='Ready';announce('Cooldown complete. Hyper mode is ready.')}else{$('#modeTimer').textContent='COOLDOWN '+timerText(left);if($('#modeTimer2'))$('#modeTimer2').textContent='COOLDOWN '+timerText(left);$('#coolValue').textContent=timerText(left)}}}
function triggerVirtualOrganFailures(count,modeName){const organs=['Heart','Lungs','Liver','Kidneys','Stomach','Pancreas','Spleen','Intestines','Thyroid','Bladder','Appendix','Gallbladder'];const shuffled=[...organs];for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}const failed=shuffled.slice(0,count);const results=$('#scanResults');if(results)results.innerHTML=failed.map(name=>'<div>'+esc(name.toUpperCase())+' <b class="failed">VIRTUAL OFFLINE</b></div>').join('')+'<p class="disclaimer">Fictional simulator alert only — no real organ status is measured.</p>';$('#systemLine').textContent=count+' VIRTUAL ORGAN SYSTEMS OFFLINE';$('#suitState').textContent='SIMULATION ALERT';$('#avatarStage')?.classList.add('alert');$('#scannerStage')?.classList.add('alert');announce('JARVIS warning. '+count+' virtual organ systems are offline after '+modeName+'. Affected systems: '+failed.join(', ')+'. This is a fictional simulation alert.');}
function startCooldown(){cooldownEnds=Date.now()+60000;$('#modeTimer').textContent='COOLDOWN 01:00';if($('#modeTimer2'))$('#modeTimer2').textContent='COOLDOWN 01:00';$('#coolValue').textContent='01:00';if(!cooldownTimer)cooldownTimer=setInterval(tickTimers,250)}
function setMode(m,quiet=false){if(m==='Hyper Power'&&cooldownEnds>Date.now()){announce('Hyper mode is cooling down. Please wait.');return}clearInterval(hyperTimer);clearInterval(activeTimer);hyperEnds=0;activeEnds=0;activeMilestone=false;mode=m;const map={'Healing':['Recovery sequence • 30 minutes',50],'Medium Mode':['Balanced virtual output • 30 minutes',50],'Extreme Healing':['Extreme recovery sequence • 10 minutes',0],'Lower Power':['Low-output sequence • 1 hour',25],'Higher Power':['Enhanced suit simulation',75],'Hyper Power':['Maximum visual effects • five-minute sequence',100]};$('#modeName').textContent=m;$('#modeTag').textContent=m.toUpperCase();$('#modeDesc').textContent=map[m][0];$('#suitState').textContent=m==='Hyper Power'?'HYPER':m==='Extreme Healing'?'RECOVERY':'STABLE';setPower(map[m][1],true);$('#avatarStage')?.classList.toggle('hyper',m==='Hyper Power');$('#avatarStage')?.classList.remove('alert');if(m==='Hyper Power'){hyperEnds=Date.now()+300000;$('#timerLabel').textContent='HYPER TIME LEFT';hyperTimer=setInterval(tickTimers,250);tickTimers()}else if(m==='Healing'||m==='Extreme Healing'||m==='Medium Mode'||m==='Lower Power'){const duration=m==='Extreme Healing'?600000:m==='Lower Power'?3600000:1800000;activeEnds=Date.now()+duration;$('#timerLabel').textContent=m==='Healing'||m==='Extreme Healing'?'HEALING TIME LEFT':'MODE TIME LEFT';activeTimer=setInterval(tickTimers,1000);tickTimers()}else{$('#timerLabel').textContent='MODE TIMER';$('#modeTimer').textContent='ACTIVE'}if(!quiet){tone(m==='Hyper Power'?880:500);announce(m+' activated. '+map[m][0]+'.')}}
function report(){const zones=['Head zone','Core zone','Left arm','Right arm','Left leg','Right leg'];const vals=['Stable','Ready','Charged','Standby','Cool effect','Glow effect'];const rows=zones.map(z=>z+' — '+vals[Math.floor(Math.random()*vals.length)]);const t=rows.join(' · ')+' · Shield '+(80+Math.floor(Math.random()*21))+'% · Virtual power '+power+'%. These are generated game values only.';$('#reportText').textContent=t;const h=$('#reportHistory');if(h){const d=document.createElement('div');d.className='historyitem';d.textContent=new Date().toLocaleString()+' — '+t;h.prepend(d)}addMsg('bot','Avatar report generated. All readings are fictional game values.');logEvent('Avatar scan report generated');tone(680)}
function scan(){const stage=$('.page.active #scannerStage')||$('.page.active #avatarStage')||$('#avatarStage');stage?.classList.add('scanning');const scanLabel=stage?.querySelector('#scanLabel');if(scanLabel)scanLabel.textContent='SCANNING AVATAR…';const names=['HEAD','CORE','LEFT ARM','RIGHT ARM','LEFT LEG','RIGHT LEG','SHIELD GRID','ENERGY CELL'];let i=0;const results=$('#scanResults');if(results)results.innerHTML=names.map(n=>'<div>'+n+' <b>SCANNING</b></div>').join('');const interval=setInterval(()=>{if(results&&results.children[i])results.children[i].querySelector('b').textContent=['READY','STABLE','CHARGED','ONLINE'][Math.floor(Math.random()*4)];i++;if(i>=names.length){clearInterval(interval);stage?.classList.remove('scanning');if(scanLabel)scanLabel.textContent='SCAN COMPLETE';report();announce('Avatar scan complete. Fictional game systems nominal.')}},380);tone(760,.2);logEvent('Avatar scan sequence started')}
function action(a){if(a==='scan'){scan();return}if(a==='sense'){sense='Active';$('#senseValue').textContent='Active';$('#systemLine').textContent='SPIDER SENSE: ALERT PULSE';$('#avatarStage')?.classList.add('alert');setTimeout(()=>$('#avatarStage')?.classList.remove('alert'),1800);tone(980,.25);announce('Spider-sense simulation activated. Alert pulse detected.');return}if(a==='web'){if(webs<=0){announce('Virtual web cartridges empty. Reloading.');webs=8}else webs--;$('#webValue').textContent=webs+' / 8';$('#systemLine').textContent='WEB SHOOTER: LAUNCH SEQUENCE';$('#avatarStage')?.classList.add('webshot');setTimeout(()=>$('#avatarStage')?.classList.remove('webshot'),900);tone(320,.2);announce('Virtual web shooter fired. '+webs+' cartridges remaining.');return}if(a==='shield'){shield=Math.max(0,shield-3);$('#shieldValue').textContent=shield+'%';$('#systemLine').textContent='SHIELD GRID: '+shield+'%';announce('Virtual shield deployed. Integrity '+shield+' percent.');return}if(a==='boost'){setPower(Math.min(100,power+10),true);$('#avatarStage')?.classList.add('hyper');setTimeout(()=>$('#avatarStage')?.classList.remove('hyper'),1200);announce('Suit boost simulation engaged. Output '+power+' percent.');return}if(a==='stop'){stopAll();return}}
function stopAll(){stopListen();if('speechSynthesis'in window)speechSynthesis.cancel();try{window.SpideyNativeTts?.stop()}catch{}effects=false;$('#systemLine').textContent='ALL VIRTUAL EFFECTS STOPPED';$('#avatarStage')?.classList.remove('hyper','alert','webshot','scanning');announce('All simulation effects stopped.');tone(220)}
function navigate(page){$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));$$('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));const labels={dashboard:['Command centre','Your suit. Your simulation. Your commands.'],systems:['Systems Bay','Fifty interactive fictional suit modules.'],power:['Power modes','Configure virtual output and timed modes.'],scanner:['3D avatar scanner','Rotate and inspect your fictional suit model.'],heart:['3D heart simulator','Rotate the fictional heart core model and inspect game status.'],reports:['Reports & logs','Review generated mission activity.'],shortcuts:['Voice shortcuts','Command SPIDEY hands-free.'],settings:['Settings','Tune your command centre experience.']};$('#pageTitle').textContent=labels[page][0];$('#pageSubtitle').textContent=labels[page][1]}
const systemCatalog=[["adaptive-visor","Adaptive Visor","OPTICS","Suit visor overlay"],["heads-up-display","Heads-up Display","OPTICS","Floating status and mission HUD"],["night-vision","Night Vision","OPTICS","Fictional low-light filter"],["thermal-vision","Thermal Vision","OPTICS","Fictional heat-map filter"],["xray-overlay","X-ray Overlay","OPTICS","Transparent anatomy view for the game"],["target-marker","Target Marker","OPTICS","Marks game objects and scan points"],["motion-tracker","Motion Tracker","SENSORS","Animated movement radar"],["environment-scanner","Environment Scanner","SENSORS","Virtual surroundings scan"],["audio-radar","Audio Radar","SENSORS","Sound direction visualization"],["spider-sense-amplifier","Spider-Sense Amplifier","SENSORS","Pulsing proximity alert"],["suit-cooling","Suit Cooling","THERMAL","Reduces fictional suit heat"],["heat-sink","Heat Sink","THERMAL","Cooling animation and heat buffer"],["power-regulator","Power Regulator","THERMAL","Smooths virtual output"],["overload-limiter","Overload Limiter","THERMAL","Limits simulated power spikes"],["hyper-stabilizer","Hyper Stabilizer","THERMAL","Stabilizes Hyper Mode effects"],["emergency-reboot","Emergency Reboot","THERMAL","Resets virtual suit systems"],["energy-shield","Energy Shield","DEFENSE","Animated protective energy field"],["kinetic-barrier","Kinetic Barrier","DEFENSE","Holographic barrier effect"],["web-cartridge-monitor","Web Cartridge Monitor","GADGETS","Displays virtual cartridge count"],["web-reload-system","Web Reload System","GADGETS","Refills game web cartridges"],["web-trajectory-simulator","Web Trajectory Simulator","GADGETS","Projects a virtual web arc"],["grapple-assist","Grapple Assist","GADGETS","Fictional anchor-line trainer"],["hologram-decoy","Hologram Decoy","GADGETS","Creates a holographic decoy"],["stealth-camouflage","Stealth Camouflage","GADGETS","Suit opacity and shimmer effect"],["light-bending","Light Bending","GADGETS","Refraction shader effect"],["cloaking-display","Cloaking Display","GADGETS","Cloak visualizer"],["suit-diagnostics","Suit Diagnostics","ANATOMY","Game-only system diagnostics"],["body-anatomy-scanner","Body Anatomy Scanner","ANATOMY","Interactive 3D anatomy scan"],["heart-core-simulator","Heart Core Simulator","ANATOMY","Fictional animated heart core"],["organ-status-board","Organ Status Board","ANATOMY","Shows 18 game organ markers"],["artery-overlay","Artery Overlay","ANATOMY","Shows red vessel branches"],["vein-overlay","Vein Overlay","ANATOMY","Shows blue vessel branches"],["skeleton-overlay","Skeleton Overlay","ANATOMY","Shows the fictional bone structure"],["muscle-map","Muscle Map","ANATOMY","Highlights anatomical muscle groups"],["nerve-network","Nerve Network","ANATOMY","Animated signal pathways"],["lung-effect-visualizer","Lung Effect Visualizer","ANATOMY","Animated lung model"],["brain-wave-visualizer","Brain Wave Visualizer","ANATOMY","Fictional neural display"],["power-flow-map","Power Flow Map","SYSTEMS","Shows suit energy routing"],["battery-telemetry","Battery Telemetry","SYSTEMS","Displays simulated suit charge"],["cooling-fan-animation","Cooling Fan Animation","SYSTEMS","Shows cooling system activity"],["flight-mode-visualizer","Flight Mode Visualizer","MOVEMENT","Fictional flight HUD"],["landing-assist-simulator","Landing Assist Simulator","MOVEMENT","Landing timing mini-simulation"],["wall-crawl-simulator","Wall-Crawl Simulator","MOVEMENT","Wall movement game visualizer"],["web-swing-simulator","Web-Swing Simulator","MOVEMENT","Swing-path training visualizer"],["reflex-training","Reflex Training","TRAINING","Timed reaction mini-game"],["balance-assist","Balance Assist","TRAINING","Balance meter mini-game"],["parkour-training","Parkour Training","TRAINING","Movement pattern practice"],["mission-timer","Mission Timer","MISSION","Mission countdown and stopwatch"],["mission-recorder","Mission Recorder","MISSION","Records local in-game events"],["voice-command-console","Voice Command Console","MISSION","Shows recognized voice commands"]];
const systemStates={};
try{Object.assign(systemStates,JSON.parse(localStorage.getItem('spidey-system-states')||'{}'))}catch{}
function renderSystems(){
 const grid=$('#systemsGrid');if(!grid)return;const groups={};systemCatalog.forEach(item=>(groups[item[2]]??=[]).push(item));
 grid.innerHTML=Object.entries(groups).map(([group,items])=>'<section class="system-group"><div class="system-group-title">'+esc(group)+'</div><div class="system-tile-grid">'+items.map(item=>'<button class="system-tile '+(systemStates[item[0]]?'on':'')+'" data-system="'+item[0]+'"><span class="system-tile-led"></span><b>'+esc(item[1])+'</b><small>'+esc(item[3])+'</small><em>'+(systemStates[item[0]]?'ONLINE':'STANDBY')+'</em></button>').join('')+'</div></section>').join('');
 const count=$('#systemCount');if(count)count.textContent=Object.values(systemStates).filter(Boolean).length+' / 50 ONLINE';
}
function toggleSystem(id,force){
 const item=systemCatalog.find(x=>x[0]===id);if(!item)return false;const state=typeof force==='boolean'?force:!systemStates[id];systemStates[id]=state;
 try{localStorage.setItem('spidey-system-states',JSON.stringify(systemStates))}catch{}
 const tile=$('#systemsGrid [data-system="'+id+'"]');if(tile){tile.classList.toggle('on',state);const em=tile.querySelector('em');if(em)em.textContent=state?'ONLINE':'STANDBY'}
 const count=$('#systemCount');if(count)count.textContent=Object.values(systemStates).filter(Boolean).length+' / 50 ONLINE';logEvent(item[1]+' '+(state?'enabled':'disabled'));return state;
}
function setAnatomyLayer(layer,enabled){window.SpideyAnatomyLayers=window.SpideyAnatomyLayers||{};window.SpideyAnatomyLayers[layer]=enabled;$$('[data-layer="'+layer+'"]').forEach(b=>b.classList.toggle('active',enabled));announce((enabled?'Showing ':'Hiding ')+layer+' in the 3D anatomy hologram.');}
const additionalVoiceCommands=["Open systems","Activate visor","Deactivate visor","Toggle heads-up display","Activate night vision","Activate thermal vision","Activate X-ray mode","Activate stealth mode","Activate hologram decoy","Activate Spider-Sense","Scan heart","Show arteries","Hide arteries","Show veins","Hide veins","Show organs","Hide organs","Deploy shield","Reload web cartridges","Show mission report"];
function runAdditionalCommand(t){
 if(t.includes('open systems')||t.includes('systems bay')){navigate('systems');renderSystems();announce('Systems Bay opened. Fifty suit modules are available.');return true}
 const layerRules=[['arteries','show arteries',true],['arteries','hide arteries',false],['veins','show veins',true],['veins','hide veins',false],['organs','show organs',true],['organs','hide organs',false],['skeleton','show skeleton',true],['skeleton','hide skeleton',false]];
 for(const [layer,phrase,state] of layerRules)if(t.includes(phrase)){setAnatomyLayer(layer,state);return true}
 if(t.includes('scan heart')){navigate('heart');updateHeartMonitor();announce('Opening the interactive 3D heart core.');return true}
 if(t.includes('show mission report')||t.includes('mission report')){navigate('reports');report();return true}
 if(t.includes('reload web cartridges')){webs=8;$('#webValue').textContent='8 / 8';toggleSystem('web-reload-system',true);announce('Virtual web cartridges reloaded.');return true}
 const rules=[
  {phrases:['activate visor','turn on visor'],id:'adaptive-visor',state:true},
  {phrases:['deactivate visor','turn off visor'],id:'adaptive-visor',state:false},
  {phrases:['toggle heads up display','toggle hud'],id:'heads-up-display'},
  {phrases:['activate night vision','turn on night vision'],id:'night-vision',state:true},
  {phrases:['activate thermal vision','turn on thermal vision'],id:'thermal-vision',state:true},
  {phrases:['activate x ray mode','turn on x ray','x-ray overlay'],id:'xray-overlay',state:true},
  {phrases:['activate stealth mode','stealth camouflage'],id:'stealth-camouflage',state:true},
  {phrases:['activate hologram decoy','hologram decoy'],id:'hologram-decoy',state:true},
  {phrases:['activate spider sense','spider sense'],id:'spider-sense-amplifier',state:true},
  {phrases:['deploy shield','energy shield'],id:'energy-shield',state:true}
 ];
 for(const rule of rules)if(rule.phrases.some(p=>t.includes(p))){const on=toggleSystem(rule.id,rule.state);announce(systemCatalog.find(x=>x[0]===rule.id)[1]+' '+(on?'enabled':'disabled')+'.');if(rule.id==='energy-shield')action('shield');if(rule.id==='spider-sense-amplifier')action('sense');return true}
 return false;
}
async function command(raw){
 const t=raw.toLowerCase().trim();if(!t)return;addMsg('user',raw);
 let n=t.match(/(?:power|set power)(?:\\s+to)?\\s+(\\d{1,3})/);if(n){setPower(+n[1]);return}
 if(runAdditionalCommand(t))return;
 if(t.includes('open dashboard')||t.includes('go home')){navigate('dashboard');announce('Dashboard opened.');return}
 if(t.includes('open heart')||t.includes('heart monitor')){navigate('heart');updateHeartMonitor();return}
 if(t.includes('open scanner')||t.includes('body scan')){navigate('scanner');scan();return}
 if(t.includes('open report')){navigate('reports');return}
 if(t.includes('open setting')){navigate('settings');return}
 if(t.includes('extreme healing'))return setMode('Extreme Healing');
 if(t.includes('medium mode')||t==='medium')return setMode('Medium Mode');
 if(t.includes('healing')||t.includes('recovery mode'))return setMode('Healing');
 if(t.includes('lower power'))return setMode('Lower Power');
 if(t.includes('higher power'))return setMode('Higher Power');
 if(t.includes('hyper'))return setMode('Hyper Power');
 if(t.includes('scan')||t.includes('body report')||t.includes('report')){scan();return}
 if(t.includes('energy')||t.includes('status')){announce('Virtual suit output is '+power+' percent. Current mode is '+mode+'.');return}
 if(t.includes('spider sense'))return action('sense');
 if(t.includes('web shooter')||t==='web')return action('web');
 if(t.includes('shield'))return action('shield');
 if(t.includes('boost'))return action('boost');
 if(t.includes('stop everything')||t==='stop')return stopAll();
 chatHistory.push({role:'user',content:raw});chatHistory=chatHistory.slice(-12);
 const endpoint=window.SPIDEY_AI_ENDPOINT||'https://spidey-ai-api.rgaur8321.workers.dev';
 try{
  $('#aiStatus').textContent='Contacting Cloudflare AI…';
  const r=await fetch(endpoint+'/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:raw,messages:chatHistory,context:{power,mode,heat:Math.round(window.SpideySuitHeat||0)}})});
  const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||('Cloud AI request failed (HTTP '+r.status+').'));
  if(typeof d.reply!=='string'||!d.reply.trim())throw new Error(d.error||'Cloudflare AI returned an empty reply.');
  const answer=d.reply.trim();chatHistory.push({role:'assistant',content:answer});chatHistory=chatHistory.slice(-12);addMsg('bot',answer);say(answer);logEvent('Cloudflare AI response received');
 }catch(err){const answer='Cloudflare AI error: '+(err&&err.message?err.message:'Unable to reach the AI service.');addMsg('bot',answer);say('I could not reach my Cloudflare AI service. '+(err&&err.message?err.message:'Please try again.'));logEvent(answer);$('#aiStatus').textContent=answer}
}
function stopListen(){listening=false;if(recognition){try{recognition.onend=null;recognition.stop()}catch{}recognition=null}$('#micState').textContent='MIC OFF';$('#listen').textContent='Start listening';$('#aiStatus').textContent='Microphone off.'}
$('#stop').onclick=stopListen;
async function requestMicPermission(){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('Microphone access is unavailable in this app runtime.');
 const stream=await navigator.mediaDevices.getUserMedia({audio:true});
 stream.getTracks().forEach(track=>track.stop());
}
$('#listen').onclick=async()=>{
 if(listening){stopListen();return}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){$('#aiStatus').textContent='Speech recognition is not supported here. Use typed commands.';return}
 $('#aiStatus').textContent='Requesting microphone permission…';
 $('#listen').disabled=true;
 try{
  await requestMicPermission();
  recognition=new SR();recognition.lang='en-IN';recognition.continuous=true;recognition.interimResults=false;
  recognition.onresult=e=>{const r=e.results[e.results.length-1];if(r.isFinal)command(r[0].transcript)};
  recognition.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){stopListen();$('#micState').textContent='MIC BLOCKED';$('#aiStatus').textContent='Microphone permission denied. Allow it in Android App info > Permissions.';announce('Microphone permission is required. Please allow it in Android settings.')}else{$('#aiStatus').textContent='Mic issue: '+e.error+'. Check microphone permission.'}};
  recognition.onend=()=>{if(listening&&document.visibilityState==='visible'){try{recognition.start()}catch{stopListen()}}};
  listening=true;$('#micState').textContent='LISTENING';$('#listen').textContent='Listening…';$('#aiStatus').textContent='Microphone permission granted. Listening while SPIDEY is open and visible.';
  recognition.start();
 }catch(err){
  $('#micState').textContent='MIC OFF';$('#listen').textContent='Start listening';
  $('#aiStatus').textContent=err&&err.name==='NotAllowedError'?'Microphone permission denied. Allow microphone access in Android App info > Permissions.':(err.message||'Unable to access microphone.');
 }finally{$('#listen').disabled=false}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&listening)stopListen()});window.addEventListener('pagehide',stopListen);
$('#power').oninput=e=>{setPower(e.target.value,true)};$('#power2').oninput=e=>{setPower(e.target.value,true)};$('#apply').onclick=()=>setPower(power);$('#apply2').onclick=()=>setPower(power);$$('[data-step]').forEach(b=>b.onclick=()=>setPower(power+(+b.dataset.step)));$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$$('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));$$('#nav button').forEach(b=>b.onclick=()=>navigate(b.dataset.page));$('#report').onclick=report;$('#report2').onclick=report;$('#systemsGrid')?.addEventListener('click',e=>{const b=e.target.closest('[data-system]');if(!b)return;const id=b.dataset.system,on=toggleSystem(id);const item=systemCatalog.find(x=>x[0]===id);announce(item[1]+' '+(on?'online':'offline')+'.');});$('[data-layer]').forEach(b=>b.onclick=()=>setAnatomyLayer(b.dataset.layer,!b.classList.contains('active')));$('#clearLog').onclick=()=>{$('#eventHistory').innerHTML='';events.length=0;renderEvents()};$('#chatForm').onsubmit=e=>{e.preventDefault();const v=$('#chatInput').value.trim();if(v){$('#chatInput').value='';command(v)}};
$('#voiceReply').onchange=e=>cfg.voice=e.target.checked;$('#soundFx').onchange=e=>cfg.sound=e.target.checked;$('#reducedMotion').onchange=e=>{cfg.reduced=e.target.checked;document.body.classList.toggle('reduced',cfg.reduced)};$('#speechRate').oninput=e=>cfg.rate=+e.target.value;$('#voiceChoice')?.addEventListener('change',e=>{selectedVoice=e.target.value;try{localStorage.setItem('spidey-voice-name',selectedVoice)}catch{}try{window.SpideyNativeTts?.setVoice(selectedVoice)}catch{}if(selectedVoice)announce('Voice changed to '+selectedVoice+'.');});$('#testSound').onclick=()=>tone(660,.25);$('#testVoice').onclick=()=>{if(!cfg.voice){cfg.voice=true;$('#voiceReply').checked=true}say('JARVIS voice test. If you can hear this in your connected headset, audio output is working.');};$('#resetApp').onclick=()=>{clearInterval(hyperTimer);clearInterval(cooldownTimer);clearInterval(activeTimer);hyperEnds=cooldownEnds=activeEnds=0;webs=8;shield=100;setMode('Healing',true);$('#webValue').textContent='8 / 8';$('#shieldValue').textContent='100%';$('#coolValue').textContent='Ready';$('#modeTimer').textContent='READY';$('#modeTimer2').textContent='READY';announce('Simulation reset to default settings.')};

/* Persistent fictional avatar-integrity simulation */
const integrityStoreKey='spidey-avatar-sim-v1';
let simState={health:100,elapsed:{'Hyper Power':0,'Medium Mode':0,'Lower Power':0,'Healing':0,'Extreme Healing':0},active:'Healing',healFrom:100,healAnnounced:false,failed:false,hyperUses:0,heartFailed:false,hyperMilestones:0,last:Date.now()};
try{const saved=JSON.parse(localStorage.getItem(integrityStoreKey)||'null');if(saved&&typeof saved.health==='number'){simState={...simState,...saved,elapsed:{...simState.elapsed,...saved.elapsed},last:Date.now()}}}catch{}
function saveSim(){try{localStorage.setItem(integrityStoreKey,JSON.stringify(simState))}catch{}}
function updateHeartMonitor(){const u=$('#hyperUseCount');if(u)u.textContent=(simState.hyperUses||0)+' / 10';const s=$('#heartState');if(s)s.textContent=simState.heartFailed?'VIRTUAL CORE STOPPED':(simState.active==='Hyper Power'&&(simState.elapsed['Hyper Power']||0)>=480000?'VIRTUAL CORE SLOWDOWN':'SIMULATED NORMAL');const st=$('#heartMonitorStatus');if(st)st.textContent=simState.heartFailed?'SIMULATION ALERT':(simState.active==='Hyper Power'&&(simState.elapsed['Hyper Power']||0)>=480000?'CORE SLOWDOWN':'SYSTEM STABLE');
 window.SpideyHeartStopped=!!simState.heartFailed;window.SpideyHeartPulseRate=simState.heartFailed?0:(simState.active==='Hyper Power'&&(simState.elapsed['Hyper Power']||0)>=480000?0.62:3.2);
 const hs=$('#hyperHeartStatus');if(hs)hs.textContent=simState.heartFailed?'PULSE STOPPED — SIMULATION PAUSED':(simState.active==='Hyper Power'&&(simState.elapsed['Hyper Power']||0)>=480000?'SLOWDOWN — HYPER MODE 08:00+':'NORMAL GAME PULSE');const im=$('#heartModelCanvas');if(im)im.classList.toggle('heart-failed',!!simState.heartFailed);}
function renderIntegrity(){
 const n=Math.max(0,Math.min(100,Math.round(simState.health)));
 ['#integrityValue','#integrityValue2'].forEach(s=>{const e=$(s);if(e)e.textContent=n+'%'});
 ['#integrityFill','#integrityFill2'].forEach(s=>{const e=$(s);if(e)e.style.width=n+'%'});
 ['#integrityBar','#integrityBar2'].forEach(s=>{const e=$(s);if(e)e.setAttribute('aria-valuenow',String(n))});
}
function damageAvatar(amount,reason){
 if(simState.failed||simState.health<=0)return;
 simState.health=Math.max(0,simState.health-amount);
 announce('JARVIS alert. Fictional avatar integrity reduced by '+amount+' percent. Current avatar integrity '+Math.round(simState.health)+' percent. '+reason+'.');
 if(simState.health<=0&&!(simState.active==='Hyper Power'&&(simState.elapsed['Hyper Power']||0)<600000)){simState.failed=true;$('#suitState').textContent='SIMULATION FAILED';$('#systemLine').textContent='AVATAR INTEGRITY 0% — SIMULATION PAUSED';$('#avatarStage')?.classList.add('alert');$('#scannerStage')?.classList.add('alert');announce('JARVIS: Simulation failed. Avatar integrity is zero. Activate Healing Mode to restore the fictional avatar.');}
 renderIntegrity();updateHeartMonitor();saveSim();
}
function simTick(){
 const now=Date.now(),dt=Math.max(0,Math.min(2000,now-simState.last));simState.last=now;
 const m=simState.active;
 if(['Hyper Power','Medium Mode','Lower Power'].includes(m)&&!simState.failed){
  simState.elapsed[m]=(simState.elapsed[m]||0)+dt;
  const t=simState.elapsed[m];
  if(m==='Hyper Power'){
   if(t>=300000){const milestones=Math.floor(t/300000),previous=simState.hyperMilestones||0;if(milestones>previous){simState.hyperMilestones=milestones;simState.hyperUses=Math.min(10,milestones);logEvent('Hyper five-minute milestone '+simState.hyperUses+' of 10');updateHeartMonitor();}const steps=Math.floor((t-300000)/60000)+1;const done=simState.hyperDamageSteps||0;if(steps>done){simState.hyperDamageSteps=steps;damageAvatar(25,'Hyper Power overload effect');}}
   if(t>=480000&&!simState.hyperSlowAnnounced){simState.hyperSlowAnnounced=true;updateHeartMonitor();announce('JARVIS alert. Hyper Mode has reached eight minutes. The fictional heart core hologram is slowing down. Power down or switch to Healing Mode.');}
   if(t>=600000&&!simState.failed){simState.heartFailed=true;window.SpideyHeartStopped=true;window.SpideyHeartPulseRate=0;updateHeartMonitor();simState.failed=true;$('#suitState').textContent='SIMULATION FAILED';$('#systemLine').textContent='HYPER SEQUENCE LIMIT REACHED';$('#avatarStage')?.classList.add('alert');$('#scannerStage')?.classList.add('alert');announce('JARVIS critical alert. Hyper Mode reached ten minutes. The fictional heart core hologram has stopped and the suit simulation is paused. Switch to Healing Mode to reset the game.');}
   $('#modeTimer').textContent=t<480000?'HYPER '+timerText(480000-t):'CORE SLOWDOWN '+timerText(Math.max(0,600000-t));
   if($('#modeTimer2'))$('#modeTimer2').textContent=$('#modeTimer').textContent;
  }else{
   const interval=m==='Medium Mode'?300000:60000,loss=m==='Medium Mode'?15:45;
   const steps=Math.floor(t/interval),key=m==='Medium Mode'?'mediumDamageSteps':'lowerDamageSteps',done=simState[key]||0;
   if(steps>done){simState[key]=steps;damageAvatar(loss,(m==='Medium Mode'?'Medium Mode':'Lower Power')+' simulation strain');}
   const left=interval-(t%interval);$('#modeTimer').textContent=timerText(left);if($('#modeTimer2'))$('#modeTimer2').textContent=timerText(left);
  }
 }else if(m==='Healing'||m==='Extreme Healing'){
  const duration=m==='Healing'?1800000:600000;
  simState.elapsed[m]=(simState.elapsed[m]||0)+dt;
  const t=Math.min(duration,simState.elapsed[m]),progress=t/duration;
  simState.health=Math.min(100,simState.healFrom+(100-simState.healFrom)*progress);
  if(progress>=.5&&!simState.healAnnounced){simState.healAnnounced=true;announce('50% healing done. Avatar integrity '+Math.round(simState.health)+' percent.');}
  if(t>=duration){simState.health=100;simState.failed=false;simState.heartFailed=false;simState.hyperSlowAnnounced=false;window.SpideyHeartStopped=false;window.SpideyHeartPulseRate=3.2;simState.healAnnounced=false;simState.elapsed[m]=0;simState.healFrom=100;announce('100% healing done. Avatar integrity restored to 100 percent.');$('#suitState').textContent='FULLY RESTORED';$('#systemLine').textContent='AVATAR INTEGRITY 100%';}
  $('#modeTimer').textContent=t>=duration?'COMPLETE':timerText(duration-t);if($('#modeTimer2'))$('#modeTimer2').textContent=$('#modeTimer').textContent;
  renderIntegrity();
 }
 saveSim();
}
/* Fictional suit thermal and overload simulation */
const thermalKey='spidey-thermal-v1';
let thermalHeat=20,overload=0,recentModeChanges=[],lastRapidAlarm=0,thermalAlarm=0,overloadAlarm=0;
try{const ts=JSON.parse(localStorage.getItem(thermalKey)||'null');if(ts){thermalHeat=Math.max(0,Math.min(100,Number(ts.heat)||20));overload=Math.max(0,Math.min(100,Number(ts.load)||0));}}catch{}
function saveThermals(){try{localStorage.setItem(thermalKey,JSON.stringify({heat:thermalHeat,load:overload}))}catch{}}
function renderThermals(){
 const heat=Math.round(thermalHeat),load=Math.round(Math.max(overload,power*.82+(mode==='Hyper Power'?16:0)));
 const h=$('#suitHeatValue'),hf=$('#suitHeatFill'),l=$('#overloadValue'),lf=$('#overloadFill'),st=$('#thermalStatus'),banner=$('#alarmBanner');
 if(h)h.textContent=heat+'%';if(hf)hf.style.width=heat+'%';if(l)l.textContent=Math.round(load)+'%';if(lf)lf.style.width=load+'%';
 document.body.classList.toggle('thermal-warning',heat>=65||load>=78);
 document.body.classList.toggle('thermal-critical',heat>=88||load>=94);
 if(st)st.textContent=heat>=88?'OVERHEATED':heat>=65?'WARMING':load>=94?'OVERLOADED':'COOL / STABLE';
 if(banner){banner.hidden=!(heat>=65||load>=78);banner.textContent=heat>=88?'THERMAL CRITICAL • Cooling systems engaged':load>=94?'POWER OVERLOAD • Reduce virtual output':'THERMAL WARNING • Suit heat rising';}
}
function recordModeSwitch(nextMode){
 const now=Date.now();recentModeChanges=recentModeChanges.filter(t=>now-t<12000);recentModeChanges.push(now);
 const rapid=recentModeChanges.length>=3;
 thermalHeat=Math.min(100,thermalHeat+(rapid?45:11)+(nextMode==='Hyper Power'?10:0));
 overload=Math.min(100,overload+(rapid?40:15)+(nextMode==='Hyper Power'?12:0));
 if(rapid&&now-lastRapidAlarm>9000){
  lastRapidAlarm=now;thermalAlarm=Math.max(thermalAlarm,1);
  announce('Did we just change the mode? Rapid mode switching is heating the suit. Cooling systems are engaging. This is a fictional game warning.');
 }
 if(thermalHeat>=88&&thermalAlarm<2){
  thermalAlarm=2;tone(180,.35);announce('Critical suit overheat warning. Virtual output is throttled until the cooling system lowers the heat.');
 }else if(thermalHeat>=65&&thermalAlarm<1){
  thermalAlarm=1;tone(340,.22);announce('Suit temperature warning. Heat is rising. Consider switching to a lower power mode.');
 }
 if(overload>=94&&overloadAlarm<1){overloadAlarm=1;tone(210,.35);announce('Power overload warning. Virtual suit load is critical. Reduce the power setting.');}
 saveThermals();renderThermals();
}
function thermalTick(){
 const dt=1;
 thermalHeat=Math.max(18,Math.min(100,thermalHeat-(mode==='Hyper Power'?.015:.11)+(mode==='Hyper Power'?.09:0)+(power>80?.025:0)));
 overload=Math.max(0,overload-.42);
 const load=Math.max(overload,power*.82+(mode==='Hyper Power'?16:0));
 if(thermalHeat>=88&&thermalAlarm<2){thermalAlarm=2;tone(180,.35);announce('Critical suit overheat warning. Cooling systems engaged. Hyper Power will remain unavailable until the suit cools.');}
 else if(thermalHeat>=65&&thermalAlarm<1){thermalAlarm=1;tone(340,.2);announce('Thermal warning. Suit heat is rising. Reduce output or switch to a cooling mode.');}
 if(load>=94&&overloadAlarm<2){overloadAlarm=2;tone(210,.3);announce('Critical power overload alarm. Reduce virtual suit output now.');}else if(load>=80&&overloadAlarm<1){overloadAlarm=1;tone(300,.2);announce('Power load warning. Suit output is high. Monitor the overload gauge.');}
 if(thermalHeat<54)thermalAlarm=0;if(load<68)overloadAlarm=0;
 saveThermals();renderThermals();
}
function setMode(m,quiet=false){
 if(m==='Hyper Power'&&thermalHeat>=88){announce('Hyper Power is temporarily locked by the suit cooling system. Wait until the fictional heat level drops below 88 percent.');return}
 if(m!==mode)recordModeSwitch(m);
 if(m==='Hyper Power'&&cooldownEnds>Date.now()){announce('Hyper mode is cooling down. Please wait.');return}
 if(m==='Healing'||m==='Extreme Healing'){simState.healFrom=simState.health;simState.healAnnounced=false;}
 mode=m;simState.active=m;simState.last=Date.now();saveSim();
 const map={'Healing':['Avatar recovery • 30 minutes',50],'Medium Mode':['Avatar integrity drain • every 5 minutes',50],'Extreme Healing':['Extreme avatar recovery • 10 minutes',0],'Lower Power':['Avatar integrity drain • every 1 minute',25],'Higher Power':['Enhanced suit simulation',75],'Hyper Power':['Hyper sequence • heart-core slowdown at 8 minutes, stop at 10 minutes',100]};
 $('#modeName').textContent=m;$('#modeTag').textContent=m.toUpperCase();$('#modeDesc').textContent=map[m][0];$('#suitState').textContent=simState.failed?'SIMULATION FAILED':m==='Hyper Power'?'HYPER':(m.includes('Healing')?'RECOVERY':'STABLE');
 setPower(map[m][1],true);$('#avatarStage')?.classList.toggle('hyper',m==='Hyper Power');
 $('#timerLabel').textContent='PERSISTENT MODE TIMER';
 if(m==='Hyper Power'){$('#modeTimer').textContent=timerText(Math.max(0,300000-(simState.elapsed[m]||0)));}
 else if(m==='Medium Mode')$('#modeTimer').textContent=timerText(300000-((simState.elapsed[m]||0)%300000));
 else if(m==='Lower Power')$('#modeTimer').textContent=timerText(60000-((simState.elapsed[m]||0)%60000));
 else if(m==='Healing'||m==='Extreme Healing')$('#modeTimer').textContent=timerText((m==='Healing'?1800000:600000)-(simState.elapsed[m]||0));
 else $('#modeTimer').textContent='ACTIVE';
 if($('#modeTimer2'))$('#modeTimer2').textContent=$('#modeTimer').textContent;
 if(!quiet)announce(m+' activated. Previous mode progress and avatar damage are retained.');
 renderIntegrity();updateHeartMonitor();tickTimers();
}
setInterval(simTick,1000);setInterval(thermalTick,1000);

logEvent('SPIDEY command centre initialized');renderEvents();renderSystems();populateVoiceChoices();
renderIntegrity();updateHeartMonitor();renderThermals();
})();