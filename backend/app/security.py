"""Autorização e utilitários compartilhados de API."""
from functools import wraps
from datetime import date
import math
from flask import session, abort
from .extensions import db
from .models import User, Class, Audit

ROLES = frozenset({'admin', 'secretaria', 'coordenador', 'professor'})

def audit(action, details='', *, entity_type=None, entity_id=None, before=None, after=None):
    """Registra evento no mesmo commit da ação. Não armazene segredos nem informações sensíveis."""
    db.session.add(Audit(user_id=session.get('uid'), action=action,
                         details=str(details)[:300], entity_type=entity_type,
                         entity_id=entity_id, before_data=before, after_data=after))

def current_user():
    return db.session.get(User, session.get('uid')) if session.get('uid') else None

def require(*roles):
    def decorator(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            user = current_user()
            if not user or not user.active: abort(401, description='Faça login')
            if roles and user.role not in roles: abort(403, description='Sem permissão')
            return fn(*args, **kwargs)
        return wrapped
    return decorator

def can_view_class(clazz):
    user = current_user()
    return bool(user and user.active and (user.role != 'professor' or clazz.teacher_id == user.id))

def accessible_class(class_id):
    clazz = db.session.get(Class, class_id)
    if not clazz: abort(404, description='Turma não encontrada')
    if not can_view_class(clazz): abort(403, description='Turma não atribuída a este professor')
    return clazz

def parse_id(obj, key):
    try:
        raw = obj[key]
        if isinstance(raw, bool) or raw is None or isinstance(raw, (dict, list)):
            raise ValueError()
        if isinstance(raw, str) and (not raw.strip().isdigit()):
            raise ValueError()
        value = int(raw)
        if value <= 0 or (isinstance(raw, float) and not raw.is_integer()):
            raise ValueError()
        return value
    except (KeyError, ValueError, TypeError, OverflowError):
        abort(400, description=f'{key} inválido')

def positive_hours(v):
    if isinstance(v, bool): abort(400, description='Horas inválidas')
    try: value = float(v)
    except (ValueError, TypeError): abort(400, description='Horas inválidas')
    if not math.isfinite(value) or not 0 < value <= 24: abort(400, description='Horas devem estar entre 0 e 24')
    return value

def as_date(v):
    try: return date.fromisoformat(v)
    except (ValueError, TypeError): abort(400, description='Data inválida (AAAA-MM-DD)')



def positive_number(value, *, label='Valor', maximum=None):
    """Converte um número finito e positivo, evitando NaN e Infinity no banco."""
    if isinstance(value, bool):
        abort(400, description=f'{label} inválido')
    try:
        result = float(value)
    except (ValueError, TypeError, OverflowError):
        abort(400, description=f'{label} inválido')
    if not math.isfinite(result) or result <= 0 or (maximum is not None and result > maximum):
        abort(400, description=f'{label} fora do intervalo permitido')
    return result


def optional_foreign_id(payload, key):
    """Interpreta campo de chave estrangeira opcional, com validação estrita."""
    value = payload.get(key)
    if value is None or value == '':
        return None
    return parse_id(payload, key)
