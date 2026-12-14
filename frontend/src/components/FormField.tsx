import type {ChangeEvent,ReactNode} from 'react';

type Option={value:string|number;label:string};
type Props={label:string;value:string|number;onChange:(value:string)=>void;name?:string;type?:'text'|'email'|'password'|'date'|'number'|'textarea'|'select';options?:Option[];required?:boolean;minLength?:number;maxLength?:number;placeholder?:string;disabled?:boolean;hint?:ReactNode;className?:string};
export default function FormField({label,value,onChange,name,type='text',options,required=false,minLength,maxLength,placeholder,disabled=false,hint,className=''}:Props){
 const common={name,required,disabled,value:String(value??''),onChange:(event:ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>onChange(event.target.value)};
 return <label className={`field ${className}`}><span>{label}{required&&<span className="ec-required" aria-hidden="true"> *</span>}</span>
 {options||type==='select'?<select {...common}><option value="">Selecione</option>{(options||[]).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:
 type==='textarea'?<textarea {...common} minLength={minLength} maxLength={maxLength} placeholder={placeholder}/>:
 <input {...common} type={type} minLength={minLength} maxLength={maxLength} placeholder={placeholder}/>}
 {hint&&<small className="ec-field-hint">{hint}</small>}
 </label>;
}
