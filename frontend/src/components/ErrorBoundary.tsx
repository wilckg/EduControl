import React from 'react';
type State={failed:boolean};
export default class ErrorBoundary extends React.Component<React.PropsWithChildren,State>{
 state:State={failed:false};
 static getDerivedStateFromError():State{return {failed:true}}
 componentDidCatch(error:Error,info:React.ErrorInfo){console.error('Erro inesperado na interface EduControl',error,info.componentStack)}
 render(){if(this.state.failed)return <main className="ec-fatal-error" role="alert"><h1>Não foi possível carregar esta tela</h1><p>Ocorreu um erro inesperado. Seus registros salvos no servidor não foram alterados.</p><button className="primary" onClick={()=>window.location.reload()}>Recarregar aplicação</button></main>;return this.props.children}
}
