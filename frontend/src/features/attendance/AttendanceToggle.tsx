import type {KeyboardEvent} from 'react';

/** Alterna presença P/F; ausência justificada (J) é tratada separadamente. */
export default function AttendanceToggle({status,disabled=false,onChange,studentName}:{status:'P'|'F'|'J';disabled?:boolean;onChange:(next:'P'|'F')=>void;studentName:string}){
 const present=status==='P';
 const onKey=(e:KeyboardEvent<HTMLButtonElement>)=>{
  if(e.key==='ArrowLeft'){e.preventDefault();if(!disabled)onChange('P')}
  if(e.key==='ArrowRight'){e.preventDefault();if(!disabled)onChange('F')}
 };
 return <button
   type="button" role="switch" aria-checked={!present}
   aria-label={`Ausência de ${studentName}: ${present?'não, presente':status==='J'?'sim, justificada':'sim, falta'}`}
   title={present?'Presente — clique para marcar falta':'Ausente — clique para marcar presença'}
   disabled={disabled}
   className={`attendance-toggle ${present?'is-present':'is-absent'}`}
   onClick={()=>onChange(present?'F':'P')}
   onKeyDown={onKey}
 >
   <span className="attendance-toggle-label attendance-toggle-label-present">Presente</span>
   <span className="attendance-toggle-track" aria-hidden="true"><span className="attendance-toggle-thumb"/></span>
   <span className="attendance-toggle-label attendance-toggle-label-absent">Falta</span>
 </button>;
}
