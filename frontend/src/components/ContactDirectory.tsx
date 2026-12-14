import {useEffect,useState} from 'react';
import {api,send,flashError,type Obj} from '../shared';
import {useDraft,changed,canLeave} from '../drafts';
import '../styles/directory.css';

type Props={
  studentId:number; editable:boolean; draftName:string;
  saved?:Obj; onSaved:(data:Obj)=>void; editing:boolean; setEditing:(value:boolean)=>void;
};

export default function ContactDirectory({studentId,editable,draftName,saved,onSaved,editing,setEditing}:Props){
  const [data,setData]=useState<Obj>({});
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [revision,setRevision]=useState(0);
  const url='/students/'+studentId+'/directory';
  useDraft(draftName,editing&&changed(data,saved),busy);
  useEffect(()=>{
    const controller=new AbortController();
    api(url,{signal:controller.signal}).then(result=>{
      if(!controller.signal.aborted){onSaved(result);setError('')}
    }).catch(e=>{if(!controller.signal.aborted)setError(flashError(e))});
    return ()=>controller.abort();
  },[url,revision,onSaved]);

  if(!saved)return error?<p role="alert">{error} <button onClick={()=>setRevision(v=>v+1)}>Tentar novamente</button></p>:<p>Carregando dados de contato…</p>;
  const values=editing?data:saved;
  function update(key:string,value:string|boolean){
    const next={...data,[key]:value};
    if(key.endsWith('_whatsapp')||key==='guardian_email')next[key+'_allowed']=false;
    if(key==='guardian_name'||key==='relationship'){
      next.guardian_email_allowed=false;next.guardian_whatsapp_allowed=false;
    }
    setData(next);
  }
  function field(key:string,label:string,type='text'){
    return <label className="field"><span>{label}</span>
      <input type={type} disabled={busy} readOnly={!editing||key==='student_email'}
        value={values[key]||''} placeholder={editing?'':'Não informado'}
        maxLength={type==='tel'?32:key==='relationship'?60:150}
        onChange={e=>update(key,e.target.value)}/>
    </label>;
  }
  function consent(key:string,label:string){
    return <label className="directory-consent">
      <input type="checkbox" disabled={!editing||busy||!values[key]}
        checked={!!values[key+'_allowed']} onChange={e=>update(key+'_allowed',e.target.checked)}/>
      {label} autorizado
    </label>;
  }
  async function save(e:React.FormEvent){
    e.preventDefault();setBusy(true);setError('');
    try{
      const result=await send(url,data,'PUT');
      onSaved(result);setEditing(false);setNotice('Dados de contato salvos.');
    }catch(err){setError(flashError(err))}
    finally{setBusy(false)}
  }
  return <details className="directory-panel" onToggle={e=>{if(editing)e.currentTarget.open=true}}>
    <summary>Dados de contato e responsável · {values.preferred==='guardian'?'Preferência pelo responsável':values.preferred==='student'?'Preferência pelo aluno':'Sem preferência'}</summary>
    <form onSubmit={save}>
      <div className="directory-grid">
        <fieldset><legend>Aluno</legend>
          {field('student_phone','Telefone principal','tel')}
          {field('student_whatsapp','WhatsApp com DDD','tel')}
          {consent('student_whatsapp','WhatsApp')}
          {field('student_email','E-mail do cadastro do aluno')}
          {consent('student_email','E-mail')}
        </fieldset>
        <fieldset><legend>Responsável</legend>
          {field('guardian_name','Nome completo')}
          {field('relationship','Parentesco ou vínculo')}
          {field('guardian_phone','Telefone','tel')}
          {field('guardian_whatsapp','WhatsApp com DDD','tel')}
          {consent('guardian_whatsapp','WhatsApp')}
          {field('guardian_email','E-mail','email')}
          {consent('guardian_email','E-mail')}
        </fieldset>
      </div>
      <label className="field">Destinatário preferencial
        <select disabled={!editing||busy} value={values.preferred} onChange={e=>update('preferred',e.target.value)}>
          <option value="">Sem preferência</option><option value="student">Aluno</option><option value="guardian">Responsável</option>
        </select>
      </label>
      <p className="intro">Marque apenas autorizações já confirmadas. Para trocar o e-mail do aluno, edite o cadastro em Alunos. Nenhuma mensagem é enviada ao salvar.</p>
      {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
      {editing&&<div className="monitor-links">
        <button className="primary" disabled={busy}>Salvar dados de contato</button>
        <button type="button" className="outline-btn" disabled={busy} onClick={()=>{
          if(canLeave(draftName)){setEditing(false);setError('');setRevision(v=>v+1)}
        }}>Descartar alterações</button>
      </div>}
    </form>
    {!editing&&editable&&<button className="outline-btn" onClick={()=>{
      setData({...saved});setNotice('');setEditing(true);
    }}>Editar dados de contato</button>}
  </details>;
}
