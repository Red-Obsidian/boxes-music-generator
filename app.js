(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const channels = ["kick","snare","hat","clap"];
  const notes = ["C5","B♭4","A♭4","G4","F4","E♭4","D4","C4","B♭3","A♭3","G3","F3"];
  const frequencies = [523.25,466.16,415.30,392,349.23,311.13,293.66,261.63,233.08,207.65,196,174.61];
  let pattern = channels.map(() => Array(16).fill(false));
  let melody = notes.map(() => Array(16).fill(false));
  let audio = null, master = null, timer = null, playing = false, currentStep = 0, startedAt = 0, elapsedBefore = 0;
  let projectName = "UNTITLED SESSION";
  const toast = message => { const el=$("toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove("show"),2200); };
  function buildSequencer(){
    $("stepNumbers").innerHTML = Array.from({length:16},(_,i)=>'<span data-step="'+i+'">'+String(i+1).padStart(2,"0")+'</span>').join("");
    $("drumTracks").innerHTML = channels.map((ch,row)=>'<div class="drum-row" data-row="'+row+'">'+pattern[row].map((on,i)=>'<button class="step '+(on?'on '+ch:'')+'" data-row="'+row+'" data-step="'+i+'" aria-label="'+ch+' step '+(i+1)+'" aria-pressed="'+on+'"></button>').join("")+'</div>').join("");
  }
  function buildMelody(){
    $("pianoLabels").innerHTML=notes.map(n=>'<span>'+n+'</span>').join("");
    $("pianoGrid").innerHTML=notes.map((n,r)=>melody[r].map((on,c)=>'<button class="note-cell '+(on?'on':'')+'" data-note="'+r+'" data-step="'+c+'" aria-label="'+n+' step '+(c+1)+'" aria-pressed="'+on+'"></button>').join("")).join("");
  }
  function audioReady(){
    if(!audio){const C=window.AudioContext||window.webkitAudioContext;if(!C){toast("Web Audio is not supported in this browser.");return false;}audio=new C();master=audio.createGain();master.gain.value=+$("masterVolume").value/100;master.connect(audio.destination);}
    if(audio.state==="suspended") audio.resume(); return true;
  }
  function envelope(gain,now,peak,decay){gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(Math.max(.0001,peak),now);gain.gain.exponentialRampToValueAtTime(.0001,now+decay);}
  function kick(ctx,dest,when,offline=false){
    const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.setValueAtTime(+$("kickTone").value,when);osc.frequency.exponentialRampToValueAtTime(35,when+.13);gain.gain.setValueAtTime(.9,when);gain.gain.exponentialRampToValueAtTime(.001,when+(+$("decay").value/1000));osc.connect(gain);gain.connect(dest);osc.start(when);osc.stop(when+.55);
  }
  function noise(ctx,dest,when,duration,filterFreq,level){
    const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=buffer;filter.type="highpass";filter.frequency.value=filterFreq;gain.gain.setValueAtTime(level,when);gain.gain.exponentialRampToValueAtTime(.001,when+duration);src.connect(filter);filter.connect(gain);gain.connect(dest);src.start(when);src.stop(when+duration);
  }
  function drum(ctx,dest,type,when){
    if(type==="kick")kick(ctx,dest,when);
    if(type==="snare"){noise(ctx,dest,when,.19,900,.34);const o=ctx.createOscillator(),g=ctx.createGain();o.type="triangle";o.frequency.setValueAtTime(180,when);g.gain.setValueAtTime(.22,when);g.gain.exponentialRampToValueAtTime(.001,when+.12);o.connect(g);g.connect(dest);o.start(when);o.stop(when+.13);}
    if(type==="hat")noise(ctx,dest,when,.055,+$("hatTone").value,.19);
    if(type==="clap"){[0,.018,.036].forEach((d)=>noise(ctx,dest,when+d,.075,1200,.18));}
  }
  function playNote(ctx,dest,row,when){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type=$("synthWave").value;osc.frequency.value=frequencies[row];filter.type="lowpass";filter.frequency.value=5200;gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(.16,when+.012);gain.gain.exponentialRampToValueAtTime(.0001,when+.34);osc.connect(filter);filter.connect(gain);gain.connect(dest);osc.start(when);osc.stop(when+.36);
  }
  function stepDuration(){return 60/(Math.max(40,Math.min(220,+$("bpm").value||120)))/4;}
  function scheduleStep(step,when,ctx=audio,dest=master){
    channels.forEach((ch,r)=>{if(pattern[r][step])drum(ctx,dest,ch,when);});
    melody.forEach((row,r)=>{if(row[step])playNote(ctx,dest,r,when);});
  }
  function paintPlayhead(step){
    document.querySelectorAll(".step.playhead,.note-cell.playhead").forEach(el=>el.classList.remove("playhead"));
    document.querySelectorAll('[data-step="'+step+'"]').forEach(el=>el.classList.add("playhead"));
    document.querySelectorAll(".step-numbers span").forEach(el=>el.classList.toggle("current",+el.dataset.step===step));
    $("activeStepLabel").textContent="STEP "+String(step+1).padStart(2,"0")+" / 16";
  }
  function tick(){if(!playing)return;const swing=+$("swing").value/100;const d=stepDuration();const delay=d*1000*(currentStep%2===1?1+swing*.45:1-swing*.45);const now=audio.currentTime+.025;scheduleStep(currentStep,now);paintPlayhead(currentStep);currentStep=(currentStep+1)%16;timer=setTimeout(tick,Math.max(15,delay));}
  function start(){if(playing||!audioReady())return;playing=true;startedAt=Date.now();$("playGlyph").textContent="Ⅱ";tick();toast("Playback started");}
  function stop(){if(!playing&&timer===null)return;playing=false;clearTimeout(timer);timer=null;elapsedBefore+=Date.now()-startedAt;$("playGlyph").textContent="▶";document.querySelectorAll(".playhead").forEach(e=>e.classList.remove("playhead"));$("activeStepLabel").textContent="STEP 01 / 16";}
  function formatTime(ms){const sec=Math.floor(ms/1000);return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");}
  setInterval(()=>{if(playing)$("sessionLength").textContent=formatTime(elapsedBefore+Date.now()-startedAt);else $("sessionLength").textContent=formatTime(elapsedBefore);},500);
  $("drumTracks").addEventListener("click",e=>{const b=e.target.closest(".step");if(!b)return;const r=+b.dataset.row,c=+b.dataset.step;pattern[r][c]=!pattern[r][c];b.classList.toggle("on",pattern[r][c]);b.classList.toggle(channels[r],pattern[r][c]);b.setAttribute("aria-pressed",pattern[r][c]);markDirty();if(audioReady())drum(audio,master,channels[r],audio.currentTime+.01);});
  $("pianoGrid").addEventListener("click",e=>{const b=e.target.closest(".note-cell");if(!b)return;const r=+b.dataset.note,c=+b.dataset.step;melody[r][c]=!melody[r][c];b.classList.toggle("on",melody[r][c]);b.setAttribute("aria-pressed",melody[r][c]);markDirty();if(melody[r][c]&&audioReady())playNote(audio,master,r,audio.currentTime+.01);});
  function markDirty(){$("saveState").textContent="UNSAVED CHANGES";$("saveState").style.color="#e9b76e";}
  function clearAll(){pattern=channels.map(()=>Array(16).fill(false));melody=notes.map(()=>Array(16).fill(false));buildSequencer();buildMelody();markDirty();}
  function generate(){pattern=channels.map(()=>Array(16).fill(false));melody=notes.map(()=>Array(16).fill(false));[0,8].forEach(i=>pattern[0][i]=true);[4,12].forEach(i=>pattern[1][i]=true);for(let i=0;i<16;i++){if(i%2===0||Math.random()>.68)pattern[2][i]=true;if(Math.random()>.83)pattern[3][i]=true;}const root=[7,10,5,8];root.forEach((r,i)=>{melody[r][i*4]=true;if(Math.random()>.45)melody[Math.max(0,r-3)][i*4+2]=true;});buildSequencer();buildMelody();markDirty();toast("A fresh pattern has been generated");}
  function projectData(){return {app:"Boxes Music Generator",version:1,name:projectName,bpm:+$("bpm").value,swing:+$("swing").value,volume:+$("masterVolume").value,pattern,melody,controls:{kickTone:+$("kickTone").value,decay:+$("decay").value,hatTone:+$("hatTone").value,synthWave:$("synthWave").value}};}
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
  function save(){const data=projectData();download(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),slug(projectName)+".boxes.json");$("saveState").textContent="PROJECT EXPORTED";$("saveState").style.color="#69dfb6";toast("Project file saved");}
  function slug(s){return s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"boxes-session";}
  function load(data){if(!data||data.app!=="Boxes Music Generator"||!Array.isArray(data.pattern)||!Array.isArray(data.melody))throw Error("Not a Boxes Music Generator project");pattern=channels.map((_,r)=>Array.from({length:16},(_,c)=>!!data.pattern[r]?.[c]));melody=notes.map((_,r)=>Array.from({length:16},(_,c)=>!!data.melody[r]?.[c]));$("bpm").value=data.bpm||120;$("swing").value=data.swing||0;$("masterVolume").value=data.volume??78;Object.entries(data.controls||{}).forEach(([k,v])=>{if($(k))$(k).value=v;});$("projectTitle").textContent=(data.name||"IMPORTED SESSION").toUpperCase();projectName=data.name||"IMPORTED SESSION";syncControls();buildSequencer();buildMelody();$("saveState").textContent="PROJECT LOADED";toast("Project loaded successfully");}
  function syncControls(){$("swingValue").textContent=$("swing").value+"%";$("volumeValue").textContent=$("masterVolume").value+"%";$("kickToneVal").textContent=$("kickTone").value+" Hz";$("decayVal").textContent=$("decay").value+" ms";$("hatToneVal").textContent=(+$("hatTone").value/1000).toFixed(1)+" kHz";if(master)master.gain.value=+$("masterVolume").value/100;}
  async function exportWav(){
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline){toast("WAV export is not supported in this browser");return;}
    const duration=stepDuration()*16,rate=44100,ctx=new Offline(2,Math.ceil((duration+.8)*rate),rate),gain=ctx.createGain();gain.gain.value=+$("masterVolume").value/100;gain.connect(ctx.destination);
    for(let s=0;s<16;s++)scheduleStep(s,s*stepDuration(),ctx,gain);
    const rendered=await ctx.startRendering(),left=rendered.getChannelData(0),right=rendered.getChannelData(1),buffer=new ArrayBuffer(44+left.length*4),view=new DataView(buffer);
    const write=(o,str)=>{for(let i=0;i<str.length;i++)view.setUint8(o+i,str.charCodeAt(i));};write(0,"RIFF");view.setUint32(4,36+left.length*4,true);write(8,"WAVE");write(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,rate,true);view.setUint32(28,rate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);write(36,"data");view.setUint32(40,left.length*4,true);
    let offset=44;for(let i=0;i<left.length;i++){view.setInt16(offset,Math.max(-1,Math.min(1,left[i]))*32767,true);view.setInt16(offset+2,Math.max(-1,Math.min(1,right[i]))*32767,true);offset+=4;}
    download(new Blob([buffer],{type:"audio/wav"}),slug(projectName)+".wav");toast("WAV export complete");
  }
  $("playBtn").addEventListener("click",()=>playing?stop():start());$("stopBtn").addEventListener("click",()=>{stop();currentStep=0;paintPlayhead(0);});$("randomBtn").addEventListener("click",generate);$("clearBtn").addEventListener("click",()=>{clearAll();toast("Arrangement cleared");});$("clearBeatBtn").addEventListener("click",()=>{pattern=channels.map(()=>Array(16).fill(false));buildSequencer();markDirty();});$("clearMelodyBtn").addEventListener("click",()=>{melody=notes.map(()=>Array(16).fill(false));buildMelody();markDirty();});
  $("saveBtn").addEventListener("click",save);$("exportBtn").addEventListener("click",exportWav);$("newBtn").addEventListener("click",()=>{if(confirm("Start a new session? Unsaved changes will be lost.")){stop();clearAll();projectName="UNTITLED SESSION";$("projectTitle").textContent=projectName;elapsedBefore=0;toast("New session created");}});
  $("swing").addEventListener("input",()=>{$("swingValue").textContent=$("swing").value+"%";markDirty();});$("masterVolume").addEventListener("input",()=>{syncControls();if(master)master.gain.setTargetAtTime(+$("masterVolume").value/100,audio.currentTime,.02);});["kickTone","decay","hatTone","synthWave","bpm"].forEach(id=>$(id).addEventListener("input",()=>{syncControls();markDirty();}));
  $("loadInput").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{load(JSON.parse(await file.text()));}catch(err){toast("Could not load that project file");}e.target.value="";});
  document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x===btn));$("beatPanel").classList.toggle("hidden",btn.dataset.tab!=="beat");$("melodyPanel").classList.toggle("hidden",btn.dataset.tab!=="melody");}));
  $("saveState").addEventListener("click",()=>{$("loadInput").click();});$("saveState").title="Click to load a project file";
  buildSequencer();buildMelody();syncControls();paintPlayhead(0);
})();