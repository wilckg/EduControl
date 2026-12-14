"""Aplicação Flask modular do EduControl."""
from .core import app, db
from .routes import auth, catalog, students, attendance, operations, dashboards, reports, imports, contacts, audit, attendance_export, academic_monitoring, notifications, directory
from . import commands
from .services import email_preview
