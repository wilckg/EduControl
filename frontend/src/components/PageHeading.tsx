import type {ReactNode} from 'react';

type Props={eyebrow?:string;title:string;description?:string;actions?:ReactNode};
export default function PageHeading({eyebrow='GESTÃO ACADÊMICA',title,description,actions}:Props){
 return <div className="record-heading ec-page-heading">
  <div>{eyebrow&&<span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2>{description&&<p>{description}</p>}</div>
  {actions&&<div className="ec-page-actions">{actions}</div>}
 </div>;
}
