import {useEffect,useRef,useState} from 'react';
import {Bell, X} from 'lucide-react';
import {api,dateBR,flashError,send,hours} from '../shared';
import StudentContacts from '../StudentContacts';
import {canLeave} from '../drafts';
import '../styles/notifications.css';

type ReturnItem={id:number,name:string,key:string,read:boolean,due?:string,group?:string,
  flags?:string[],remaining?:number,kind:'late'|'today'|'critical'|'exceeded'|'review'};
const labels={late:'Atrasado',today:'Hoje',critical:'Crítico',exceeded:'Limite excedido',review:'Revisar faltas'};

function description(row:ReturnItem){
  if(row.due)return dateBR(row.due);
  return [row.group,row.flags?.includes('consecutive')&&'2 faltas seguidas',
    row.flags?.includes('repeated')&&'3 ou mais faltas em 5 chamadas',
    row.kind!=='review'&&'Saldo '+hours(row.remaining??0)].filter(Boolean).join(' · ');
}
type Inbox={rows:ReturnItem[],total:number,late:number,today:number,attendance:number,unread:number};

export default function Notifications({role,version}:{role:string,version:unknown}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [student,setStudent]=useState<ReturnItem>();
  const [view,setView]=useState('all');
  const [saving,setSaving]=useState(false);
  const [page,setPage]=useState(1);
  const [inbox,setInbox]=useState<Inbox>();
  const [error,setError]=useState('');
  const [revision,setRevision]=useState(0);
  const refresh=()=>setRevision(v=>v+1);
  async function markRead(key?:string){
    if(!key&&!window.confirm('Marcar todos os avisos ativos de todas as páginas como lidos para sua conta?'))return;
    setSaving(true);
    try{
      await send('/notifications/read',key?{key}:{all:true});
      refresh();
    }catch(e){setError(flashError(e))}
    finally{setSaving(false)}
  }
  useEffect(()=>{
    window.addEventListener('focus',refresh);
    window.addEventListener('contacts-saved',refresh);
    const timer=window.setInterval(()=>{if(!document.hidden)refresh()},60000);
    return ()=>{
      window.removeEventListener('focus',refresh);
      window.removeEventListener('contacts-saved',refresh);
      window.clearInterval(timer);
    };
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    api('/notifications?page='+page+'&view='+view,{signal:controller.signal}).then((data:Inbox)=>{
      if(controller.signal.aborted)return;
      if(page>1&&!data.rows.length){setPage(1);return}
      setInbox(data);setError('');
    }).catch(e=>{if(!controller.signal.aborted)setError(flashError(e))});
    return ()=>controller.abort();
  },[revision,page,version,view]);
  function leave(close:boolean){
    if(student&&!canLeave('contato da notificação'))return;
    setStudent(undefined);
    if(close)dialog.current?.close();
  }
  return <>
    <button className="iconbtn inbox-trigger" title="Notificações" aria-label={'Avisos não lidos: '+(inbox?.unread??'carregando')}
      onClick={()=>{refresh();dialog.current?.showModal()}}>
      <Bell size={20}/>{!!inbox?.unread&&<span>{inbox.unread}</span>}
    </button>
    <dialog ref={dialog} className="return-inbox" aria-labelledby="inbox-title"
      onCancel={e=>{e.preventDefault();leave(!student)}}>
      <div className="panel-head">
        <h2 id="inbox-title">{student?student.name:'Notificações'}</h2>
        <button aria-label="Fechar notificações" className="iconbtn" onClick={()=>leave(true)}><X size={18}/></button>
      </div>
      {student?<><button className="outline-btn" onClick={()=>leave(false)}>← Voltar aos avisos</button><p>{labels[student.kind]} · {description(student)}</p>
        <StudentContacts studentId={student.id} role={role} filter="" draftName="contato da notificação"/>
      </>:error?<p role="alert">{error} <button onClick={refresh}>Tentar novamente</button></p>:inbox?<>
        <p className="intro">{inbox.late} em atraso · {inbox.today} para hoje · {inbox.attendance} de frequência</p>
        <div className="monitor-links">
          <select aria-label="Filtrar notificações" value={view} onChange={e=>{setView(e.target.value);setPage(1)}}>
            <option value="all">Todos os avisos</option><option value="unread">Não lidos ({inbox.unread})</option>
            <option value="returns">Retornos</option><option value="attendance">Frequência</option>
          </select>
          <button className="text-action" disabled={saving||!inbox.unread} onClick={()=>markRead()}>Marcar todos como lidos</button>
        </div>
        <p className="intro">A leitura é individual. A pendência continua ativa até a situação mudar.</p>
        {!inbox.total&&<p>Nenhum aviso neste filtro.</p>}
        {inbox.rows.map(row=><article key={row.key} className={'notice-item'+(row.read?'':' unread')}>
          <button className="return-row" onClick={()=>setStudent(row)}>
            <b>{row.name}</b><span className={'monitor-badge '+row.kind}>{labels[row.kind]}</span>
            <small>{description(row)}</small>
          </button>
          {row.read?<small>Lido</small>:<button className="text-action" disabled={saving}
            onClick={()=>markRead(row.key)}>Marcar como lido</button>}
        </article>)}
        {inbox.total>10&&<div className="monitor-links">
          <button className="outline-btn" disabled={page===1} onClick={()=>setPage(page-1)}>Anterior</button>
          {page} / {Math.ceil(inbox.total/10)}
          <button className="outline-btn" disabled={page*10>=inbox.total} onClick={()=>setPage(page+1)}>Próxima</button>
        </div>}
      </>:<p>Carregando retornos…</p>}
    </dialog>
  </>;
}
