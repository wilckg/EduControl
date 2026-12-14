# EduControl — guia de continuidade do Codex

**Referência de 14/12/2026 · desenvolvimento local v1.1 até a Etapa 11.5.**
Leia também `AGENTS.md`. Este arquivo descreve a árvore de trabalho examinada na escola.
A versão do pacote npm e o título de um commit antigo não identificam a entrega atual.
Sem a árvore completa, pare para verificar a transferência antes de implementar.

## 1. Primeiro minuto no outro computador

Na raiz de uma cópia recebida por canal autorizado, use PowerShell.

```powershell
git status --short --branch --untracked-files=all
git log -1 --oneline
Get-Content AGENTS.md,docs/CODEX_HANDOFF.md -Encoding UTF8
git ls-files -- backend/migrations/versions frontend/src/features scripts docs
```

Compare o SHA com o commit de transferência informado por quem o publicou.
Se a cópia veio sem Git, confira o inventário no final e obtenha a revisão
correta antes de sincronizar. Uma árvore limpa em `af75e87` está desatualizada.
O comando `git ls-files` não inclui arquivos novos ainda não adicionados.

**Primeiro prompt sugerido**

> Leia AGENTS.md e docs/CODEX_HANDOFF.md. Confira o Git, a presença do código até
> 11.5 e das quatro migrações. Verifique o Docker, identifique o banco antes de
> escrever nele e valide o ambiente local com dados fictícios. Informe divergências,
> testes e pendências. Proponha um plano para a Etapa 11.6.1 com uma caixa de teste
> local e aguarde minha aprovação. Não envie mensagens, não publique e não faça commits.

## 2. Objetivo e arquitetura

O EduControl atende à gestão acadêmica da Fábrica de Programadores. A equipe
cadastra alunos, cursos e turmas, registra frequência, acompanha faltas e contatos
e produz relatórios. O alvo atual é desenvolvimento local via Docker Compose.

| Área | Onde começar | Responsabilidade |
|---|---|---|
| Raiz | `docker-compose.yml`, `.env.example`, `README.md`, `ARCHITECTURE.md` | Serviços, configuração e contexto histórico. Para inicialização prefira a seção 6 abaixo. |
| SPA | `frontend/src/main.tsx`, `App.tsx`, `shared.tsx` | React 19, TypeScript estrito, Vite 6, Node 22. Entrada, tratamento de erro, sessão, menu, estado, atalhos, requests e CSRF. Vite encaminha `/api` ao Flask. |
| Telas | `frontend/src/features/{records,users,history,imports,reports,attendance,academic-monitoring}/` | Cadastros, históricos, planilhas, relatórios, chamadas, comparação e acompanhamento. Vários arquivos homônimos na raiz de src só reexportam implementações. |
| Interface | `frontend/src/components/`, `styles/`, `style.css`, `frontend/public/` | Formulários, tabelas, paginação, notificações, diretório e prévia. Logos e imagens institucionais são ativos estáticos. Fotos de alunos ficam fora de public. |
| Fluxos | `StudentAcademicProfile.tsx`, `StudentContacts.tsx`, `ClassOverview.tsx`, `SecretaryDashboard.tsx`, `TeacherDashboard.tsx`, `AuditPage.tsx`, `AttendanceExport.tsx` | Fichas e painéis. Visão de Administração e Coordenação também em App. `drafts.ts` protege rascunhos e `whatsapp.ts` valida e monta a prévia. |
| API | `backend/app/__init__.py`, `extensions.py`, `models.py`, `security.py`, `serializers.py` | Python 3.12, Flask, Flask-SQLAlchemy, psycopg, PostgreSQL 16. Importar rotas no inicializador. `core.py` é compatibilidade legada, preferir imports explícitos. |
| HTTP | `backend/app/routes/` | auth, catalog, students, attendance, attendance_export, operations, dashboards, reports, imports, contacts, audit, academic_monitoring, notifications e directory. |
| Regras | `backend/app/services/` | frequency, attendance_validation, attendance_export, academic_monitoring, imports, reports, email_preview. `commands.py` define init-db e seed. |
| Persistência e qualidade | `backend/alembic.ini`, `backend/migrations/`, `backend/tests/`, `frontend/drafts.test.mjs`, `scripts/`, `.github/workflows/ci.yml` | Alembic, pytest, testes Node, scripts PowerShell e validação em CI. |
| Documentação | `V1.1-ETAPA*-LOCAL.md`, `PLANO-ETAPA11.md`, `ETAPA*.md`, `examples/` | Notas de evolução e modelo CSV. Planos antigos não comprovam entrega. Não seguir comandos históricos que removam volumes. |

## 3. O que existe de fato

**Implementado** significa localizado no código. A cobertura automatizada é parcial.
**Parcial** identifica o que já pode ser usado e o que falta. **Planejado** não
tem implementação operacional. **Não verificado** exige confirmação independente.

| Módulo | Estado e evidência |
|---|---|
| Autenticação e administração | Implementado. Login, sessão, logout, usuários, ativação e auditoria em auth, security e audit. Não presumir auditoria de toda leitura. |
| Cursos, turmas, alunos | Implementado. Listas, edição, ficha, fotos, carômetro, resumo da turma. API de matrícula em `POST /api/enrollments` valida duplicidade ativa. Não foi localizado POST individual no React. O atalho “Nova matrícula” leva a Alunos. Validar fluxo manual. |
| Importação e saída | Implementado. CSV/XLSX com mapeamento, prévia e confirmação. Relatório de frequência e exportação de chamadas com prévia e download. Sem integração externa comprovada. |
| Chamadas e histórico | Implementado. Criar/reabrir aula, buscar, marcar P/F/J em lote, salvar, descartar, consultar ficha, registrar ocorrência. Histórico de transferências e de contatos separado de ocorrências. |
| 6 e 6.1 | Implementado. Acompanhamento por matrícula ativa, filtros, paginação de 20, atalhos, indicadores, retornos e visão geral. Consultas de frequência agrupadas. |
| 7 | Parcial. Sinais de faltas recentes e filtro para revisão. Não há gestão persistente de casos, Kanban, atribuição, motivos de evasão ou baixa automática. |
| 8 | Parcial. Comparação por curso e turma ao final do dashboard de Administração/Coordenação. Sem série histórica de evasão, recuperação ou conclusão. |
| 11.1–11.3 | Implementado. Sino, retornos e frequência, filtros, dez avisos por página, leitura individual ou em lote. Atualiza com foco, abertura, eventos e a cada minuto com aba visível. Navegação de retorno e proteção de rascunhos nos principais editores. |
| 11.4–11.5 | Implementado. Prévia manual do WhatsApp, diretório de um responsável por aluno, preferência e autorizações por pessoa/canal. Simulação CLI de e-mail. Não há envio automático, confirmação de entrega ou criação automática do histórico pela prévia. |
| 9, 10 e 12 | Suspensas por decisão do usuário. Avaliações, calendário e certificados dependem de contexto institucional. Não iniciar sem nova solicitação. |
| 11.6 | Planejada. Sem Mailpit, SMTP, fila, worker, agendador ou envio real no Compose atual. Portal do aluno também não implementado. |

## 4. Acesso e invariantes

Valide o menu em `shared.tsx` e cada operação no Flask. O menu não concede
acesso. Sessão por cookie, proteção CSRF nas escritas exceto login, validação
de JSON com exceções para uploads. Não ampliar perfis sem autorização.

| Perfil | Operações principais |
|---|---|
| admin | Administração completa, usuários e auditoria exclusivos. Pode fazer chamadas, registrar ocorrências, ver comparativo e manter contatos. |
| secretaria | Cadastros, matrículas, importação, transferências, fotos, acompanhamento, alertas, relatórios, notificações e edição de contatos/diretório. Sem tela de chamada, carômetro ou ocorrências pedagógicas. |
| coordenador | Consulta, comparação, transferências, edição de aluno e fotos. Consulta ocorrências e contatos, marca os próprios avisos. Sem criação de contatos, edição de diretório ou gravação de chamada. |
| professor | Turmas vinculadas, chamadas e ocorrências, carômetro e ficha restrita. Sem contatos administrativos, transferências, sino, comparativo ou relatórios gerais. |

- A API tem consultas com `@require()` compartilhadas e checagens de turma.
  Não inferir bloqueio HTTP só porque uma tela está oculta. Verificar
  `accessible_class`, `student_visible` e os decoradores nas rotas afetadas.
- Frequência por matrícula, em horas. P soma presença. F e J somam ausência.
  Limite = carga do curso × (100 − percentual mínimo) / 100. Excedido apenas
  acima do limite, crítico com saldo até 4h e atenção até 8h. Saldo zero
  ainda pode ser crítico. Sem registros, o serviço base retorna 100 por
  convenção, mas acompanhamento separa “Sem chamadas” e média e alertas
  gerais excluem essas matrículas. Não uniformizar sem revisar consumidores.
- Ao criar uma aula, a API inicializa P para cada matrícula ativa da turma.
  O lote de chamada exige IDs válidos da aula, sem repetição. Transferência
  entre turmas distintas do mesmo curso encerra a matrícula antiga e cria
  outra. Preservar histórico e não somar horas de matrículas distintas.
- Revisão considera as duas últimas chamadas F ou pelo menos três F em
  cinco registros até hoje, por data e ID da aula. J interrompe a sequência.
  Cartões contam alunos distintos por categoria. Listagem e comparativo
  contam matrículas. Um sinal pede revisão humana.
- Retorno vigente por aluno é o contato mais recente por data e ID.
  Novo contato mais recente sem prazo encerra a pendência. Alterar apenas
  o resultado não a encerra. Datas de retorno usam America/Sao_Paulo.
- Um aviso de retorno por aluno e um de frequência por matrícula. A chave
  do evento e o usuário identificam a leitura. Ler não resolve pendências.
  Ao passar de hoje a atrasado, o aviso ganha uma nova chave.
- Diretório administrativo separado de `student_json`. PUT com versão
  desatualizada retorna 409. E-mail do aluno vem do cadastro e sua edição
  revoga autorização anterior. Não usar outro destinatário por falta de
  autorização. WhatsApp usa celular brasileiro, prévia editável e confirmação
  manual. Abrir o link compartilha número e texto com o serviço externo.
  Não testar com contatos reais.
- Descartar só cobre alterações não salvas. Fotos enviadas diretamente,
  exclusões e demais operações já confirmadas não são desfeitas. Voltar
  usa o contexto de atalhos dentro do app, sem integração com o botão nativo.

## 5. Banco e migrações

| Ordem no diretório backend/migrations/versions | Efeito confirmado |
|---|---|
| 0001_baseline | Cria tabelas ausentes via metadata atual e complementa campos de aluno. |
| 0002_contacts_audit | Histórico de contatos, campos e índices de auditoria. Encontrada pendente na escola durante a Etapa 6 e aplicada. |
| 0003_notification_read | Leituras por usuário e evento. Aplicada na Etapa 11. |
| 0004_contact_directory | Diretório, preferência, versão e autorizações. Aplicada na 11.5. |

Na escola, `alembic current` e `alembic heads` coincidiram em
`0004_contact_directory`. Nenhuma pendência local detectada. Em casa o
banco será independente. Aplicar toda a cadeia se estiver vazio. O baseline
usa os modelos atuais, por isso as migrações seguintes verificam existência
dos objetos. Não substituir Alembic por init-db ou stamp. Downgrades têm
bloqueios para preservar dados.

## 6. Inicialização em casa com Docker Compose

Pré-requisitos: Git, Docker Desktop com contêineres Linux e Compose v2,
PowerShell e acesso aos registros de pacotes no primeiro build. Trabalhe em
uma pasta nova, sem volumes escolares. Um nome de projeto Compose diferente
isola os volumes de um projeto anterior. Confira portas 5000 e 5173 e outros
projetos antes de iniciar. Os comandos pressupõem a raiz do repositório.

```powershell
docker compose version
docker compose ls
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Configure localmente `SECRET_KEY` e `DEMO_PASSWORD` com valores novos e
privados antes de iniciar. Não cole o conteúdo no chat. O Compose traz
configuração de desenvolvimento para PostgreSQL e valores de contingência.
Não usar os padrões em produção. A API e o Vite publicam portas no host.
Use rede de desenvolvimento isolada, sem expor o serviço à internet.

```powershell
docker compose config --quiet
docker compose build backend frontend
docker compose up -d --wait db
docker compose run --rm --no-deps backend alembic current
docker compose run --rm --no-deps backend alembic heads
```

Em banco novo, current pode não mostrar revisão. Se encontrar base
desconhecida ou divergência, identifique volumes e origem antes de continuar.
Em base já utilizada, confirme cópia de segurança autorizada antes de migrar.

```powershell
docker compose run --rm --no-deps backend alembic upgrade head
docker compose up -d
docker compose exec backend alembic current
docker compose ps
```

**Somente para base nova de demonstração**, após as migrações:

```powershell
docker compose exec backend flask --app app seed
```

O seed de `backend/app/commands.py` cria usuários de demonstração e dados
fictícios, e é ignorado se já existe usuário. Consulte o arquivo para localizar
as contas de teste. Mudar o ambiente não redefine contas existentes.
Abra [EduControl local](http://localhost:5173). Sem sessão, uma chamada
protegida pode responder 401. Se houver falha, examine localmente
`docker compose logs --tail 80 backend frontend` e remova informações
privadas antes de compartilhar qualquer trecho.

O Compose copia o código na imagem, sem bind mount dos fontes. Depois de
editar, reconstrua com `docker compose up -d --build`. Se houver migrações
novas, faça build, migre com o serviço temporário e só então suba a API.
Para pausar, `docker compose stop`. Nunca remova os volumes. Não exclua
o ambiente da escola antes de verificar a continuidade em casa.

## 7. Testes e evidências

Na preparação deste guia, os três serviços estavam ativos e o PostgreSQL
saudável. A configuração Compose foi validada. Nas imagens locais, repetimos
o build de produção e testes em contêineres descartáveis. O SQLite vazio
percorreu 0001 a 0004 e a simulação foi exercitada. Na entrega 11.5 também
foram verificados o HTTP 200 da interface, o 401 da rota de diretório sem
sessão e o comando de simulação com PostgreSQL.

| Verificação | Resultado e escopo |
|---|---|
| pytest | 40 passaram. 55 avisos de descontinuação de datetime.utcnow(). SQLite temporário. |
| Node | 5 passaram. Rascunhos, restauração, bloqueio durante gravação, geração do link e seleção de celular autorizado. |
| npm run build | TypeScript e Vite passaram. Não equivale a teste de navegador. |
| Não verificado | Clone completo em casa, instalação limpa PostgreSQL do zero na outra máquina, CI remota, todos os fluxos visuais, entrega externa e restauração de backup. |

```powershell
.\scripts\test-backend-local.ps1
docker compose exec frontend npm run build
docker compose exec frontend node --experimental-strip-types --test drafts.test.mjs
docker compose exec backend flask --app app simulate-emails
```

O script PowerShell cria uma imagem de testes e executa pytest sem volumes
contra SQLite descartável. Não rodar pytest contra o PostgreSQL da aplicação.
Os testes em `backend/tests/test_*.py` cobrem estrutura, importações,
relatórios, validações, contatos/auditoria, acompanhamento, notificações e
diretório. `scripts/check-frontend-structure.cjs` é um auxiliar opcional
que precisa resolver o pacote TypeScript. O workflow em `.github/workflows/ci.yml`
define pytest e build em push/PR, sem executar a suíte Node. Não foi publicado
neste trabalho. O frontend não tem script npm test nem lockfile versionado.
Dependências Python usam intervalos. A reprodução funcional não implica
versões de pacotes idênticas.

**Roteiro visual com registros fictícios**

1. Professor abre turma e chamada, alterna P/F/J, cancela saída e descarta.
   Abra a ficha e volte à mesma aula. Confirme ausência do sino e contatos.
2. Secretaria filtra alunos, abre contatos, edita diretório e agenda retorno.
   Verifique conflito entre abas, permissão e confirmação de descarte.
3. Coordenação consulta sem editar o diretório. Compare turmas no fim do
   dashboard. Confira leitura independente de notificações em duas contas.
4. Administração valida auditoria, usuários, prévia de importação e relatório.
   Revise responsividade e retorno à página filtrada. Não dispare mensagens.

## 8. Git e transferência

No levantamento inicial havia 81 arquivos rastreados, 43 modificados e
54 novos não rastreados. Nenhum arquivo preparado no índice. Branch `main`,
HEAD `af75e8710470e8ded8eedee6a98b234b2048d29c`, igual à referência
**local** `origin/main`. Nenhum fetch ou verificação remota foi feito.
Histórico anterior: `0856633` importação, `b60d9b3` separação do core e
relatórios, `d89be98` README, `91be7b4` reorganização. O HEAD trata de
ajustes visuais. Não deduzir versão v1.1 pelo nome do commit.

O diretório já tinha alterações anteriores à Etapa 6. O Git não atribui
autoria ou sessão a mudanças sem commit. As entregas recentes acrescentaram
acompanhamento, indicadores, descarte, navegação, avisos, diretório e
simulação. Esta passagem só alterou os guias e a proteção do Git.
O inventário abaixo inclui este documento. Depois de uma sincronização
autorizada, as marcações naturalmente deixarão de aparecer.

**Antes de sair da escola**

1. Revise `git status -sb -uall`, `git diff --stat`, `git diff --ignore-cr-at-eol --stat`
   e `git diff --cached --stat`. Abra os novos arquivos separadamente. Diff
   comum, patch de HEAD, bundle de commits e clone não levam arquivos novos
   sem rastreamento. Não limpar, resetar ou normalizar o diretório em massa.
2. Após autorização, preserve no mesmo conjunto a lógica, reexportações,
   novos fontes, estilos, migrações 0003/0004, testes, scripts e documentação.
   Revise também o workflow e as notas anteriores. Não adicionar tudo às
   cegas. Conferir o índice, registrar a revisão e só publicar com autorização
   em repositório institucional apropriado. Anotar branch e SHA final.
3. Em casa, após publicação autorizada, clone a branch correspondente em
   uma pasta vazia e compare `git rev-parse HEAD`. Se publicação não for
   autorizada, use apenas um canal institucional aprovado para uma cópia
   revisada da árvore, incluindo arquivos novos e ocultos necessários.
   Não leve o diretório .git bruto nem configurações pessoais. Sem acesso
   à árvore atual, não tente reconstituir o código a partir do guia.
4. Verifique em especial `backend/app/__init__.py` e seus imports, as quatro
   migrações, `frontend/src/features/`, `components/`, `styles/` e os
   testes. Só considere a transição validada após build e testes em casa.

**Fora do Git** ficam o .env local, contas e sessões reais, volumes
`pgdata` e `student_photos`, fotos de alunos, contatos, consentimentos,
leituras, histórico de chamadas e auditoria, imagens Docker e dependências
instaladas. Não levar dados escolares para casa. Use dados fictícios.
As imagens institucionais em public, o modelo CSV em examples e
`.env.example` são rastreados. Revise os exemplos antes de distribuir.

A proteção original ignorava .env, alguns caches e arquivos .db, mas deixava
passar variantes de ambiente, SQLite, chaves e exportações. O .gitignore
foi ampliado. Conferimos caminhos de teste com `git check-ignore -v` e
`git ls-files -ci --exclude-standard`. Não há garantia contra nomes
arbitrários, dados embutidos em código ou arquivos já rastreados. O Compose
contém parâmetros locais de conexão explícitos. Avaliar sua externalização
antes de distribuir fora da equipe. Não guardar segredos nem exportações
nos contextos de build backend/ e frontend/. Os .dockerignore são mais
restritos que o .gitignore. Não houve auditoria de segredos em todo o histórico.

## 9. Próximo trabalho e limites

**Primeiro** confirme a integridade da transferência e faça o roteiro visual.
Investigue o fluxo de matrícula individual, os avisos de data, o travamento
de dependências e a cobertura de testes no navegador. Preserve o comportamento
da API e os volumes. Para cada mudança, explique o plano, os perfis afetados,
o impacto nos dados e os testes. Aguarde autorização conforme AGENTS.md.

**Proposta 11.6.1**: caixa de captura local para testar e-mails fictícios,
isolada de destinatários externos. Hoje `services/email_preview.py` fornece
somente `simulate-emails`. Conta alunos ativos distintos com último retorno
vencido, preferência, endereço e autorização vigentes. Mostra totais e um
texto genérico. Não cria fila, não grava contato e não envia mensagens.
A simulação local anterior encontrou zero elegíveis, e os testes usam casos
positivos artificiais. Atraso administrativo não significa permissão para
enviar um lembrete. Definir com o usuário o primeiro fluxo, destinatários,
provedor, remetente e aprovação. Depois avaliar modelos, fila idempotente,
agendamento, revalidação e integração institucional. Ver
`V1.1-ETAPA11.5-LOCAL.md`. Não conectar serviço real por iniciativa própria.

## 10. Inventário exato antes do próximo commit

Gerado do status e do diff local. Caminhos relativos à raiz, agrupados por
tipo. O segundo grupo não mostrou diferença ao ignorar CR no fim das linhas.
Conferir no computador de origem antes de decidir se esses arquivos entram
no commit. O inventário não é uma ordem de publicação.

### Rastreados com alteração de conteúdo (23)

```text
.gitignore
README.md
backend/app/__init__.py
backend/app/models.py
backend/app/routes/attendance.py
backend/app/routes/auth.py
backend/app/routes/catalog.py
backend/app/routes/dashboards.py
backend/app/routes/students.py
backend/app/security.py
backend/app/services/frequency.py
frontend/src/App.tsx
frontend/src/HistoryModule.tsx
frontend/src/RecordModule.tsx
frontend/src/Reports.tsx
frontend/src/StudentAcademicProfile.tsx
frontend/src/StudentContacts.tsx
frontend/src/StudentImport.tsx
frontend/src/Table.tsx
frontend/src/TeacherDashboard.tsx
frontend/src/UserModule.tsx
frontend/src/main.tsx
frontend/src/shared.tsx
```

### Rastreados com diferença apenas de fim de linha (21)

```text
ETAPA4.md
ETAPA5.2-VISUAL.md
ETAPA5.3-MENU-FIXO.md
ETAPA5.4-FOOTER-AJUSTADO.md
ETAPA5.5-AJUSTES-VISUAIS.md
ETAPA5.md
VISUAL-TESTE-ETAPA5.1.md
backend/app/routes/attendance_export.py
backend/app/routes/audit.py
backend/app/routes/contacts.py
backend/app/services/attendance_export.py
backend/migrations/versions/0002_contacts_audit.py
backend/tests/test_contacts_audit.py
backend/tests/test_reports.py
frontend/public/institutions/README.md
frontend/src/AttendanceExport.tsx
frontend/src/AuditPage.tsx
frontend/src/InstitutionalFooter.tsx
frontend/src/Login.tsx
frontend/src/SecretaryDashboard.tsx
frontend/src/style.css
```

### Novos ainda não rastreados (55)

```text
.github/workflows/ci.yml
AGENTS.md
PLANO-ETAPA11.md
V1.1-ETAPA1-LOCAL.md
V1.1-ETAPA11-LOCAL.md
V1.1-ETAPA11.5-LOCAL.md
V1.1-ETAPA2-LOCAL.md
V1.1-ETAPA3-LOCAL.md
V1.1-ETAPA4-LOCAL.md
V1.1-ETAPA5-LOCAL.md
V1.1-ETAPA6-LOCAL.md
V1.1-ETAPA6.1-LOCAL.md
backend/app/routes/academic_monitoring.py
backend/app/routes/directory.py
backend/app/routes/notifications.py
backend/app/services/academic_monitoring.py
backend/app/services/attendance_validation.py
backend/app/services/email_preview.py
backend/migrations/versions/0003_notification_read.py
backend/migrations/versions/0004_contact_directory.py
backend/tests/test_academic_monitoring.py
backend/tests/test_directory.py
backend/tests/test_security_stage3.py
docs/CODEX_HANDOFF.md
frontend/drafts.test.mjs
frontend/src/components/ContactDirectory.tsx
frontend/src/components/DataTable.tsx
frontend/src/components/ErrorBoundary.tsx
frontend/src/components/FeedbackNotice.tsx
frontend/src/components/FormField.tsx
frontend/src/components/Notifications.tsx
frontend/src/components/PageHeading.tsx
frontend/src/components/Pagination.tsx
frontend/src/components/WhatsAppPreview.tsx
frontend/src/drafts.ts
frontend/src/features/academic-monitoring/AcademicMonitoringPage.tsx
frontend/src/features/academic-monitoring/AcademicOverview.tsx
frontend/src/features/academic-monitoring/GroupIndicators.tsx
frontend/src/features/attendance/AttendanceClassPanel.tsx
frontend/src/features/attendance/AttendanceToggle.tsx
frontend/src/features/history/HistoryModule.tsx
frontend/src/features/imports/StudentImport.tsx
frontend/src/features/records/RecordModule.tsx
frontend/src/features/reports/Reports.tsx
frontend/src/features/users/UserModule.tsx
frontend/src/styles/academic-monitoring.css
frontend/src/styles/directory.css
frontend/src/styles/notifications.css
frontend/src/styles/v1_1.css
frontend/src/styles/v1_1_stage2.css
frontend/src/styles/v1_1_stage4.css
frontend/src/styles/v1_1_stage5.css
frontend/src/whatsapp.ts
scripts/check-frontend-structure.cjs
scripts/test-backend-local.ps1
```
