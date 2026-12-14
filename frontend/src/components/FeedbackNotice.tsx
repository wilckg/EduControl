import {CheckCircle2,AlertCircle,X} from 'lucide-react';

type Props={message?:string|null;kind:'success'|'error';onClose?:()=>void};
export default function FeedbackNotice({message,kind,onClose}:Props){
 if(!message)return null;
 return <div className={`ec-feedback ec-feedback-${kind}`} role={kind==='error'?'alert':'status'} aria-live={kind==='error'?'assertive':'polite'}>
  {kind==='error'?<AlertCircle size={19}/>:<CheckCircle2 size={19}/>}<span>{message}</span>
  {onClose&&<button type="button" aria-label="Fechar mensagem" onClick={onClose}><X size={16}/></button>}
 </div>;
}
