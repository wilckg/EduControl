from flask import jsonify, request

from ..extensions import app
from ..security import current_user, require
from ..services.academic_monitoring import active_frequencies, attendance_signals, monitoring


@app.get("/api/academic-monitoring")
@app.get("/api/academic-monitoring/summary")
@require("admin", "secretaria", "coordenador")
def academic_monitoring():
    summary = request.path.endswith("/summary")
    data = monitoring(request.args, not summary and current_user().role != "secretaria", summary)
    return jsonify(data["summary"] if summary else data)


@app.get("/api/academic-monitoring/groups")
@require("admin", "coordenador")
def group_indicators():
    signals = attendance_signals()
    groups = {}
    for e, stats in active_frequencies():
        g = groups.setdefault(e.class_id, dict(id=e.class_id, name=e.clazz.name,
            course=e.clazz.course.name, active=0, recorded=0, alerts=0, review=0))
        g["active"] += 1
        g["review"] += int(e.id in signals)
        if stats["recorded_hours"]:
            g["recorded"] += 1
            g["alerts"] += int(stats["severity"] != "ok")
    return jsonify(sorted(groups.values(), key=lambda g: (-g["review"], -g["alerts"], g["name"])))
