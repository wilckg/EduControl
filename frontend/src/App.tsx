import Notifications from './components/Notifications';
import {canLeave,changed,useDraft} from './drafts';
import AttendanceClassPanel from './features/attendance/AttendanceClassPanel';
import AttendanceToggle from './features/attendance/AttendanceToggle';
import FeedbackNotice from './components/FeedbackNotice';
import InstitutionalFooter from './InstitutionalFooter';
import AuditPage from './AuditPage';
import React,{useCallback,useEffect,useState} from 'react';
import{LayoutDashboard,GraduationCap,UsersRound,ClipboardCheck,Contact,MessageSquareWarning,ArrowLeftRight,BellRing,LogOut,BookOpen,Plus,ShieldCheck,RefreshCw,CalendarDays,Search,Clock3,UserCog,FilePlus2}from'lucide-react';
import {setCsrf,api,send,uploadPhoto,StudentPhoto,StudentIdentity,roles,menu,can,pageRoles,permitted,dateBR,hours,flashError} from './shared';
import type {Obj,Auth} from './shared';
import HistoryModule from './HistoryModule';
import UserModule from './UserModule';
import RecordModule from './RecordModule';
import StudentAcademicProfile from './StudentAcademicProfile';
import ClassOverview from './ClassOverview';
import TeacherDashboard from './TeacherDashboard';
import GroupIndicators from './features/academic-monitoring/GroupIndicators';
import AcademicMonitoringPage,{MonitoringSummary} from './features/academic-monitoring/AcademicMonitoringPage';
import {FollowUp} from './features/academic-monitoring/AcademicOverview';
import SecretaryDashboard from './SecretaryDashboard';
import Login from './Login';
import Table from './Table';
import Reports from './Reports';

export default function App(){
 const [session,setSession]=useState(0);
 return <Session key={session} onLogout={()=>setSession(v=>v+1)}/>;
}

function Session({onLogout}:{onLogout:()=>void}){
 const [trail,setTrail]=useState<{page:string,scroll:number}[]>([]);
 const [savedRows,setSavedRows]=useState<Obj[]>([]);
 const [contactVersion,setContactVersion]=useState(0);
 useEffect(()=>{
   const update=()=>setContactVersion(v=>v+1);
   window.addEventListener('contacts-saved',update);
   return ()=>window.removeEventListener('contacts-saved',update);
 },[]);
 const [monitorStart,setMonitorStart]=useState<Obj>({});
 const[directContactId,setDirectContactId]=useState<number|null>(null);const[auth,setAuth]=useState<Auth|null>(null);const[loading,setLoading]=useState(true);const[page,setPage]=useState('dashboard');const[data,setData]=useState<Obj>({});const[error,setError]=useState('');const[notice,setNotice]=useState('');const[busy,setBusy]=useState(false);
 const[form,setForm]=useState<Obj>({});const[crudView,setCrudView]=useState<'list'|'new'|'detail'|'edit'>('list');const[selectedId,setSelectedId]=useState<number|null>(null);const[chosenClass,setChosenClass]=useState('');const[chosenLesson,setChosenLesson]=useState('');const[attendance,setAttendance]=useState<Obj[]>([]);const[attendanceSearch,setAttendanceSearch]=useState('');const[onlyMissing,setOnlyMissing]=useState(false);const[attendanceSaved,setAttendanceSaved]=useState(true);const[attendanceLoading,setAttendanceLoading]=useState(false);const[attendanceHistoryVersion,setAttendanceHistoryVersion]=useState(0);const[search,setSearch]=useState('');const[occStudent,setOccStudent]=useState<Obj|null>(null);const[occCategory,setOccCategory]=useState('Acompanhamento');const[occDescription,setOccDescription]=useState('');const[editingUser,setEditingUser]=useState<number|null>(null);
 const refresh=useCallback(async()=>{
   if(!auth)return;
   try{
    const endpoints:Obj={dashboard:'/dashboard',courses:'/courses',classes:'/classes',students:'/students',enrollments:'/enrollments'};
    if(auth.user.role==='admin')endpoints.users='/users';
    if(can(auth.user.role,['admin','coordenador','secretaria']))endpoints.alerts='/alerts';
    if(auth.user.role==='secretaria'){endpoints.secretaria='/secretaria/summary';endpoints.teachers='/teachers';}
    if(can(auth.user.role,['admin','coordenador','professor']))endpoints.occurrences='/occurrences';
    if(can(auth.user.role,['admin','coordenador','secretaria']))endpoints.transfers='/transfers';
    const entries=await Promise.all(Object.entries(endpoints).map(async([k,v])=>[k,await api(v as string)]));setData(Object.fromEntries(entries));setError('');
   }catch(e){setError(flashError(e));}
 },[auth]);
 useEffect(()=>{api('/auth/me').then((a:Auth)=>{setCsrf(a.csrf);setAuth(a)}).catch(()=>{}).finally(()=>setLoading(false));},[]);
 useEffect(()=>{refresh()},[refresh]);
 useEffect(()=>{
   if(!auth || !permitted(auth.user.role,'monitoring') || !['dashboard','alerts'].includes(page))return;
   const controller=new AbortController();
   const summary=page==='dashboard';
   api(summary?'/academic-monitoring/summary':'/alerts',{signal:controller.signal})
     .then(value=>setData(old=>({...old,[summary?'monitorSummary':'alerts']:value})))
     .catch(e=>{if(!controller.signal.aborted)setError(flashError(e))});
   return ()=>controller.abort();
 },[page,auth,data.dashboard,contactVersion]);
 useEffect(()=>{if(!chosenClass){setChosenLesson('');return;}api(`/classes/${chosenClass}/lessons`).then(x=>setData(old=>({...old,lessons:x}))).catch(e=>setError(flashError(e)))},[chosenClass]);
 useEffect(()=>{let cancelled=false;if(!chosenLesson){setAttendance([]);setAttendanceLoading(false);return;}setAttendance([]);setAttendanceLoading(true);api(`/lessons/${chosenLesson}/attendance`).then(x=>{if(cancelled)return;setSavedRows(x.records);setAttendance(x.records);setAttendanceSaved(true);setAttendanceSearch('');setOnlyMissing(false)}).catch(e=>{if(!cancelled)setError(flashError(e))}).finally(()=>{if(!cancelled)setAttendanceLoading(false)});return()=>{cancelled=true};},[chosenLesson]);
 const lessonDirty=changed(form);
 const occurrenceDirty=!!occStudent&&(!!occDescription||occCategory!=='Acompanhamento');
 useDraft('chamada',!attendanceSaved,busy);
 useDraft('nova aula',lessonDirty);
 useDraft('ocorrência diária',occurrenceDirty);
 const resetAttendance=()=>{setAttendance(savedRows);setAttendanceSaved(true)};
 const closeOccurrence=()=>{setOccStudent(null);setOccDescription('');setOccCategory('Acompanhamento')};
 const confirmDiscard=(keepLesson=false)=>{
   if(keepLesson){
     if(!canLeave('chamada')||!canLeave('ocorrência diária'))return false;
   }else if(!canLeave())return false;
   if(!attendanceSaved)resetAttendance();
   closeOccurrence();
   if(!keepLesson)setForm({});
   return true;
 };

 const applyRows=(next:Obj[])=>{
   setAttendance(next);
   setAttendanceSaved(next.every((row,i)=>row.status===savedRows[i]?.status));
 };
 const changeAttendance=(enrollmentId:number,status:'P'|'F'|'J')=>{applyRows(attendance.map(a=>a.enrollment_id===enrollmentId?{...a,status}:a))};
 const action=async(fn:()=>Promise<any>)=>{setBusy(true);setError('');setNotice('');try{await fn();setNotice('Operação realizada com sucesso.');await refresh()}catch(e){setError(flashError(e))}finally{setBusy(false)}};
 const field=(key:string,label:string,type='text',opts?:Obj[])=> <label className="field" key={key}><span>{label}</span>{opts?<select value={form[key]??''} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="">Selecione</option>{opts.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select>:type==='textarea'?<textarea value={form[key]??''} onChange={e=>setForm({...form,[key]:e.target.value})} required/>:<input type={type} value={form[key]??''} onChange={e=>setForm({...form,[key]:e.target.value})} required={key!=='email'}/> }</label>;
 const submit=(handler:()=>Promise<any>,children:React.ReactNode)=> <form className="panel form" onSubmit={e=>{e.preventDefault();action(handler)}}><h3><Plus size={17}/> Novo registro</h3><div className="form-grid">{children}</div><button disabled={busy} className="primary" type="submit">{busy?'Salvando...':'Salvar'}</button></form>;
 if(loading)return <div className="loading">Carregando EduControl...</div>;
 if(!auth)return <Login onLogin={a=>{setCsrf(a.csrf);setAuth(a)}}/>;
 const {user}=auth;const cls:Obj[]=data.classes||[];const studs:Obj[]=data.students||[];const enroll:Obj[]=data.enrollments||[];const courses:Obj[]=data.courses||[];
 const classOpts=cls.map(x=>({id:x.id,name:`${x.name} • ${x.course}`}));const studentOpts=studs.map(x=>({id:x.id,name:x.name}));
 const relevant=chosenClass?enroll.filter(e=>String(e.class_id)===chosenClass&&e.status==='active'):[];
 const previous=trail.at(-1);
 const from=(source:string)=>trail.some(entry=>entry.page===source);
 const go=(p:string,shortcut=false)=>{
   if(!permitted(user.role,p)||!confirmDiscard())return false;
   setTrail(shortcut?[...trail,{page,scroll:window.scrollY}]:[]);
   setMonitorStart({});setDirectContactId(null);setPage(p);
   setNotice('');setError('');
   window.scrollTo(0,0);
   return true;
 };
 const back=()=>{
   if(!previous)return;
   setPage(previous.page);setTrail(trail.slice(0,-1));setDirectContactId(null);
   setError('');setNotice('');
   requestAnimationFrame(()=>window.scrollTo(0,previous.scroll));
 };
 const openStudentFromAttendance=(id:number)=>{if(go('students',true))setDirectContactId(id)};
 const openTeacherClass=(id:number)=>{if(go('attendance',true)){setChosenClass(String(id));setChosenLesson('')}};
 const navigate=(p:string)=>{if(p!==page||directContactId)go(p)};
 const shortcut=(p:string)=>{go(p,true)};


 return <div className="shell"><aside className="sidebar"><div className="brand"><span className="brand-icon"><GraduationCap/></span><span>Edu<span className="accent">Control</span><small>FÁBRICA DE PROGRAMADORES</small></span></div><nav>{menu.filter(([id])=>permitted(user.role,id)).map(([id,title,Icon])=><button key={id} className={page===id?'nav active':'nav'} onClick={()=>navigate(id)}><Icon size={18}/>{title}</button>)}</nav><div className="sidebar-bottom"><span className="avatar">{user.name.slice(0,1)}</span><div><b>{user.name}</b><small>{roles[user.role]}</small></div><button title="Sair" onClick={()=>{if(!confirmDiscard())return;setBusy(true);api('/auth/logout',{method:'POST'}).then(()=>{setCsrf('');onLogout()}).catch(e=>{setBusy(false);setError(flashError(e))})}}><LogOut size={18}/></button></div></aside>
 <main className="main"><header className="topbar"><div><small>EduControl / {menu.find(m=>m[0]===page)?.[1]}</small><h1>{menu.find(m=>m[0]===page)?.[1]}</h1></div><div className="top-actions">{permitted(user.role,'monitoring')&&<Notifications role={user.role} version={data.dashboard}/>} <span className="role"><ShieldCheck size={15}/>{roles[user.role]}</span><button className="iconbtn" title="Atualizar" onClick={()=>refresh()}><RefreshCw size={19}/></button></div></header>
 <FeedbackNotice kind="error" message={error} onClose={()=>setError('')}/><FeedbackNotice kind="success" message={notice} onClose={()=>setNotice('')}/>
 {previous&&!directContactId&&page!=='monitoring'&&<button className="outline-btn return-source" onClick={()=>{if(confirmDiscard())back()}}>← Voltar para {menu.find(m=>m[0]===previous.page)?.[1]}</button>}
 {page==='dashboard'&&permitted(user.role,'monitoring')&&<>
   <h3>Acompanhamento acadêmico</h3>

   <MonitoringSummary counts={data.monitorSummary||{}} select={priority=>{shortcut('monitoring');setMonitorStart({filters:{priority}})}}/>
 </>}
 {page==='monitoring'&&permitted(user.role,page)&&<AcademicMonitoringPage revision={contactVersion} onReturn={previous?back:undefined} role={user.role} start={monitorStart}/>}
 {page==='dashboard'&&user.role==='secretaria'&&<SecretaryDashboard data={data} onNavigate={shortcut} onContactStudent={sid=>{if(go('students',true))setDirectContactId(sid)}}/> }
 {page==='dashboard'&&user.role==='professor'&&<TeacherDashboard data={data} user={user} onNavigate={shortcut} onOpenClass={openTeacherClass}/> }
 {page==='dashboard'&&can(user.role,['admin','coordenador'])&&<><p className="intro">Bem-vindo(a), {user.name.split(' ')[0]}. Acompanhe a operação acadêmica em tempo real.</p><div className="stats">{[['Turmas ativas',data.dashboard?.classes||0,GraduationCap],['Alunos matriculados',data.dashboard?.students||0,UsersRound],['Frequência registrada',data.dashboard?.average_attendance==null?'—':`${data.dashboard.average_attendance}%`,ClipboardCheck],['Alertas de frequência',data.dashboard?.alerts||0,BellRing]].map(([label,value,Icon]:any)=><div className="stat" key={label}><div className="statline"><span>{label}</span><Icon size={21}/></div><strong>{value}</strong><small>Dados da instituição</small></div>)}</div><div className="two-col"><section className="panel"><h3>Turmas em andamento</h3>{cls.map(c=><div className="item" key={c.id}><div><b>{c.name}</b><small>{c.course} • {c.teacher}</small></div><span className="pill blue">{c.students} alunos</span></div>)}</section><section className="panel"><h3>Alunos que precisam de atenção</h3>{(data.alerts||[]).length===0?<p className="empty">Nenhum alerta no momento.</p>:(data.alerts||[]).slice(0,6).map((a:Obj)=><div className="item" key={a.enrollment_id}><div><b>{a.student.name}</b><small>{a.class_name} • {hours(a.absent_hours)} de faltas</small></div><span className={'pill '+(a.severity==='exceeded'?'red':'orange')}>{a.severity==='exceeded'?'Limite excedido':a.severity==='critical'?'Crítico':'Atenção'}</span></div>)}</section></div></>}
 {(page==='dashboard'||from('dashboard'))&&can(user.role,['admin','coordenador'])&&<div hidden={page!=='dashboard'}>
   <GroupIndicators open={group=>{shortcut('monitoring');setMonitorStart({filters:{group}})}}/>
 </div>}
 {permitted(user.role,page)&&['courses','classes','students'].includes(page)&&<RecordModule onReturn={previous?back:undefined} key={page+String(directContactId??'')} openStudentId={page==='students'?directContactId:null} openContacts={Boolean(directContactId)&&previous?.page==='dashboard'&&user.role==='secretaria'} kind={page as 'courses'|'classes'|'students'} records={page==='courses'?courses:page==='classes'?cls:studs} courses={courses} teachers={(data.users||data.teachers||[]).filter((u:Obj)=>u.role==='professor')} enrollments={enroll} classList={cls} role={user.role} busy={busy} onChange={refresh} setError={setError} setNotice={setNotice}/>}
 {permitted(user.role,'attendance')&&(page==='attendance'||from('attendance'))&&<div hidden={page!=='attendance'}>
 <section className="panel"><h3><CalendarDays size={19}/> Chamada diária</h3><p className="intro">Selecione a turma e abra a aula. Alterne o status para registrar presença ou falta; em caso de ausência, você também pode indicar justificativa.</p>
 <label className="field"><span>Turma</span><select value={chosenClass} onChange={e=>{if(!confirmDiscard())return;setChosenClass(e.target.value);setChosenLesson('');setOccStudent(null);setAttendanceSaved(true)}}><option value="">Selecione a turma</option>{classOpts.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 {chosenClass&&can(user.role,['admin','professor'])&&<form className="form-inline" onSubmit={e=>{e.preventDefault();if(!confirmDiscard(true))return;action(async()=>{const lesson=await send('/lessons',{class_id:Number(chosenClass),held_on:form.held_on,hours:Number(form.hours),topic:form.topic});setForm({});const lessons=await api(`/classes/${chosenClass}/lessons`);setData(old=>({...old,lessons}));setChosenLesson(String(lesson.id));setAttendanceHistoryVersion(v=>v+1)})}}><input type="date" required value={form.held_on||''} onChange={e=>setForm({...form,held_on:e.target.value})}/><input type="number" min="0.5" max="24" step="0.5" required placeholder="Horas" value={form.hours||''} onChange={e=>setForm({...form,hours:e.target.value})}/><input placeholder="Conteúdo ministrado" required value={form.topic||''} onChange={e=>setForm({...form,topic:e.target.value})}/><button className="primary" disabled={busy} type="submit">Criar e abrir chamada</button>{lessonDirty&&<button type="button" className="outline-btn" disabled={busy} onClick={()=>{if(canLeave('nova aula'))setForm({})}}>Descartar aula</button>}</form>}
 {chosenClass&&<label className="field"><span>Ou abra uma aula existente</span><select value={chosenLesson} onChange={e=>{if(!confirmDiscard())return;setChosenLesson(e.target.value);setOccStudent(null);setAttendanceSaved(true)}}><option value="">Selecione uma aula</option>{(data.lessons||[]).map((l:Obj)=><option key={l.id} value={l.id}>{dateBR(l.held_on)} • {hours(l.hours)} • {l.topic}</option>)}</select></label>}</section>
 {chosenClass&&<AttendanceClassPanel classId={Number(chosenClass)} refreshToken={attendanceHistoryVersion} onOpenLesson={id=>{if(!confirmDiscard())return;setChosenLesson(String(id));setOccStudent(null);setAttendanceSaved(true)}} onOpenStudent={openStudentFromAttendance}/>}
 {chosenLesson&&<section className="panel">
 <div className="attendance-panel-head"><h3><ClipboardCheck size={19}/> Lista de presença</h3><span className={'save-status '+(attendanceSaved?'ok':'pending')} role="status">{attendanceSaved?'Chamada salva':'Alterações não salvas'}</span></div>
 <p className="attendance-panel-subtitle">Clique no toggle para alternar entre <b>Presente</b> e <b>Falta</b>. A justificativa é opcional quando há ausência. As mudanças só são registradas ao salvar.</p>
 {attendanceLoading?<div className="attendance-empty" role="status">Carregando a lista de presença...</div>:<>
 <div className="attendance-toolbar"><div className="attendance-toolbar-summary"><span className="attendance-stat">{attendance.length} alunos</span><span className="attendance-stat present">{attendance.filter(a=>a.status==='P').length} presentes</span><span className="attendance-stat absent">{attendance.filter(a=>a.status!=='P').length} faltas ({attendance.filter(a=>a.status==='J').length} justificadas)</span></div>{can(user.role,['admin','professor'])&&<button type="button" disabled={busy||attendance.length===0} onClick={()=>{if(attendance.some(a=>a.status!=='P')){applyRows(attendance.map(a=>({...a,status:'P'})))}}}>Marcar todos presentes</button>}</div>
 <div className="attendance-tools"><label className="field"><span>Buscar aluno</span><input aria-label="Buscar aluno na chamada" value={attendanceSearch} onChange={e=>setAttendanceSearch(e.target.value)} placeholder="Nome ou matrícula"/></label><label className="attendance-filter"><input type="checkbox" checked={onlyMissing} onChange={e=>setOnlyMissing(e.target.checked)}/> Somente faltantes</label></div>
 <div className="attendance-head"><span>Aluno</span><span>Presença</span><span>Justificativa</span><span>Registro diário</span></div>
 {attendance.filter(a=>(!onlyMissing||a.status!=='P')&&[a.student.name,a.student.registration].some((v:string)=>String(v||'').toLocaleLowerCase('pt-BR').includes(attendanceSearch.toLocaleLowerCase('pt-BR')))).map(a=><div className="attendance-row" key={a.enrollment_id}>
  <div className="student-short"><StudentPhoto student={a.student}/><div><StudentIdentity student={a.student}/><small>{a.student.registration}</small></div></div>
  <AttendanceToggle status={a.status} studentName={a.student.name} disabled={busy||!can(user.role,['admin','professor'])} onChange={next=>changeAttendance(a.enrollment_id,next)}/>
  <label className={'attendance-justification '+(a.status==='J'?'is-justified':'')+(a.status==='P'||busy||!can(user.role,['admin','professor'])?' is-disabled':'')}><input type="checkbox" aria-label={'Justificar ausência de '+a.student.name} disabled={a.status==='P'||busy||!can(user.role,['admin','professor'])} checked={a.status==='J'} onChange={e=>changeAttendance(a.enrollment_id,e.target.checked?'J':'F')}/><span>{a.status==='P'?'Não se aplica':a.status==='J'?'Justificada':'Justificar'}</span></label>
  <button type="button" className="outline-btn" onClick={()=>openStudentFromAttendance(a.student.id)}><UserCog size={16}/> Ficha</button>
  <button type="button" className="outline-btn" onClick={()=>{if(!canLeave('ocorrência diária'))return;setOccStudent(a.student);setOccCategory('Acompanhamento');setOccDescription('')}}><FilePlus2 size={16}/> Ocorrência</button>
 </div>)}
 {attendance.length===0&&<div className="attendance-empty">Nenhum aluno registrado nesta aula.</div>}
 {attendance.length>0&&attendance.filter(a=>(!onlyMissing||a.status!=='P')&&[a.student.name,a.student.registration].some((v:string)=>String(v||'').toLocaleLowerCase('pt-BR').includes(attendanceSearch.toLocaleLowerCase('pt-BR')))).length===0&&<div className="attendance-empty">Nenhum aluno encontrado com os filtros selecionados.</div>}
 <div className="attendance-save-bar">{!attendanceSaved&&<button className="outline-btn" disabled={busy} onClick={()=>{if(canLeave('chamada'))resetAttendance()}}>Descartar alterações</button>}<span className="attendance-status-message">{attendanceSaved?'Todos os registros exibidos estão salvos.':'Existem mudanças pendentes. Clique em salvar antes de mudar de tela ou aula.'}</span>{can(user.role,['admin','professor'])&&<button className="primary save" disabled={busy||attendanceSaved||attendance.length===0} onClick={()=>action(async()=>{await send(`/lessons/${chosenLesson}/attendance`,{records:attendance.map(a=>({enrollment_id:a.enrollment_id,status:a.status}))},'PUT');setSavedRows(attendance);setAttendanceSaved(true);setAttendanceHistoryVersion(v=>v+1)})}>{busy?'Salvando...':'Salvar chamada'}</button>}</div>
 </>}</section>}
 {chosenLesson&&occStudent&&<section className="panel occurrence-inline"><h3>Ocorrência diária — {occStudent.name}</h3><p className="intro">Registre uma ocorrência vinculada à turma selecionada. A data e o responsável serão armazenados automaticamente.</p><form onSubmit={e=>{e.preventDefault();action(async()=>{await send('/occurrences',{student_id:occStudent.id,class_id:Number(chosenClass),category:occCategory,description:occDescription});setOccStudent(null);setOccDescription('')})}}><label className="field"><span>Categoria</span><select value={occCategory} onChange={e=>setOccCategory(e.target.value)}>{['Acompanhamento','Comportamento','Dificuldade de aprendizagem','Elogio','Orientação pedagógica'].map(c=><option key={c}>{c}</option>)}</select></label><label className="field"><span>Descrição (mínimo de 5 caracteres)</span><textarea required minLength={5} value={occDescription} onChange={e=>setOccDescription(e.target.value)}/></label><div className="form-inline"><button className="primary" disabled={busy} type="submit">Salvar ocorrência</button><button type="button" className="outline-btn" onClick={()=>{if(canLeave('ocorrência diária'))closeOccurrence()}}>Descartar ocorrência</button></div></form></section>}
 </div>}
 {permitted(user.role,page)&&page==='carometro'&&<><p className="intro">Carômetro com fotos de alunos cadastrados; selecione um nome para ampliar.</p><div className="faces">{studs.map(s=><div className="face" key={s.id}><div className="faceavatar"><StudentPhoto student={s}/></div><h4><StudentIdentity student={s}/></h4><small>{s.school||'Colégio não informado'}</small><small>{s.registration}</small><span className="pill blue">{enroll.filter(e=>e.student.id===s.id&&e.status==='active').map(e=>e.class_name).join(', ')||'Sem turma ativa'}</span>{can(user.role,['admin','professor'])&&<button onClick={()=>{setPage('occurrences');setForm({student_id:s.id})}}>Registrar ocorrência</button>}</div>)}</div></>}
 {permitted(user.role,page)&&page==='occurrences'&&<HistoryModule key="occurrences" kind="occurrences" records={data.occurrences||[]} students={studs} classes={cls} enrollments={enroll} role={user.role} onChange={refresh} setError={setError} setNotice={setNotice}/>}
 {permitted(user.role,page)&&page==='transfers'&&<HistoryModule key="transfers" kind="transfers" records={data.transfers||[]} students={studs} classes={cls} enrollments={enroll} role={user.role} onChange={refresh} setError={setError} setNotice={setNotice}/>}
 {page==='audit'&&user.role==='admin'&&<AuditPage/>}
 {page==='users'&&user.role==='admin'&&<UserModule users={data.users||[]} currentId={user.id} onChange={refresh} setError={setError} setNotice={setNotice}/>}
 {permitted(user.role,page)&&page==='reports'&&<Reports courses={courses} classes={cls} students={studs}/>}
 {permitted(user.role,'alerts')&&(page==='alerts'||from('alerts'))&&<div hidden={page!=='alerts'}><div className="hint"><Clock3 size={18}/> Limites configuráveis por curso. Atenção: até 8h restantes; crítico: até 4h; excedido: acima do máximo permitido.</div><section className="panel"><h3>Risco de frequência</h3><Table headers={['Aluno','Turma','Faltas','Horas restantes','Frequência realizada','Situação','Último contato','Retorno','Ações']} rows={(data.alerts||[]).map((a:Obj)=>[a.student.name,a.class_name,hours(a.absent_hours),hours(a.remaining_absent_hours),`${a.attendance_percent}%`,a.severity==='exceeded'?'Limite excedido':a.severity==='critical'?'Crítico':'Atenção',dateBR(a.last),<FollowUp due={a.due}/>,
 <div className="monitor-links">
 <button className="text-action" onClick={()=>{shortcut('monitoring');setMonitorStart({profile:{id:a.student.id,name:a.student.name,tab:'overview'}})}}>Ficha</button>
 <button className="text-action" onClick={()=>{shortcut('monitoring');setMonitorStart({filters:{student:a.student.id}})}}>Acompanhamento</button>
 </div>])}/></section></div>}
 <InstitutionalFooter/></main></div>
}


