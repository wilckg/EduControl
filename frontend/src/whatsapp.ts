export function savedMobile(data:Record<string,unknown>,who:string){
  if(who!=='student'&&who!=='guardian')return '';
  return data[who+'_whatsapp_allowed']===true?String(data[who+'_whatsapp']||''):'';
}

// Brazilian mobile numbers only. Never infer a phone from the student's registration.
export function whatsappLink(input:string, message:string){
  const phone=input.replace(/[\s().-]/g,'');
  const match=/^(?:\+?55)?([1-9]\d9\d{8})$/.exec(phone);
  if(!match||!message.trim()||message.length>600)return '';
  return 'https://wa.me/55'+match[1]+'?text='+encodeURIComponent(message.trim());
}
