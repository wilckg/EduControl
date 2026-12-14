import {savedMobile,whatsappLink} from './src/whatsapp.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {changed,canLeave,registerDraft} from './src/drafts.ts';

test('WhatsApp validates local mobile numbers and encodes only the preview',()=>{
  const expected='https://wa.me/5511900000000?text=Ol%C3%A1%20%26%20oi';
  assert.equal(whatsappLink('+55 (11) 90000-0000','Olá & oi'),expected);
  assert.equal(whatsappLink('11900000000','Olá & oi'),expected);
  for(const phone of ['','123','11900000000?x','11200000000']){
    assert.equal(whatsappLink(phone,'Olá'),'');
  }
  assert.equal(whatsappLink('11900000000','   '),'');
});

test('only the selected authorized mobile is filled',()=>{
  const data={student_whatsapp:'11900000000',student_whatsapp_allowed:true,
    guardian_whatsapp:'11900000001',guardian_whatsapp_allowed:false};
  assert.equal(savedMobile(data,'guardian'),'');
  assert.equal(savedMobile(data,'student'),'11900000000');
  assert.equal(savedMobile(data,''),'');
});

globalThis.window = new EventTarget();
window.alert = ()=>{};
window.confirm = ()=>false;

test('restoring original values clears changes, including numeric controls',()=>{
  assert.equal(changed({hours:'40',name:'Web'},{hours:40,name:'Web'}),false);
  assert.equal(changed({name:''},{name:'Web'}),true);
  assert.equal(changed({date:''}),false);
});

test('cancel keeps the draft and cleanup removes unload protection',()=>{
  const cleanup=registerDraft('chamada',false);
  assert.equal(canLeave(),false);
  assert.equal(canLeave('aula'),true);
  assert.equal(window.dispatchEvent(new Event('beforeunload',{cancelable:true})),false);
  window.confirm=()=>true;
  assert.equal(canLeave('chamada'),true);
  cleanup();
  window.confirm=()=>false;
  assert.equal(canLeave(),true);
  assert.equal(window.dispatchEvent(new Event('beforeunload',{cancelable:true})),true);
});

test('a save in progress blocks departure even when discard would be accepted',()=>{
  const cleanup=registerDraft('contato',true);
  window.confirm=()=>true;
  assert.equal(canLeave(),false);
  cleanup();
});
