import {useEffect, useState} from 'react';
import {api, dateBR, flashError, hours, StudentPhoto, type Obj} from '../../shared';

export const risks:Record<string,string> = {
  exceeded:'Limite excedido', critical:'Crítico', warning:'Atenção', ok:'Regular', empty:'Sem chamadas'
};
export const returns:Record<string,string> = {
  late:'Atrasado', today:'Hoje', future:'Agendado', none:'Sem agendamento'
};

export function FollowUp({due}:{due?:string}){
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
  const state = !due ? 'none' : due < today ? 'late' : due === today ? 'today' : 'future';
  return <span className={'monitor-badge '+state}>{returns[state]}{due && ' · '+dateBR(due)}</span>;
}

export default function AcademicOverview({profile}:{profile:Obj}){
  const [contacts,setContacts] = useState<Obj[]>([]);
  const [error,setError] = useState('');
  const id = profile.student.id;
  useEffect(()=>{
    const controller = new AbortController();
    api('/students/'+id+'/contacts',{signal:controller.signal})
      .then(setContacts).catch(e=>{if(!controller.signal.aborted)setError(flashError(e))});
    return ()=>controller.abort();
  },[id]);
  return <div className="academic-entries">
    <article><StudentPhoto student={profile.student}/><b>{profile.student.name}</b></article>
    {profile.enrollments.map((e:Obj)=>{
      const f=e.frequency, risk=f.recorded_hours?f.severity:'empty';
      return <article key={e.id}>
        <b>{e.course} · {e.class_name} · {e.status==='active'?'Ativa':'Encerrada'}</b>
        <p><span className={'monitor-badge '+risk}>{risks[risk]}</span>
          {!!f.recorded_hours && ' '+f.attendance_percent+'% · Faltas '+hours(f.absent_hours)+' · Saldo '+hours(f.remaining_absent_hours)}</p>
      </article>;
    })}
    <h3>Contatos recentes</h3>
    {error ? <p role="alert">{error}</p> : !contacts.length && <p>Sem contatos registrados.</p>}
    {contacts.slice(0,3).map((c,i)=><article key={c.id}>
      <b>{dateBR(c.contacted_at.slice(0,10))} · {c.subject}</b>
      <p>{c.notes}</p>
      {i===0 && <div>{c.next_action} <FollowUp due={c.followup_on}/></div>}
    </article>)}
    {profile.occurrences && <><h3>Ocorrências recentes</h3>
      {!profile.occurrences.length && <p>Sem ocorrências.</p>}
      {profile.occurrences.slice(0,3).map((o:Obj)=><article key={o.id}>
        <b>{o.category} · {o.class_name}</b><p>{o.description}</p>
      </article>)}
    </>}
  </div>;
}
