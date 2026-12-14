"""Regressão das regras da etapa 3, com SQLite descartável de test_reports."""
import pytest
from werkzeug.exceptions import BadRequest
from test_reports import client, login
from app import app, db
from app.models import User, Course, Class, Lesson, Attendance
from app.security import parse_id, positive_hours, positive_number
from app.services.attendance_validation import validate_attendance_updates


def test_id_validation_rejects_bool_and_invalid_payload():
    with app.test_request_context('/'):
        for value in (True, False, 0, -1, 'x', '1.5', 1.5, None, []):
            with pytest.raises(BadRequest):
                parse_id({'id':value},'id')
        assert parse_id({'id':'12'},'id') == 12


def test_numeric_validation_rejects_non_finite():
    with app.test_request_context('/'):
        for value in ('NaN', 'Infinity', '-Infinity', True, False, 0, -3):
            with pytest.raises(BadRequest):
                positive_number(value)
        for value in ('NaN','Infinity',True,0,25):
            with pytest.raises(BadRequest):
                positive_hours(value)
        assert positive_hours(4) == 4
        assert positive_number(75, maximum=100) == 75


def test_attendance_validator_rejects_duplicate_and_unknown_ids():
    with app.test_request_context('/'):
        assert validate_attendance_updates([{'enrollment_id':1,'status':'F'}],{1,2}) == {1:'F'}
        for payload in (None, {}, [{'enrollment_id':1,'status':'F'},{'enrollment_id':1,'status':'P'}],
                        [{'enrollment_id':3,'status':'P'}], [{'enrollment_id':1,'status':'X'}],
                        [{'enrollment_id':True,'status':'F'}], ['bad']):
            with pytest.raises(BadRequest):
                validate_attendance_updates(payload,{1,2})


def test_non_finite_course_numbers_and_malformed_json(client):
    login(client,'admin@demo.test')
    csrf=client.get('/api/auth/me').json['csrf']
    headers={'X-CSRF-Token':csrf}
    for hours in ('NaN','Infinity',-1):
        response=client.post('/api/courses',json={'name':'Invalid','hours':hours,'min_attendance':75},headers=headers)
        assert response.status_code==400
    response=client.post('/api/courses',json=['array'],headers=headers)
    assert response.status_code==400
    response=client.post('/api/courses',json={'name':'New','hours':25,'min_attendance':101},headers=headers)
    assert response.status_code==400


def test_attendance_batch_invalid_does_not_change_rows(client):
    login(client,'admin@demo.test')
    csrf=client.get('/api/auth/me').json['csrf']
    headers={'X-CSRF-Token':csrf}
    before=client.get('/api/lessons/1/attendance').json['records']
    eid=before[0]['enrollment_id']
    response=client.put('/api/lessons/1/attendance',json={'records':[
        {'enrollment_id':eid,'status':'F'},
        {'enrollment_id':99999,'status':'P'},
    ]},headers=headers)
    assert response.status_code==400
    assert client.get('/api/lessons/1/attendance').json['records']==before
    dup=client.put('/api/lessons/1/attendance',json={'records':[
        {'enrollment_id':eid,'status':'F'}, {'enrollment_id':eid,'status':'P'},
    ]},headers=headers)
    assert dup.status_code==400
    assert client.get('/api/lessons/1/attendance').json['records']==before


def test_authorization_matrix(client):
    with app.app_context():
        from werkzeug.security import generate_password_hash
        db.session.add_all([
            User(name='Coord',email='coord@demo.test',role='coordenador',active=True,password_hash=generate_password_hash('123456789')),
            User(name='Secretaria',email='sec@demo.test',role='secretaria',active=True,password_hash=generate_password_hash('123456789')),
        ])
        db.session.commit()
    for email,write_students,read_alerts,read_users,write_attendance in [
        ('admin@demo.test',201,200,200,200),
        ('sec@demo.test',201,200,403,403),
        ('coord@demo.test',403,200,403,403),
        ('prof@demo.test',403,403,403,200),
    ]:
        login(client,email)
        headers={'X-CSRF-Token':client.get('/api/auth/me').json['csrf']}
        assert client.get('/api/alerts').status_code==read_alerts
        assert client.get('/api/users').status_code==read_users
        response=client.post('/api/students',json={'name':'Teste','registration':f'R{email[:3]}A'},headers=headers)
        assert response.status_code==write_students
        response=client.put('/api/lessons/1/attendance',json={'records':[]},headers=headers)
        assert response.status_code==write_attendance


def test_teacher_cannot_access_other_class(client):
    with app.app_context():
        course_id=Course.query.first().id
        db.session.add(Class(name='Outra turma',course_id=course_id))
        db.session.commit()
        other=Class.query.filter_by(name='Outra turma').one().id
    login(client,'prof@demo.test')
    assert client.get(f'/api/classes/{other}/lessons').status_code==403
    assert client.get(f'/api/classes/{other}/overview').status_code==403
