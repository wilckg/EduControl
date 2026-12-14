import {useEffect, useState, useRef} from 'react';
import {api, dateBR, flashError, hours, type Obj} from '../../shared';
import {canLeave} from '../../drafts';
import StudentAcademicProfile from '../../StudentAcademicProfile';
import {FollowUp, risks, returns} from './AcademicOverview';
import '../../styles/academic-monitoring.css';

const priorities = {...{exceeded:risks.exceeded, critical:risks.critical, warning:risks.warning},
  today:'Retornos hoje', late:'Retornos atrasados', uncontacted:'Em alerta sem contato',
  critical_missing:'Críticos sem contato', review:'Revisar faltas recentes'};

export function MonitoringSummary({counts, select, active}:{counts:Obj,select:(key:string)=>void,active?:string}){
  return <section className="monitor-summary" aria-label="Alunos por prioridade">
    {Object.entries(priorities).map(([key,label])=>
      <button key={key} className={key} aria-pressed={active===key} onClick={()=>select(active===key?'':key)}>
        <strong>{counts[key]??'…'}</strong>{label}
      </button>)}
  </section>;
}

export default function AcademicMonitoringPage({role,start,onReturn,revision}:{role:string,start:Obj,revision:number,onReturn?:()=>void}){
  const listScroll=useRef<number|null>(null);
  const [filters,setFilters]=useState<Obj>(start.filters||{});
  const [page,setPage]=useState(1);
  const [result,setResult]=useState<Obj>();
  const [profile,setProfile]=useState<Obj|undefined>(start.profile);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    if(profile)return;
    const controller=new AbortController();
    setLoading(true);
    setError('');
    const timer=setTimeout(()=>{
      const query=new URLSearchParams({...filters,page:String(page)});
      api('/academic-monitoring?'+query,{signal:controller.signal})
        .then(data=>{
          if(controller.signal.aborted)return;
          if(page>1&&!data.rows.length){setPage(1);return}
          setResult(data);
          if(listScroll.current!==null){
            const top=listScroll.current;
            listScroll.current=null;
            requestAnimationFrame(()=>window.scrollTo(0,top));
          }
          setLoading(false);
        }).catch(e=>{if(!controller.signal.aborted){setLoading(false);setError(flashError(e))}});
    },180);
    return ()=>{clearTimeout(timer);controller.abort()};
  },[filters,page,profile,revision]);

  if(profile)return <section className="panel">
    <button className="outline-btn" onClick={()=>{if(canLeave()){if(start.profile&&onReturn)onReturn();else setProfile(undefined)}}}>← Voltar</button>
    <h3>{profile.name}</h3>
    <StudentAcademicProfile studentId={profile.id} role={role} initialTab={profile.tab}/>
  </section>;

  function change(next:Obj){setFilters(next);setPage(1)}
  const binary={yes:'Sim',no:'Não'};
  const fields:[string,string,Obj][]=[
    ['course','Curso',result?.courses||{}],['group','Turma',result?.classes||{}],
    ['risk','Frequência',risks],['contact','Com contato',binary],['follow','Retorno',returns]
  ];
  if(role!=='secretaria')fields.push(['occurrence','Com ocorrência',binary]);
  return <>
    {onReturn&&<button className="outline-btn return-source" onClick={onReturn}>← Voltar</button>}
    <p className="intro">Alunos com matrícula ativa por prioridade. Selecione um indicador para filtrar a lista.</p>
    <MonitoringSummary counts={result?.summary||{}} active={filters.priority}
      select={priority=>change({priority})}/>
    <p className="intro">Revisar faltas recentes considera duas faltas seguidas ou pelo menos três nas últimas cinco chamadas. Justificativas contam nas horas de ausência, mas ficam fora dessa revisão.</p>
    <section className="panel">
      <div className="monitor-filters">
        <label className="field">Aluno<input type="search" placeholder="Pesquisar nome" value={filters.q||''}
          onChange={e=>change({...filters,q:e.target.value})}/></label>
        {fields.map(([key,label,values])=><label key={key} className="field">{label}
          <select value={filters[key]||''} onChange={e=>change({...filters,[key]:e.target.value})}>
            <option value="">Todos</option>
            {Object.entries(values).map(([id,text])=><option key={id} value={id}>{text}</option>)}
          </select></label>)}
        <button className="outline-btn" onClick={()=>change({})}>Limpar filtros</button>
      </div>
      {error?<p role="alert">{error}</p>:loading?<p role="status">Carregando acompanhamento…</p>:result&&<>
        <p role="status">{result.total} matrícula(s) encontrada(s) {filters.student?' · Aluno selecionado nos alertas':''}</p>
        {result.total>0&&<div className="table-wrap"><table>
          <thead><tr>{['Aluno / turma','Frequência','Último contato','Retorno','Ações'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{result.rows.map((r:Obj)=>{
            const link=(tab:string,label:string)=><button className="text-action"
              onClick={()=>{listScroll.current=window.scrollY;setProfile({id:r.student,name:r.name,tab});window.scrollTo(0,0)}}>{label}</button>;
            return <tr key={r.id}>
              <td><b>{r.name}</b><br/>{result.courses[r.course]} · {result.classes[r.group]}</td>
              <td><span className={'monitor-badge '+r.risk}>{risks[r.risk]}</span>
                {r.risk!=='empty'&&<><br/>{r.rate}% · Saldo {hours(r.remaining)}</>}
                {r.signals?.includes('consecutive')&&<div className="monitor-badge warning">2 faltas seguidas</div>}
                {r.signals?.includes('repeated')&&<div className="monitor-badge warning">3 ou mais em 5 chamadas</div>}</td>
              <td>{r.last?dateBR(r.last):'Sem contato'}</td><td><FollowUp due={r.due}/></td>
              <td><div className="monitor-links">{link('overview','Ficha')}{link('attendance','Chamadas')}
                {role!=='secretaria'&&link('occurrences','Ocorrências')}{link('contacts','Contatos')}
                {role!=='coordenador'&&link('new-contact','Registrar contato')}</div></td>
            </tr>;
          })}</tbody>
        </table></div>}
        {result.total>20&&<div className="monitor-links">
          <button className="outline-btn" disabled={page===1} onClick={()=>setPage(page-1)}>Anterior</button>
          Página {page} de {Math.ceil(result.total/20)}
          <button className="outline-btn" disabled={page*20>=result.total} onClick={()=>setPage(page+1)}>Próxima</button>
        </div>}
      </>}
    </section>
  </>;
}
