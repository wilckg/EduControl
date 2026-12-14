import {useState} from 'react';
import {savedMobile,whatsappLink} from '../whatsapp';

const template='Olá! Aqui é a equipe da Fábrica de Programadores. Podemos combinar um horário para conversar?';

export default function WhatsAppPreview({onDirty,directory}:{onDirty:(dirty:boolean)=>void,directory:Record<string,any>}){
  const preferred=directory.preferred;
  const original=savedMobile(directory,preferred);
  const [phone,setPhone]=useState(original);
  const [recipient,setRecipient]=useState<string>(preferred);
  const [text,setText]=useState(template);
  const [approved,setApproved]=useState(false);
  const blocked=Boolean(recipient&&directory[recipient+'_whatsapp']&&!directory[recipient+'_whatsapp_allowed']);
  const link=blocked?'':whatsappLink(phone,text);
  function change(number:string,who:string,message:string){
    setApproved(false);
    setPhone(number);setRecipient(who);setText(message);
    onDirty(number!==original||who!==preferred||message!==template);
  }
  return <details className="whatsapp-preview">
    <summary>Preparar mensagem no WhatsApp</summary>
    <p>Confira o destinatário antes de abrir o WhatsApp. O número e a mensagem serão compartilhados com o serviço ao abrir a conversa. Evite dados acadêmicos ou pessoais.</p>
    <label className="field">Destinatário
      <select value={recipient} onChange={e=>change(savedMobile(directory,e.target.value),e.target.value,text)}>
        <option value="">Selecione</option><option value="student">Aluno</option><option value="guardian">Responsável {directory.guardian_name}</option>
      </select>
    </label>
    {blocked&&<p role="alert">O WhatsApp deste destinatário está sem autorização. Confira os dados de contato antes de prosseguir.</p>}
    <label className="field">Celular brasileiro com DDD
      <input disabled={blocked} type="tel" autoComplete="off" maxLength={24} placeholder="(DD) 9XXXX-XXXX" value={phone}
        onChange={e=>change(e.target.value,recipient,text)}/>
    </label>
    {phone&&!whatsappLink(phone,template)&&<small>Informe dois dígitos de DDD e nove dígitos de celular, iniciando com 9.</small>}
    <label className="field">Prévia da mensagem
      <textarea rows={4} maxLength={600} value={text} onChange={e=>change(phone,recipient,e.target.value)}/>
    </label>
    <label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> Conferi o número, a mensagem e a autorização para contato.</label>
    <div className="monitor-links">
      <button type="button" className="primary" disabled={!approved||!link||!recipient}
        onClick={()=>window.open(link,'_blank','noopener,noreferrer')}>Abrir WhatsApp</button>
      <button type="button" className="outline-btn" onClick={()=>change(original,preferred,template)}>Restaurar prévia</button>
    </div>
    <small>O envio é manual. Após o contato, registre o resultado no formulário abaixo. A prévia não é salva no EduControl.</small>
  </details>;
}
