import React,{useEffect,useState} from 'react';
import Pagination from './Pagination';
type Props={headers:string[];rows:React.ReactNode[][];pageSize?:number};
export default function DataTable({headers,rows,pageSize=15}:Props){
 const [page,setPage]=useState(1);
 const [size,setSize]=useState(pageSize);
 useEffect(()=>{setPage(1)},[rows.length]);
 const count=Math.max(1,Math.ceil(rows.length/size));
 const safePage=Math.min(page,count);
 const pageRows=rows.slice((safePage-1)*size,safePage*size);
 return <div className="ec-data-table">
  <div className="table-wrap"><table><thead><tr>{headers.map((h,i)=><th key={`${i}-${h}`} scope="col">{h}</th>)}</tr></thead><tbody>{pageRows.length?pageRows.map((row,i)=><tr key={(safePage-1)*size+i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>):<tr><td colSpan={headers.length}>Nenhum registro encontrado.</td></tr>}</tbody></table></div>
  {rows.length>pageSize&&<Pagination total={rows.length} page={safePage} pageSize={size} onPageChange={setPage} onPageSizeChange={v=>{setSize(v);setPage(1)}}/>}
 </div>;
}
