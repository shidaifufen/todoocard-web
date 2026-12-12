import test from 'node:test';
import assert from 'node:assert/strict';
import {renderPack} from '../js/layout-pack.js';
import {drawWeather2,setLayout} from '../js/templates.js';
const days=[{label:'今天',text:'多云',lo:12,hi:22},{label:'明天',text:'晴',lo:13,hi:25},{label:'后天',text:'小雨',lo:15,hi:21}];
function canvas(){
 const calls=[];
 return {calls,font:'20px sans-serif',save(){},restore(){},beginPath(){},rect(){},clip(){},translate(){},scale(){},fillRect(){},strokeRect(){},roundRect(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},
 measureText(text){const size=Number(this.font.match(/([\d.]+)px/)[1]);return {width:[...String(text)].length*size*.55,actualBoundingBoxAscent:size*.85,actualBoundingBoxDescent:size*.15};},
 fillText(text,x,y,max){calls.push({text:String(text),x,y,font:this.font,max});}};
}
const state={now:new Date('2026-12-12T12:00:00'),weather:{city:'深圳',temp:21,text:'晴',lo:12,hi:25,feels:21,aqi:40,daily3:days},hourly:Array.from({length:6},(_,i)=>({t:`${10+i}:00`,temp:20+i}))};
function cloud(type,scale,spacing,extra={}){
 const ctx=canvas();renderPack(ctx,{nodes:[{type,x:30,y:30,width:460,height:180,...extra}]},state,{scale,spacing});return ctx.calls;
}
for(const extra of [{},{textSize:22,rowGap:45,firstBaseline:30}])test('cloud forecast font and spacing affect actual labels '+JSON.stringify(extra),()=>{
 const a=cloud('forecastBars',.8,.8,extra),b=cloud('forecastBars',1.5,.8,extra),c=cloud('forecastBars',.8,1.5,extra);
 assert.notEqual(a[0].font,b[0].font);assert.notEqual(a[2].y,c[2].y);
 for(const row of [...a,...b,...c])assert.ok(row.y>=0&&row.y<180);
});
test('cloud hourly labels respond to both sliders',()=>{
 const a=cloud('weatherHours',.8,.8),b=cloud('weatherHours',1.5,.8),c=cloud('weatherHours',.8,1.5);
 assert.notEqual(a[1].font,b[1].font);assert.notEqual(a[1].y,c[1].y);
});
test('native three-day forecast responds to spacing without changing weather content',()=>{
 setLayout(1.1,.88);const a=canvas();drawWeather2(a,state);
 setLayout(1.1,1.76);const b=canvas();drawWeather2(b,state);
 const labels=rows=>rows.filter(r=>days.some(d=>d.label===r.text));
 assert.deepEqual(labels(a.calls).map(r=>r.text),labels(b.calls).map(r=>r.text));
 assert.notDeepEqual(labels(a.calls).map(r=>r.y),labels(b.calls).map(r=>r.y));
 setLayout(1.1,1.1);
});
