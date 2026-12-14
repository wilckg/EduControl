import {useLayoutEffect} from 'react';

// Each mounted editor owns its own draft. Leaving unmounts the editor.
const drafts = new Map<symbol, {name:string, saving:boolean}>();

export function useDraft(name:string, dirty:boolean, saving=false){
  useLayoutEffect(()=>{
    if(!dirty && !saving)return;
    return registerDraft(name,saving);
  },[name,dirty,saving]);
}

export function registerDraft(name:string,saving:boolean){
    const key=Symbol();
    drafts.set(key,{name,saving});
    function warn(e:BeforeUnloadEvent){e.preventDefault();if('BeforeUnloadEvent' in window)e.returnValue=''}
    window.addEventListener('beforeunload',warn);
    return ()=>{
      drafts.delete(key);
      window.removeEventListener('beforeunload',warn);
    };
}

export function canLeave(only?:string){
  const pending=[...drafts.values()].filter(d=>!only||d.name===only);
  if(pending.some(d=>d.saving)){
    window.alert('Aguarde a conclusão do salvamento.');
    return false;
  }
  return !pending.length || window.confirm('Descartar alterações não salvas em '+pending.map(d=>d.name).join(', ')+'?');
}

export function changed(values:Record<string,unknown>, original:Record<string,unknown>={}){
  return Object.keys(values).some(k=>String(values[k]??'')!==String(original[k]??''));
}
