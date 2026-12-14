import {useEffect, useState} from 'react';
import {api, flashError} from '../../shared';

type Group = {
  id:number; name:string; course:string; active:number;
  recorded:number; alerts:number; review:number;
};

export default function GroupIndicators({open}:{open:(id:number)=>void}){
  const [groups,setGroups]=useState<Group[]>([]);
  const [error,setError]=useState('');
  const [loaded,setLoaded]=useState(false);
  const [course,setCourse]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    api('/academic-monitoring/groups',{signal:controller.signal})
      .then(rows=>{setGroups(rows);setLoaded(true)})
      .catch(e=>{if(!controller.signal.aborted)setError(flashError(e))});
    return ()=>controller.abort();
  },[]);
  const visible=groups.filter(g=>!course||g.course===course);
  return <details className="panel monitor-groups">
    <summary>Comparar turmas · matrículas ativas</summary>
    <p>Os alertas seguem o limite de horas do curso. A revisão considera faltas recentes sem justificativa. Uma matrícula pode estar nas duas colunas.</p>
    {error?<p role="alert">{error}</p>:!loaded?<p>Carregando…</p>:!groups.length?
      <p>Sem matrículas ativas.</p>:<>
      <label className="field">Curso
        <select value={course} onChange={e=>setCourse(e.target.value)}>
          <option value="">Todos</option>
          {Array.from(new Set(groups.map(g=>g.course))).sort().map(c=><option key={c}>{c}</option>)}
        </select>
      </label>
      <div className="table-wrap"><table>
        <thead><tr><th>Curso / turma</th><th>Ativas</th><th>Com chamada</th><th>Em alerta</th><th>Para revisar</th></tr></thead>
        <tbody>{visible.map(g=><tr key={g.id}>
          <td><button className="text-action" onClick={()=>open(g.id)}>{g.course} · {g.name}</button></td>
          <td>{g.active}</td><td>{g.recorded}</td><td>{g.alerts}</td>
          <td><meter min={0} max={g.active} value={g.review} aria-label="Matrículas para revisar"/> {g.review}</td>
        </tr>)}</tbody>
      </table></div>
    </>}
  </details>;
}
