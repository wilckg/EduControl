import React from 'react';

type Props={total:number;page:number;pageSize:number;onPageChange:(page:number)=>void;onPageSizeChange?:(size:number)=>void};
export default function Pagination({total,page,pageSize,onPageChange,onPageSizeChange}:Props){
 const pageCount=Math.max(1,Math.ceil(total/pageSize));
 const current=Math.min(Math.max(1,page),pageCount);
 const start=total?(current-1)*pageSize+1:0;
 const end=Math.min(current*pageSize,total);
 return <div className="ec-pagination" aria-label="Paginação de registros">
  <span className="ec-pagination-count">{total?`${start}–${end} de ${total}`:'Nenhum registro'}</span>
  {onPageSizeChange&&<label className="ec-pagination-size">Por página <select value={pageSize} onChange={e=>onPageSizeChange(Number(e.target.value))}>{[10,15,25,50].map(n=><option value={n} key={n}>{n}</option>)}</select></label>}
  <div className="ec-pagination-controls">
   <button type="button" disabled={current===1} onClick={()=>onPageChange(1)} aria-label="Primeira página">«</button>
   <button type="button" disabled={current===1} onClick={()=>onPageChange(current-1)} aria-label="Página anterior">‹</button>
   <span>Página {current} de {pageCount}</span>
   <button type="button" disabled={current>=pageCount} onClick={()=>onPageChange(current+1)} aria-label="Próxima página">›</button>
   <button type="button" disabled={current>=pageCount} onClick={()=>onPageChange(pageCount)} aria-label="Última página">»</button>
  </div>
 </div>;
}
