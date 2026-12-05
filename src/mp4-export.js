import {Muxer, ArrayBufferTarget} from 'mp4-muxer';

import {audioTrack,addScore} from './story-music.js';

const yieldToPage=()=>new Promise(resolve=>setTimeout(resolve,0));

export async function encodeStory({canvas,width,height,fps,seconds,signal,render,progress,includeMusic}){
 if(!window.VideoEncoder || !window.VideoFrame){
  throw new Error('这个浏览器没有提供视频编码功能，请用新版 Chrome 打开此页。');
 }
 const frames=Math.round(seconds*fps);
 const bitrate=Math.min(32_000_000,Math.max(1_000_000,Math.round(width*height*fps*.16)));
 const base={width,height,framerate:fps,bitrate,latencyMode:'realtime',avc:{format:'avc'}};
 // Constrained Baseline has no B-frames, so chunk order matches presentation order.
 let config;
 const blocks=Math.ceil(width/16)*Math.ceil(height/16);
 for(const [level,maxBlocks,blocksPerSecond] of [['1f',3600,108000],['28',8192,245760],['33',36864,983040],['34',36864,2073600]]){
  if(blocks>maxBlocks||blocks*fps>blocksPerSecond)continue;
  const candidate={...base,codec:'avc1.42e0'+level};
  if((await VideoEncoder.isConfigSupported(candidate)).supported){config=candidate;break}
 }
 if(!config)throw new Error('当前浏览器无法以这个尺寸编码 H.264。请试用 1280 × 720 或新版 Chrome。');
 const target=new ArrayBufferTarget();
 const muxer=new Muxer({target,video:{codec:'avc',width,height,frameRate:fps},audio:includeMusic?audioTrack:undefined,fastStart:'in-memory'});
 let error,encoded=0;
 const encoder=new VideoEncoder({
  output(chunk,metadata){try{muxer.addVideoChunk(chunk,metadata);encoded++}catch(e){error=e}},
  error(e){error=e}
 });
 try{
  encoder.configure(config);
  for(let i=0;i<frames;i++){
   signal.throwIfAborted();
   if(error)throw error;
   render(i/fps);
   const timestamp=Math.round(i*1e6/fps);
   const frame=new VideoFrame(canvas,{timestamp,duration:Math.round((i+1)*1e6/fps)-timestamp});
   try{encoder.encode(frame,{keyFrame:i%(fps*2)===0})}finally{frame.close()}
   if(encoder.encodeQueueSize>4)await encoder.flush();
   if(i%4===0){progress(i+1,frames);await yieldToPage()}
  }
  await encoder.flush();
  signal.throwIfAborted();
  if(error)throw error;
  if(encoded!==frames)throw new Error('编码帧数不完整，请降低输出尺寸后重试。');
  if(includeMusic)addScore(muxer);
  muxer.finalize();
  return new Blob([target.buffer],{type:'video/mp4'});
 }finally{if(encoder.state!=='closed')encoder.close()}
}
