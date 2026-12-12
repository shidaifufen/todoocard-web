import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {adaptiveTone,adaptive} from '../online/adaptive-tone.js';
import {mountTone,tuneImage} from '../online/tone.js';

test('Browser resolves each photo from original pixels without accumulating previous automatic parameters',()=>{
  const image={width:16,height:16,data:new Uint8ClampedArray(16*16*4)};
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)image.data.set([15+x*5,12+y*4,30,255],(y*16+x)*4);
  const first=adaptiveTone(image);
  const ctx={getImageData:()=>({...image,data:image.data.slice()}),putImageData(){}};
  assert.deepEqual(tuneImage(ctx,0,0,16,16,adaptive),first);
  assert.deepEqual(tuneImage(ctx,0,0,16,16,first),first);
});
test('Every mounted tone menu includes automatic controls, reflects resolved sliders, and allows manual override',()=>{
  class Element {
    children=[];dataset={};textContent='';
    append(...items){this.children.push(...items);}
    setAttribute(){}
  }
  const before=globalThis.document;
  globalThis.document={createElement:()=>new Element()};
  const sections=Object.fromEntries(['.tone-presets','.tone-sliders','.tone-hint'].map(k=>[k,new Element()]));
  const host={querySelector:key=>sections[key]};let selected;
  try {
    const reflect=mountTone(host,{brightness:100,contrast:100,saturation:100,shadows:0,snap:0},value=>selected=value);
    assert.equal(sections['.tone-presets'].children[0].textContent,'自适应');
    sections['.tone-presets'].children[0].onclick();assert.ok(selected.adaptive);
    reflect({...adaptive,brightness:109,contrast:120,reason:'暗部提亮'},false);
    assert.match(sections['.tone-hint'].textContent,/暗部提亮/);
    const rows=sections['.tone-sliders'].children;assert.equal(rows.length,9);
    const input=rows[0].children.find(child=>child.type==='range');assert.equal(input.value,109);
    input.value='111';input.oninput();assert.equal(selected.brightness,111);assert.equal(selected.adaptive,false);
  } finally {globalThis.document=before;}
});

test('Every relative online module import is present in the published web tree',async()=>{
  for(const file of ['ui.js','sources.js','render.js','tone.js']) {
    const source=await readFile(new URL('../online/'+file,import.meta.url),'utf8');
    for(const match of source.matchAll(/from\s+['"](\.\/[^'"]+)['"]/g))await readFile(new URL('../online/'+match[1],import.meta.url));
  }
});
