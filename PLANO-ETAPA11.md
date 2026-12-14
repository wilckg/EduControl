# Etapa 11 — Central de notificações

Plano original. Consulte V1.1-ETAPA11-LOCAL.md para as entregas 11.1 a 11.4. A automação de envios permanece fora do escopo.

## Primeiro incremento local

Adicionar um sino ao cabeçalho de `frontend/src/App.tsx`, ao lado da atualização.
O número deve indicar alunos distintos com retorno vencido ou para hoje.
O painel lista o aluno uma única vez, mesmo com várias matrículas. Ao clicar,
abrir Acompanhamento na ficha de contatos. O painel pode ser atualizado no
login, ao voltar à aba, após salvar um contato e pelo botão Atualizar.

Usar a mesma seleção de contato mais recente de
`backend/app/services/academic_monitoring.py`. Para contar, reaproveitar os
campos late e today do resumo. Para listar, criar GET /api/notifications
com paginação por aluno, antes de paginar as matrículas. Retornar apenas
identificador, nome, vencimento e tipo. Não incluir observações ou fotos.

Administrador e Secretaria podem registrar o novo contato. Coordenação
pode consultar. Professor não recebe a lista administrativa. Conferir o perfil
no Flask em cada requisição. Ocultar o sino administrativo no React para
os demais perfis e limpar o estado ao trocar de usuário.

Exemplo de aceite com dados fictícios. Ana está em duas turmas e tem retorno
para segunda. Na segunda aparece uma vez em Hoje. Na terça passa a Atrasados.
Um contato mais recente com prazo para sexta retira Ana da lista até sexta.
Um contato posterior sem prazo encerra a pendência. Abrir a ficha não encerra
o retorno. Nenhum processo em segundo plano é necessário para esse fluxo.

## Segundo incremento opcional

Para registrar leitura individual, criar por Alembic uma tabela de leituras
com usuário, chave do aviso e instante de leitura. Garantir unicidade por
usuário e chave. Usar tipo, identificador do contato e vencimento na chave.
A mudança de hoje para atrasado gera novo aviso. Marcar como lido por POST
com CSRF e validar novamente o acesso. A leitura de uma pessoa não afeta
a outra. Manter separados o total de pendências e o de avisos não lidos.

## Comunicação externa opcional

O canal do histórico indica como o contato aconteceu. Ele não identifica
um número de telefone nem o destinatário autorizado. Antes de integrar
WhatsApp ou e-mail, definir quem recebe, como confirmar o endereço, registrar
preferências, permitir cancelamento e aprovar o texto. Começar com uma
prévia e confirmação manual em ambiente de teste. Não incluir histórico,
justificativas ou ocorrências na mensagem.

Se houver necessidade de envio automático com o navegador fechado, criar
uma fila persistente e um serviço worker separado no Compose. Deduplicar
por evento, destinatário e canal. Registrar tentativas, falhas, confirmação
do provedor e cancelamentos. Revalidar a pendência antes do envio. Testar
com provedor simulado, sem credenciais ou contatos reais.

## Testes mínimos

Verificar virada do dia em São Paulo, matrículas múltiplas, reagendamento,
empates de data, sessão expirada, perfis distintos e troca de conta.
Para a fase externa, verificar falhas, tentativas repetidas e cancelamento
entre o agendamento e o envio.
