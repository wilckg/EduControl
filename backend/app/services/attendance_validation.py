"""Validação de lote de chamada antes da aplicação das alterações.

Regras funcionais isoladas da operação de banco: lista de registros,
identificadores inteiros positivos, status P/F/J, sem duplicatas e somente
IDs pertencentes à aula solicitada.
"""
from flask import abort
from ..security import parse_id

STATUSES = frozenset({'P', 'F', 'J'})


def validate_attendance_updates(items, allowed_ids):
    if not isinstance(items, list):
        abort(400, description='records deve ser lista')
    updates = {}
    for item in items:
        if not isinstance(item, dict):
            abort(400, description='Cada registro deve ser um objeto')
        enrollment_id = parse_id(item, 'enrollment_id')
        status = item.get('status')
        if enrollment_id not in allowed_ids or status not in STATUSES or enrollment_id in updates:
            abort(400, description='Registro duplicado ou status inválido')
        updates[enrollment_id] = status
    return updates
