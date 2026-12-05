import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
import score from '../music/flower-walk.aac';

export const audioTrack={codec:'aac',sampleRate:48000,numberOfChannels:2};
// AAC-LC stereo, 48 kHz. Every ADTS frame contains 1024 samples.
const decoderConfig={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,description:new Uint8Array([0x11,0x90])};
export function addScore(muxer){
 let offset=0,frame=0;
 while(offset<score.length){
  const length=((score[offset+3]&3)<<11)|(score[offset+4]<<3)|(score[offset+5]>>5);
  const time=Math.round(frame*1024e6/audioTrack.sampleRate);
  const next=Math.round((frame+1)*1024e6/audioTrack.sampleRate);
  muxer.addAudioChunkRaw(score.subarray(offset+7,offset+length),'key',time,next-time,frame===0?{decoderConfig}:undefined);
  offset+=length;
  frame++;
 }
}
export function loadScore(audio){
 const target=new ArrayBufferTarget();
 const muxer=new Muxer({target,audio:audioTrack,fastStart:'in-memory'});
 addScore(muxer);
 muxer.finalize();
 audio.src=URL.createObjectURL(new Blob([target.buffer],{type:'audio/mp4'}));
}
