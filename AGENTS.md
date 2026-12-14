# EduControl — Instruções para o Codex

## Antes de implementar

Leia `docs/CODEX_HANDOFF.md` antes de iniciar qualquer implementação.
Confira a branch, o status do Git e as migrações locais. Se o guia estiver
ausente, verifique se recebeu a revisão completa antes de avançar.
As notas de etapa e os exemplos de publicação são históricos.
Nunca use dados escolares, fotos ou credenciais reais para reproduzir o ambiente em casa.

## Contexto
Sistema de gestão acadêmica da Fábrica de Programadores.
A Etapa 5 é a referência histórica. Consulte o guia de continuidade para o estado atual.

## Tecnologias
- React, TypeScript e Vite
- Python, Flask e SQLAlchemy
- PostgreSQL e Alembic
- Docker Compose

## Perfis
- Administrador: gestão completa.
- Secretaria: operações acadêmicas e acompanhamento.
- Coordenação: consultas, transferências e edição de alunos.
- Professor: chamadas e ocorrências das turmas autorizadas.

## Funcionalidades existentes
- Cursos, turmas, alunos e matrículas.
- Chamadas com toggle Presente/Falta e justificativa.
- Carômetro, ocorrências e transferências.
- Relatórios, importação e exportação.
- Histórico de contatos e auditoria.

## Regras de desenvolvimento
1. Trabalhar localmente.
2. Preservar o banco e fotografias existentes.
3. Nunca executar docker compose down -v.
4. Não alterar o Render sem solicitação.
5. Não mudar as permissões sem autorização.
6. Utilizar Alembic para mudanças de banco.
7. Criar testes para as novas funcionalidades.
8. Executar o build e os testes disponíveis.
9. Não enviar alterações ao GitHub automaticamente.
10. Não fazer commits sem autorização.
11. Explicar as alterações ao finalizar cada tarefa.
12. Antes de modificar o código, analise os módulos existentes, identifique
    o que pode ser reutilizado e proponha um plano incremental com impactos
    no banco e testes necessários. Aguarde a aprovação do plano antes de implementar.
13. Não realizar deploy, push ou commit automaticamente.
14. Atualizar o guia de continuidade ao concluir uma etapa, distinguindo
    código verificado, testes realizados e trabalho ainda planejado.
