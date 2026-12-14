import {useEffect,useState} from 'react';
import {api,dateBR,flashError,hours} from '../../shared';
import type {Obj} from '../../shared';
import {BookOpen,CalendarDays,ClipboardCheck,RefreshCw,UserRound} from 'lucide-react';

/** A visão usa o endpoint de histórico existente; nenhuma escrita é feita aqui. */
export default function AttendanceClassPanel({classId,refreshToken,onOpenLesson,onOpenStudent}:{
 classId:number;refreshToken:number;onOpenLesson:(id:number)=>void;onOpenStudent:(id:number)=>void;
}){
 const [overview,setOverview]=useState<Obj|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [filter,setFilter]=useState('');
 const [showAll,setShowAll]=useState(false);
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  let active=true;setLoading(true);setError('');setOverview(null);setFilter('');setShowAll(false);
  api(`/classes/${classId}/overview`).then(result=>{if(active)setOverview(result)}).catch(err=>{if(active)setError(flashError(err))}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[classId,refreshToken,retry]);
 if(loading)return <section className="panel attendance-history-panel" role="status">Carregando histórico da turma...</section>;
 if(error)return <section className="panel attendance-history-panel"><p className="text-error">Não foi possível consultar a turma: {error}</p><button type="button" className="outline-btn" onClick={()=>setRetry(v=>v+1)}>Tentar novamente</button></section>;
 if(!overview)return null;
 const lessons:Obj[]=overview.lessons||[];
 const enrollments:Obj[]=(overview.enrollments||[]).filter((e:Obj)=>e.status==='active');
 const present=lessons.reduce((sum:number,l:Obj)=>sum+Number(l.present||0),0);
 const absent=lessons.reduce((sum:number,l:Obj)=>sum+Number(l.absent||0),0);
 const delivered=lessons.reduce((sum:number,l:Obj)=>sum+Number(l.hours||0),0);
 const matches=lessons.filter((l:Obj)=>[dateBR(l.held_on),l.topic].some(v=>String(v||'').toLocaleLowerCase('pt-BR').includes(filter.toLocaleLowerCase('pt-BR'))));
 const visible=showAll?matches:matches.slice(0,5);
 return <section className="panel attendance-history-panel" aria-label="Resumo e histórico de chamadas da turma">
  <div className="attendance-history-heading"><div><h3><BookOpen size={19}/> Resumo da turma</h3><p>{overview.clazz?.name||'Turma selecionada'} · Histórico e acessos rápidos</p></div><button type="button" className="outline-btn" onClick={()=>setRetry(v=>v+1)}><RefreshCw size={15}/> Atualizar resumo</button></div>
  <div className="attendance-class-kpis">
   <div><small>Alunos ativos</small><strong>{enrollments.length}</strong></div>
   <div><small>Aulas registradas</small><strong>{lessons.length}</strong></div>
   <div><small>Horas ministradas</small><strong>{hours(delivered)}</strong></div>
   <div><small>Registros de presença</small><strong>{present+absent?`${(100*present/(present+absent)).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`:'—'}</strong></div>
  </div>
  <p className="attendance-history-explanation">O percentual acima considera registros presentes entre presenças e ausências nas chamadas existentes. Não substitui o cálculo individual de frequência por carga horária.</p>
  <div className="attendance-history-columns">
   <div className="attendance-history-block"><div className="attendance-history-section-title"><h4><CalendarDays size={17}/> Histórico de chamadas</h4><span>{lessons.length} aulas</span></div>
    <label className="field"><span>Buscar data ou conteúdo</span><input type="search" value={filter} onChange={e=>{setFilter(e.target.value);setShowAll(false)}} placeholder="Ex.: 17/11 ou Python"/></label>
    {visible.map((l:Obj)=><div className="attendance-history-item" key={l.id}><div><b>{dateBR(l.held_on)}</b><span>{l.topic||'Sem conteúdo informado'}</span><small>{hours(l.hours)} · {l.present} presentes · {l.absent} ausentes</small></div><button type="button" className="outline-btn" onClick={()=>onOpenLesson(l.id)}><ClipboardCheck size={15}/> Abrir chamada</button></div>)}
    {!matches.length&&<p className="empty">{lessons.length?'Nenhuma aula corresponde à pesquisa.':'Ainda não há aulas registradas.'}</p>}
    {matches.length>5&&<button type="button" className="attendance-history-more" onClick={()=>setShowAll(v=>!v)}>{showAll?'Mostrar menos':`Ver todas as ${matches.length} aulas`}</button>}
   </div>
   <div className="attendance-history-block"><div className="attendance-history-section-title"><h4><UserRound size={17}/> Alunos desta turma</h4><span>{enrollments.length} ativos</span></div>
    <div className="attendance-history-students">{enrollments.slice(0,8).map((e:Obj)=><div className="attendance-history-student" key={e.id}><div><b>{e.student?.name||'Aluno'}</b><small>{e.student?.registration||'Sem matrícula'} · Frequência: {Number(e.frequency?.attendance_percent??0).toLocaleString('pt-BR',{maximumFractionDigits:1})}%</small></div><button type="button" className="outline-btn" onClick={()=>onOpenStudent(e.student.id)}>Ver ficha</button></div>)}
    {!enrollments.length&&<p className="empty">Nenhum aluno ativo nesta turma.</p>}
    {enrollments.length>8&&<p className="attendance-history-explanation">Exibindo 8 de {enrollments.length} alunos. Consulte a ficha dos demais na tela Alunos.</p>}</div>
   </div>
  </div>
 </section>;
}
