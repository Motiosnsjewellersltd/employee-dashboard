const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const source=fs.readFileSync(path.resolve(__dirname,'../app/components/RecruitmentLivePhoto.tsx'),'utf8');
const compiled=ts.transpileModule(source,{fileName:'RecruitmentLivePhoto.tsx',reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,strict:true}});
assert.deepEqual((compiled.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[]);
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(setImmediate);};
function harness({photo=null,existingPhoto=false}={}){
 let state=[],refs=[],effects=[],pending=[],si=0,ri=0,ei=0,tree;
 let captures=[],stopped=0,blobSizes=[],draws=[],revoked=[];
 const track={readyState:'live',stop(){stopped++;track.readyState='ended';}}; const camera={getTracks:()=>[track],getVideoTracks:()=>[track]};
 const navigator={mediaDevices:{getUserMedia:async()=>{track.readyState='live';return camera;}}};
 const video={videoWidth:960,videoHeight:1280,srcObject:null,readyState:2,paused:false,play:async()=>{}};
 const react={useState(initial){const i=si++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return[state[i],v=>state[i]=typeof v==='function'?v(state[i]):v];},useRef(initial){const i=ri++;return refs[i]??(refs[i]={current:initial});},useEffect(fn,deps){const i=ei++,old=effects[i];if(!old||deps.some((v,j)=>!Object.is(v,old.deps[j]))||deps.length!==old.deps.length)pending.push(()=>{old?.cleanup?.();effects[i]={deps,cleanup:fn()};});}};
 const jsx=(type,props)=>({type,props});
 const module={exports:{}};
 const document={createElement(tag){assert.equal(tag,'canvas');const canvas={width:0,height:0,getContext:()=>({fillRect(){},drawImage(...a){draws.push(a.slice(1));}}),toBlob(fn,type){fn(new Blob([new Uint8Array(blobSizes.shift()??10000)],{type}));}};return canvas;}};
 let url=0;
 vm.runInNewContext(compiled.outputText,{module,exports:module.exports,require:n=>{if(n==='react')return react;if(n==='react/jsx-runtime')return{jsx,jsxs:jsx,Fragment:'fragment'};if(n.endsWith('.module.css'))return{default:new Proxy({},{get:(_,k)=>k})};throw Error(n);},navigator,document,URL:{createObjectURL:()=>`blob:${++url}`,revokeObjectURL:v=>revoked.push(v)},Blob,File,console});
 function nodes(n){return !n||typeof n!=='object'?[]:[n,...(Array.isArray(n.props?.children)?n.props.children.flatMap(nodes):nodes(n.props?.children))];}
 function render(){si=ri=ei=0;tree=module.exports.default({photo,existingPhoto,onCapture:f=>{captures.push(f);photo=f;}});for(const n of nodes(tree)){if(n.type==='video')n.props.ref.current=video;}const jobs=pending;pending=[];jobs.forEach(fn=>fn());return tree;}
 function button(label){const found=nodes(render()).find(n=>n.type==='button'&&n.props.children===label);assert(found,`Button not found: ${label}`);return found.props;}
 function alerts(){return nodes(render()).filter(n=>n.props?.role==='alert').map(n=>n.props.children);}
 return {render,nodes,button,alerts,navigator,camera,track,video,captures,draws,revoked,blobSizes,get stopped(){return stopped;},unmount(){effects.forEach(e=>e.cleanup?.());}};
}
(async()=>{
 const h=harness();const noFilePicker=()=>assert.equal(h.nodes(h.render()).some(n=>n.type==='input'),false);
 noFilePicker();let requests=0;h.navigator.mediaDevices.getUserMedia=async()=>{requests++;throw Object.assign(new Error('blocked'),{name:'NotAllowedError'});};
 h.button('Open Camera').onClick();await flush();assert.equal(requests,1);assert.match(h.alerts()[0],/floating bubbles.*screen overlays/);assert.equal(h.captures.length,0);noFilePicker();
 h.navigator.mediaDevices.getUserMedia=async()=>h.camera;h.button('Retry Camera').onClick();await flush();h.render();await flush();h.blobSizes.push(700000,400000);h.button('Take Photo').onClick();await flush();assert.equal(h.captures.length,1);assert.equal(h.captures[0].type,'image/jpeg');assert.equal(h.captures[0].name,'live-photo.jpg');assert.equal(h.captures[0].size,400000);assert.deepEqual(h.draws[0],[0,0,960,1280]);assert.equal(h.stopped,1);noFilePicker();h.unmount();
 const constraints=harness();let calls=[];constraints.navigator.mediaDevices.getUserMedia=async c=>{calls.push(c);if(calls.length===1)throw Object.assign(new Error('constraint'),{name:'OverconstrainedError'});return constraints.camera;};constraints.button('Open Camera').onClick();await flush();constraints.render();await flush();assert.equal(calls.length,2);assert.equal(calls[0].video.facingMode.ideal,'user');assert.equal(calls[1].video,true);constraints.button('Close Camera').onClick();assert.equal(constraints.stopped,1);constraints.unmount();
 const notReady=harness();notReady.button('Open Camera').onClick();await flush();notReady.render();await flush();notReady.video.readyState=0;notReady.button('Take Photo').onClick();await flush();assert.match(notReady.alerts()[0],/Wait until/);assert.equal(notReady.captures.length,0);notReady.track.readyState='ended';notReady.button('Take Photo').onClick();await flush();assert.match(notReady.alerts()[0],/has stopped/);assert.equal(notReady.button('Retry Camera').disabled,false);notReady.unmount();
 const race=harness();let release;race.navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{release=resolve;});race.button('Open Camera').onClick();assert.equal(race.button('Opening Camera…').disabled,true);race.button('Cancel').onClick();release(race.camera);await flush();assert.equal(race.stopped,1);assert.equal(race.button('Open Camera').disabled,false);assert.equal(race.captures.length,0);race.unmount();
 const unavailable=harness();unavailable.navigator.mediaDevices=undefined;unavailable.button('Open Camera').onClick();await flush();assert.match(unavailable.alerts()[0],/Chrome or Safari/);assert.equal(unavailable.button('Retry Camera').disabled,false);unavailable.unmount();
 const existing=harness({existingPhoto:true});assert.equal(existing.button('Retake Live Photo').disabled,false);existing.unmount();
 const live=harness();live.button('Open Camera').onClick();await flush();live.render();await flush();live.button('Take Photo').onClick();await flush();live.render();assert.equal(live.captures.length,1);live.button('Retake Live Photo').onClick();await flush();live.render();await flush();live.button('Close Camera').onClick();assert.equal(live.captures.length,1);assert.equal(live.stopped,2);live.unmount();
 console.log('Live-only recruitment camera tests passed: no file input, denied permission and retry, live JPEG compression, basic camera constraints fallback, stopped/not-ready video, cancellation, missing API, retake.');
})().catch(e=>{console.error(e);process.exitCode=1;});
