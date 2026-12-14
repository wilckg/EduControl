import FormField from '../../components/FormField';
import {canLeave,changed,useDraft} from '../../drafts';
import React,{useCallback,useEffect,useState} from 'react';
import{LayoutDashboard,GraduationCap,UsersRound,ClipboardCheck,Contact,MessageSquareWarning,ArrowLeftRight,BellRing,LogOut,BookOpen,Plus,ShieldCheck,RefreshCw,CalendarDays,Search,Clock3,UserCog,FilePlus2}from'lucide-react';
import {api,send,uploadPhoto,StudentPhoto,StudentIdentity,roles,menu,can,pageRoles,permitted,dateBR,hours,flashError} from '../../shared';
import type {Obj,Auth} from '../../shared';
import StudentAcademicProfile from '../../StudentAcademicProfile';
import ClassOverview from '../../ClassOverview';
import StudentImport from '../../StudentImport';
import Pagination from '../../components/Pagination';

type RecordKind='courses'|'classes'|'students';
export default function RecordModule({kind,records,courses,teachers,enrollments,classList=[],role,busy,onChange,setError,setNotice,openStudentId=null,openContacts=false,onReturn}:{kind:RecordKind,records:Obj[],courses:Obj[],teachers:Obj[],enrollments:Obj[],classList?:Obj[],role:string,busy:boolean,onChange:()=>Promise<void>,setError:(s:string)=>void,setNotice:(s:string)=>void,openStudentId?:number|null,openContacts?:boolean,onReturn?:()=>void}){
 const [mode,setMode]=useState<'list'|'new'|'detail'|'edit'|'import'>(openStudentId?'detail':'list');
 const [id,setId]=useState<number|null>(openStudentId);
 const [values,setValues]=useState<Obj>({});
 const [filter,setFilter]=useState('');
 const [currentPage,setCurrentPage]=useState(1);
 const [pageSize,setPageSize]=useState(15);
 const [courseFilter,setCourseFilter]=useState('');
 const [saving,setSaving]=useState(false);
 const [photoFile,setPhotoFile]=useState<File|null>(null);
 const [photoPreview,setPhotoPreview]=useState('');
 useEffect(()=>{if(!photoFile){setPhotoPreview('');return;}const u=URL.createObjectURL(photoFile);setPhotoPreview(u);return()=>URL.revokeObjectURL(u)},[photoFile]);
 const item=records.find(x=>x.id===id);
 const creator=can(role,['admin','secretaria']);
 const editor=kind==='students'?can(role,['admin','coordenador','secretaria']):creator;
 const remover=creator;
 const title={courses:'Cursos',classes:'Turmas',students:'Alunos'}[kind];
 const singular={courses:'curso',classes:'turma',students:'aluno'}[kind];
 const startNew=()=>{setPhotoFile(null);setValues(kind==='courses'?{min_attendance:75}:{});setId(null);setMode('new')};
 const open=(row:Obj)=>{setPhotoFile(null);setId(row.id);setValues({...row});setMode('detail')};
 const back=()=>{setPhotoFile(null);setMode('list');setId(null);setValues({})};
 const editing=mode==='edit'||mode==='new';
 useDraft('cadastro',editing && (!!photoFile||changed(values,mode==='edit'?item:kind==='courses'?{min_attendance:75}:{})),saving);
 const leave=()=>{
   if(!canLeave())return;
   if(mode==='edit'){setPhotoFile(null);setValues({...item});setMode('detail');return}
   if(mode==='detail'&&openStudentId&&onReturn){onReturn();return}
   back();
 };
 const update=(key:string,value:any)=>setValues(v=>({...v,[key]:value}));
 const persist=async(e:React.FormEvent)=>{e.preventDefault();setSaving(true);setError('');try{
   const body:Obj=kind==='courses'?{name:values.name,hours:Number(values.hours),min_attendance:Number(values.min_attendance)}:kind==='classes'?{name:values.name,course_id:Number(values.course_id),teacher_id:values.teacher_id?Number(values.teacher_id):null,start_date:values.start_date||null,end_date:values.end_date||null}:{name:values.name,registration:values.registration,email:values.email||'',school:values.school||''};
   const response=await send('/'+kind+(mode==='edit'?'/'+id:''),body,mode==='edit'?'PATCH':'POST');
   let saved=response;let photoFailure='';
   if(kind==='students'&&photoFile){try{saved=await uploadPhoto(response.id,photoFile)}catch(err){photoFailure=flashError(err)}}
   await onChange();setNotice(photoFailure?'Aluno salvo, mas não foi possível enviar a foto: '+photoFailure:mode==='edit'?'Alterações salvas.':'Cadastro concluído.');setPhotoFile(null);setId(response.id);setValues({...saved});setMode('detail');
 }catch(e){setError(flashError(e))}finally{setSaving(false)}};
 const remove=async()=>{if(!item||!canLeave()||!window.confirm(`Excluir ${singular} ${item.name}? Essa ação não pode ser desfeita.`))return;setSaving(true);setError('');try{await api('/'+kind+'/'+item.id,{method:'DELETE'});await onChange();setNotice('Registro excluído.');back()}catch(e){setError(flashError(e))}finally{setSaving(false)}};
 const filtered=records.filter(x=>[x.name,x.registration,x.school,x.course,x.teacher].some(y=>String(y||'').toLowerCase().includes(filter.toLowerCase()))&&(!courseFilter||kind!=='classes'||String(x.course_id)===courseFilter));
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
 const safePage=Math.min(currentPage,pages);
 const visibleRows=filtered.slice((safePage-1)*pageSize,safePage*pageSize);
 const textField=(key:string,label:string,type='text')=><FormField key={key} name={key} label={label} type={type as 'text'|'email'|'date'|'number'} value={values[key]??''} required={!['email','school','start_date','end_date'].includes(key)} onChange={value=>update(key,value)}/>;
 if(kind==='students' && mode==='import') return <StudentImport classes={classList} onBack={back} onImported={onChange}/>;
 return <div className="record-module">
 <div className="record-heading"><div><span className="eyebrow">GESTÃO ACADÊMICA</span><h2>{mode==='list'?title:mode==='new'?'Cadastrar '+singular:mode==='import'?'Importar alunos':mode==='edit'?'Editar '+singular:'Detalhes do '+singular}</h2><p>{mode==='list'?`Consulte e filtre ${title.toLowerCase()}. Selecione Ver para abrir detalhes.`:'Visualização e alterações centralizadas no registro.'}</p></div>{mode==='list'&&creator?<div className="record-heading-actions">{kind==='students'&&<button className="outline-btn" onClick={()=>setMode('import')}>Importar planilha</button>}<button className="primary" onClick={startNew}><Plus size={17}/> Novo {singular}</button></div>:mode!=='list'&&mode!=='import'?<button className="outline-btn" onClick={leave}>← Voltar</button>:null}</div>
 {mode==='list'&&<section className="panel"><div className="record-filters"><label className="field"><span>Buscar {singular}</span><input placeholder="Nome, matrícula, professor..." value={filter} onChange={e=>{setFilter(e.target.value);setCurrentPage(1)}}/></label>{kind==='classes'&&<label className="field"><span>Filtrar por curso</span><select value={courseFilter} onChange={e=>{setCourseFilter(e.target.value);setCurrentPage(1)}}><option value="">Todos os cursos</option>{courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}</div><div className="table-wrap"><table><thead><tr><th>{kind==='classes'?'Turma':kind==='courses'?'Curso':'Aluno'}</th><th>{kind==='courses'?'Carga horária':kind==='classes'?'Curso':'Matrícula'}</th><th>{kind==='courses'?'Frequência mínima':kind==='classes'?'Professor':'Colégio'}</th><th>Ações</th></tr></thead><tbody>{visibleRows.map(x=><tr key={x.id}><td><b>{x.name}</b></td><td>{kind==='courses'?hours(x.hours):kind==='classes'?x.course:x.registration}</td><td>{kind==='courses'?x.min_attendance+'%':kind==='classes'?x.teacher:x.school||'—'}</td><td><button className="outline-btn" onClick={()=>open(x)}>Ver →</button></td></tr>)}{!filtered.length&&<tr><td colSpan={4}>Nenhum resultado encontrado.</td></tr>}</tbody></table></div><Pagination total={filtered.length} page={safePage} pageSize={pageSize} onPageChange={setCurrentPage} onPageSizeChange={v=>{setPageSize(v);setCurrentPage(1)}}/></section>}
 {mode==='detail'&&item&&<section className="panel record-detail"><div className="panel-head"><h3>{item.name}</h3><div className="form-inline">{editor&&<><button className="outline-btn" onClick={()=>{if(!canLeave())return;setPhotoFile(null);setValues({...item});setMode('edit')}}>Editar</button>{remover&&<button className="outline-btn danger-outline" disabled={saving} onClick={remove}>Excluir</button>}</>}</div></div><div className="record-facts">{(kind==='classes'?[['Curso',item.course],['Professor',item.teacher],['Início',dateBR(item.start_date)],['Término',dateBR(item.end_date)],['Alunos ativos',item.students],['Situação',item.status]]:kind==='courses'?[['Carga horária',hours(item.hours)],['Frequência mínima',item.min_attendance+'%'],['Turmas vinculadas',records.length&&'Consulte o módulo Turmas']]:[['Matrícula',item.registration],['E-mail',item.email||'—'],['Colégio',item.school||'Não informado'],['Turmas',enrollments.filter(e=>e.student.id===item.id).map(e=>e.class_name).join(', ')||'Nenhuma']]).map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>{kind==='students'&&<div className="photo-detail"><StudentPhoto student={item} large/><div><b>Fotografia do aluno</b><p>Formatos: JPG, PNG e WebP, até 3 MB. A foto será visível na chamada e no carômetro.</p>{editor&&<><input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{await uploadPhoto(item.id,file);await onChange();setNotice('Foto enviada com sucesso.')}catch(err){setError(flashError(err))}e.target.value=''}}/>{item.photo_url&&<button className="outline-btn" type="button" onClick={async()=>{if(!window.confirm('Remover foto do aluno?'))return;try{await api(`/students/${item.id}/photo`,{method:'DELETE'});await onChange();setNotice('Foto removida.')}catch(err){setError(flashError(err))}}}>Remover foto</button>}</>}</div></div>}{kind==='students'&&<StudentAcademicProfile studentId={item.id} role={role} initialTab={openContacts?'contacts':'enrollments'}/>}{kind==='classes'&&<ClassOverview classId={item.id} role={role}/>}</section>}
 {(mode==='new'||mode==='edit')&&editor&&<form className="panel form" onSubmit={persist}>
 {kind==='students'&&<div className="student-photo-form"><div className="student-photo-form-preview">{photoPreview?<img src={photoPreview} alt="Pré-visualização da foto selecionada"/>:mode==='edit'&&item?.photo_url?<StudentPhoto student={item} large/>:<div className="student-photo-placeholder"><Contact size={46}/><span>Foto do aluno</span></div>}</div><label className="student-photo-upload"><span>{photoFile?'Trocar foto selecionada':mode==='edit'?'Alterar fotografia':'Selecionar fotografia'}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>3*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)){setError('Escolha JPG, PNG ou WebP com no máximo 3 MB.');e.target.value='';return;}setPhotoFile(f)}}/></label><small>JPG, PNG ou WebP · máximo 3 MB · opcional</small>{photoFile&&<button type="button" className="text-action" onClick={()=>setPhotoFile(null)}>Remover seleção</button>}</div>}
 <div className="form-grid">{textField('name',kind==='students'?'Nome completo':kind==='classes'?'Código da turma':'Nome do curso')}{kind==='courses'&&<>{textField('hours','Carga horária','number')}{textField('min_attendance','Frequência mínima (%)','number')}</>}{kind==='students'&&<>{textField('registration','Número da matrícula')}{textField('email','E-mail','email')}{textField('school','Colégio onde estuda')}</>}{kind==='classes'&&<><label className="field"><span>Curso</span><select required value={values.course_id??''} onChange={e=>update('course_id',e.target.value)}><option value="">Selecione</option>{courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="field"><span>Professor responsável</span><select value={values.teacher_id??''} onChange={e=>update('teacher_id',e.target.value)}><option value="">Sem professor</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>{textField('start_date','Data de início','date')}{textField('end_date','Data de término','date')}</>}</div><div className="form-inline"><button className="primary" disabled={saving}>{saving?'Salvando...':'Salvar '+singular}</button><button className="outline-btn" type="button" onClick={leave}>Descartar alterações</button></div></form>}
 </div>
}

