# Executa os testes em um container DESCARTÁVEL e SEM PostgreSQL da POC.
# A imagem backend já deve ter sido criada com `docker compose build backend`.
$ErrorActionPreference = 'Stop'
docker compose build backend
# Executa testes com SQLite isolado em container novo, sem volumes ou DATABASE_URL da POC.
docker build -t educontrol-backend-tests ./backend
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
docker run --rm -e DATABASE_URL=sqlite:////tmp/educontrol-tests-run.sqlite3 -e SECRET_KEY=local-tests-only educontrol-backend-tests python -m pytest -q
exit $LASTEXITCODE
