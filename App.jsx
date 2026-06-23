import { useState, useEffect, useRef } from "react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const TIME_SLOTS = [
  "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM",
  "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM",
];

const COLORS = [
  { bg: "#e0f2fe", text: "#0369a1", border: "#38bdf8" },
  { bg: "#f0fdf4", text: "#15803d", border: "#4ade80" },
  { bg: "#fdf4ff", text: "#7e22ce", border: "#c084fc" },
  { bg: "#fff7ed", text: "#c2410c", border: "#fb923c" },
  { bg: "#fef9c3", text: "#854d0e", border: "#facc15" },
  { bg: "#f0f9ff", text: "#075985", border: "#7dd3fc" },
  { bg: "#fce7f3", text: "#9d174d", border: "#f472b6" },
  { bg: "#ecfdf5", text: "#065f46", border: "#34d399" },
];

const INITIAL_TEACHERS = [
  { id: 1, name: "Dr. Sarah Mitchell", dept: "Computer Science", avatar: "SM" },
  { id: 2, name: "Dr. John Ramirez", dept: "Mathematics", avatar: "JR" },
  { id: 3, name: "Prof. David Chen", dept: "Physics", avatar: "DC" },
  { id: 4, name: "Prof. Ananya Kumar", dept: "Electronics", avatar: "AK" },
];

const INITIAL_ROOMS = [
  { id: 1, name: "Room 101", capacity: 60, type: "Lecture" },
  { id: 2, name: "Room 102", capacity: 40, type: "Seminar" },
  { id: 3, name: "Lab A", capacity: 30, type: "Lab" },
  { id: 4, name: "Lab B", capacity: 30, type: "Lab" },
];

const INITIAL_SCHEDULES = [
  { id: 1, subject: "Data Structures & Algorithms", teacher: "Dr. Sarah Mitchell", room: "Room 101", day: "Monday", time: "9:00 AM", colorIdx: 0 },
  { id: 2, subject: "Linear Algebra", teacher: "Dr. John Ramirez", room: "Room 102", day: "Tuesday", time: "10:00 AM", colorIdx: 1 },
  { id: 3, subject: "Digital Electronics", teacher: "Prof. Ananya Kumar", room: "Lab B", day: "Wednesday", time: "2:00 PM", colorIdx: 3 },
];

function getConflicts(schedules) {
  const conflicts = [];
  for (let i = 0; i < schedules.length; i++) {
    for (let j = i + 1; j < schedules.length; j++) {
      const a = schedules[i], b = schedules[j];
      if (a.day === b.day && a.time === b.time) {
        if (a.teacher === b.teacher) conflicts.push({ type: "teacher", msg: `${a.teacher} has two classes on ${a.day} at ${a.time}` });
        if (a.room === b.room) conflicts.push({ type: "room", msg: `${a.room} is double-booked on ${a.day} at ${a.time}` });
      }
    }
  }
  return conflicts;
}

// ─── Toast ───────────────────────────────────────────
function Toast({ toasts, remove }) {
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} onClick={() => remove(t.id)}
          style={{
            background: t.type === "error" ? "#fef2f2" : t.type === "warn" ? "#fffbeb" : "#f0fdf4",
            border: `1px solid ${t.type === "error" ? "#fca5a5" : t.type === "warn" ? "#fde68a" : "#86efac"}`,
            color: t.type === "error" ? "#b91c1c" : t.type === "warn" ? "#92400e" : "#166534",
            padding: "10px 16px", borderRadius: 10, fontSize: 14, fontWeight: 500,
            cursor: "pointer", maxWidth: 320, boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
            animation: "slideIn 0.25s ease",
          }}>
          {t.type === "error" ? "⛔ " : t.type === "warn" ? "⚠️ " : "✅ "}{t.msg}
        </div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const add = (msg, type = "success") => {
    const id = Date.now();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3500);
  };
  const remove = (id) => setToasts(p => p.filter(t => t.id !== id));
  return { toasts, add, remove };
}

// ─── Badge ────────────────────────────────────────────
function Badge({ label, color }) {
  return (
    <span style={{
      background: color?.bg || "#f1f5f9", color: color?.text || "#475569",
      border: `1px solid ${color?.border || "#cbd5e1"}`,
      padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, letterSpacing: "0.03em",
    }}>{label}</span>
  );
}

// ─── Avatar ───────────────────────────────────────────
function Avatar({ initials, size = 36 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
      color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
      fontWeight: 700, fontSize: size * 0.36, flexShrink: 0, letterSpacing: "0.05em",
    }}>{initials}</div>
  );
}

// ─── Sidebar ──────────────────────────────────────────
const NAV = [
  { id: "dashboard", icon: "⊞", label: "Dashboard" },
  { id: "calendar", icon: "📅", label: "Timetable" },
  { id: "schedule", icon: "＋", label: "Add Class" },
  { id: "teachers", icon: "👩‍🏫", label: "Teachers" },
  { id: "rooms", icon: "🏫", label: "Rooms" },
  { id: "conflicts", icon: "⚠️", label: "Conflicts" },
  { id: "students", icon: "🎓", label: "Student View" },
];

function Sidebar({ active, setActive, conflictCount }) {
  return (
    <div style={{
      width: 220, background: "#0f172a", display: "flex", flexDirection: "column",
      padding: "0 0 16px", flexShrink: 0, position: "sticky", top: 0, height: "100vh",
    }}>
      <div style={{ padding: "24px 20px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
          }}>📚</div>
          <div>
            <div style={{ color: "#f8fafc", fontWeight: 700, fontSize: 14 }}>ScholarSync</div>
            <div style={{ color: "#64748b", fontSize: 11 }}>Smart Scheduler</div>
          </div>
        </div>
      </div>

      <div style={{ flex: 1, padding: "0 10px" }}>
        {NAV.map(n => (
          <button key={n.id} onClick={() => setActive(n.id)}
            style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 8, border: "none", cursor: "pointer",
              marginBottom: 2, position: "relative", textAlign: "left",
              background: active === n.id ? "#1e293b" : "transparent",
              color: active === n.id ? "#f8fafc" : "#94a3b8",
              fontSize: 13, fontWeight: active === n.id ? 600 : 400,
              transition: "all 0.15s",
            }}>
            <span style={{ fontSize: 16 }}>{n.icon}</span>
            {n.label}
            {n.id === "conflicts" && conflictCount > 0 && (
              <span style={{
                marginLeft: "auto", background: "#ef4444", color: "#fff",
                borderRadius: 999, fontSize: 10, fontWeight: 700,
                padding: "1px 6px", minWidth: 18, textAlign: "center",
              }}>{conflictCount}</span>
            )}
          </button>
        ))}
      </div>

      <div style={{ padding: "0 20px", marginTop: 8 }}>
        <div style={{
          background: "#1e293b", borderRadius: 10, padding: "12px",
          border: "1px solid #334155",
        }}>
          <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Academic Year</div>
          <div style={{ color: "#f8fafc", fontWeight: 600, fontSize: 13 }}>2025 – 2026</div>
          <div style={{ color: "#6366f1", fontSize: 11, marginTop: 2 }}>Semester II</div>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────
function Dashboard({ schedules, teachers, rooms, conflicts, setActive }) {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const todayDay = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayClasses = schedules.filter(s => s.day === todayDay);

  const stats = [
    { label: "Total Classes", value: schedules.length, icon: "📖", color: "#6366f1", bg: "#eef2ff" },
    { label: "Teachers", value: teachers.length, icon: "👩‍🏫", color: "#0284c7", bg: "#e0f2fe" },
    { label: "Rooms", value: rooms.length, icon: "🏫", color: "#059669", bg: "#ecfdf5" },
    { label: "Conflicts", value: conflicts.length, icon: "⚠️", color: conflicts.length ? "#dc2626" : "#059669", bg: conflicts.length ? "#fef2f2" : "#ecfdf5" },
  ];

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: "#0f172a", margin: 0 }}>Good morning! 👋</h1>
        <p style={{ color: "#64748b", marginTop: 4, fontSize: 14 }}>{today}</p>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 28 }}>
        {stats.map(s => (
          <div key={s.label} style={{
            background: "#fff", borderRadius: 14, padding: "20px",
            border: "1px solid #e2e8f0", cursor: "pointer",
          }}>
            <div style={{
              width: 42, height: 42, borderRadius: 10, background: s.bg,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, marginBottom: 12,
            }}>{s.icon}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.value}</div>
            <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Today's Classes */}
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Today's Classes</h3>
            <Badge label={todayDay} color={{ bg: "#eef2ff", text: "#6366f1", border: "#c7d2fe" }} />
          </div>
          <div style={{ padding: "12px 20px" }}>
            {todayClasses.length === 0
              ? <p style={{ color: "#94a3b8", fontSize: 13, textAlign: "center", padding: "20px 0" }}>No classes scheduled today</p>
              : todayClasses.map((s, i) => {
                const c = COLORS[s.colorIdx % COLORS.length];
                return (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 12, padding: "10px 0",
                    borderBottom: i < todayClasses.length - 1 ? "1px solid #f8fafc" : "none",
                  }}>
                    <div style={{ width: 4, height: 40, borderRadius: 4, background: c.border, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, color: "#0f172a" }}>{s.subject}</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{s.time} · {s.room}</div>
                    </div>
                  </div>
                );
              })
            }
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9" }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Quick Actions</h3>
          </div>
          <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { label: "Add a new class", icon: "＋", page: "schedule", color: "#6366f1" },
              { label: "View full timetable", icon: "📅", page: "calendar", color: "#0284c7" },
              { label: "Check conflicts", icon: "⚠️", page: "conflicts", color: "#dc2626" },
              { label: "Student view", icon: "🎓", page: "students", color: "#059669" },
            ].map(a => (
              <button key={a.page} onClick={() => setActive(a.page)}
                style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                  borderRadius: 8, border: "1px solid #e2e8f0", background: "#f8fafc",
                  cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#0f172a",
                  transition: "all 0.15s",
                }}>
                <span style={{ fontSize: 16 }}>{a.icon}</span>
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Calendar Grid ────────────────────────────────────
function CalendarGrid({ schedules, onDelete }) {
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginBottom: 20 }}>Weekly Timetable</h1>
      <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
          <thead>
            <tr style={{ background: "#f8fafc" }}>
              <th style={{ padding: "14px 16px", textAlign: "left", fontSize: 12, color: "#64748b", fontWeight: 600, borderBottom: "1px solid #e2e8f0", width: 90 }}>TIME</th>
              {DAYS.map(d => (
                <th key={d} style={{ padding: "14px 16px", fontSize: 12, color: "#64748b", fontWeight: 600, borderBottom: "1px solid #e2e8f0", borderLeft: "1px solid #f1f5f9" }}>{d.toUpperCase()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TIME_SLOTS.map((slot, ti) => (
              <tr key={slot} style={{ borderBottom: ti < TIME_SLOTS.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                <td style={{ padding: "10px 16px", fontSize: 12, color: "#94a3b8", fontWeight: 500, whiteSpace: "nowrap", verticalAlign: "top" }}>{slot}</td>
                {DAYS.map(day => {
                  const entry = schedules.find(s => s.day === day && s.time === slot);
                  const c = entry ? COLORS[entry.colorIdx % COLORS.length] : null;
                  return (
                    <td key={day} style={{ padding: 6, verticalAlign: "top", borderLeft: "1px solid #f1f5f9" }}>
                      {entry && (
                        <div style={{
                          background: c.bg, border: `1px solid ${c.border}`,
                          borderRadius: 8, padding: "8px 10px", position: "relative",
                        }}>
                          <div style={{ fontWeight: 600, fontSize: 12, color: c.text, marginBottom: 3, lineHeight: 1.3 }}>{entry.subject}</div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>{entry.teacher.split(" ").slice(-1)[0]}</div>
                          <div style={{ fontSize: 11, color: "#94a3b8" }}>{entry.room}</div>
                          <button onClick={() => onDelete(entry.id)} style={{
                            position: "absolute", top: 4, right: 4,
                            background: "none", border: "none", cursor: "pointer",
                            color: "#cbd5e1", fontSize: 13, padding: 2, lineHeight: 1,
                          }}>✕</button>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Schedule Builder ─────────────────────────────────
function ScheduleBuilder({ schedules, setSchedules, teachers, rooms, toast }) {
  const [subject, setSubject] = useState("");
  const [teacher, setTeacher] = useState(teachers[0]?.name || "");
  const [room, setRoom] = useState(rooms[0]?.name || "");
  const [day, setDay] = useState("Monday");
  const [time, setTime] = useState("9:00 AM");
  const [colorIdx, setColorIdx] = useState(0);

  const add = () => {
    if (!subject.trim()) { toast("Enter a subject name", "warn"); return; }
    const teacherConflict = schedules.find(s => s.teacher === teacher && s.day === day && s.time === time);
    const roomConflict = schedules.find(s => s.room === room && s.day === day && s.time === time);
    if (teacherConflict) { toast(`${teacher} already has a class at this slot!`, "error"); return; }
    if (roomConflict) { toast(`${room} is already booked at this slot!`, "error"); return; }
    setSchedules(p => [...p, { id: Date.now(), subject: subject.trim(), teacher, room, day, time, colorIdx }]);
    toast(`"${subject}" added to ${day} at ${time}!`);
    setSubject("");
    setColorIdx(p => (p + 1) % COLORS.length);
  };

  const label = { fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6, display: "block" };
  const inp = {
    width: "100%", padding: "10px 14px", borderRadius: 8,
    border: "1px solid #d1d5db", fontSize: 14, outline: "none",
    background: "#fff", color: "#0f172a", boxSizing: "border-box",
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>Add New Class</h1>
      <p style={{ color: "#64748b", fontSize: 14, marginBottom: 24 }}>Fill in the details to schedule a class. Conflicts are detected automatically.</p>

      <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 28, maxWidth: 600 }}>
        <div style={{ marginBottom: 18 }}>
          <label style={label}>Subject Name</label>
          <input style={inp} placeholder="e.g. Algorithms & Complexity"
            value={subject} onChange={e => setSubject(e.target.value)}
            onKeyDown={e => e.key === "Enter" && add()} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 18 }}>
          <div>
            <label style={label}>Teacher</label>
            <select style={inp} value={teacher} onChange={e => setTeacher(e.target.value)}>
              {teachers.map(t => <option key={t.name}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label style={label}>Room</label>
            <select style={inp} value={room} onChange={e => setRoom(e.target.value)}>
              {rooms.map(r => <option key={r.name}>{r.name}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 18 }}>
          <div>
            <label style={label}>Day</label>
            <select style={inp} value={day} onChange={e => setDay(e.target.value)}>
              {DAYS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label style={label}>Time Slot</label>
            <select style={inp} value={time} onChange={e => setTime(e.target.value)}>
              {TIME_SLOTS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={label}>Class Color</label>
          <div style={{ display: "flex", gap: 8 }}>
            {COLORS.map((c, i) => (
              <button key={i} onClick={() => setColorIdx(i)}
                style={{
                  width: 28, height: 28, borderRadius: 6, border: `2px solid ${i === colorIdx ? c.border : "transparent"}`,
                  background: c.bg, cursor: "pointer", outline: i === colorIdx ? `3px solid ${c.border}` : "none",
                  outlineOffset: 1,
                }} />
            ))}
          </div>
        </div>

        {/* Preview */}
        {subject && (
          <div style={{
            background: COLORS[colorIdx].bg, border: `1px solid ${COLORS[colorIdx].border}`,
            borderRadius: 10, padding: "12px 16px", marginBottom: 20,
          }}>
            <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>Preview</div>
            <div style={{ fontWeight: 700, fontSize: 14, color: COLORS[colorIdx].text }}>{subject}</div>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}>{teacher} · {room} · {day} {time}</div>
          </div>
        )}

        <button onClick={add} style={{
          width: "100%", padding: "12px", borderRadius: 10,
          background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
          border: "none", color: "#fff", fontSize: 15, fontWeight: 700,
          cursor: "pointer", letterSpacing: "0.02em",
        }}>
          ＋ Schedule Class
        </button>
      </div>
    </div>
  );
}

// ─── Teachers ─────────────────────────────────────────
function TeacherRegistry({ teachers, schedules }) {
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginBottom: 20 }}>Teacher Registry</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 16 }}>
        {teachers.map(t => {
          const classes = schedules.filter(s => s.teacher === t.name);
          return (
            <div key={t.id} style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
                <Avatar initials={t.avatar} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: "#0f172a" }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: "#6366f1", fontWeight: 500, marginTop: 2 }}>{t.dept}</div>
                </div>
              </div>
              <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 14 }}>
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>{classes.length} class{classes.length !== 1 ? "es" : ""} scheduled</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {classes.map((c, i) => (
                    <Badge key={i} label={`${c.day.slice(0,3)} ${c.time}`} color={{ bg: "#f1f5f9", text: "#475569", border: "#e2e8f0" }} />
                  ))}
                  {classes.length === 0 && <span style={{ fontSize: 12, color: "#94a3b8" }}>No classes yet</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Rooms ────────────────────────────────────────────
function RoomRegistry({ rooms, schedules }) {
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginBottom: 20 }}>Room Registry</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 16 }}>
        {rooms.map(r => {
          const classes = schedules.filter(s => s.room === r.name);
          const util = Math.round((classes.length / (DAYS.length * TIME_SLOTS.length)) * 100);
          const typeColor = r.type === "Lab"
            ? { bg: "#f0fdf4", text: "#15803d", border: "#86efac" }
            : r.type === "Seminar"
            ? { bg: "#fdf4ff", text: "#7e22ce", border: "#c084fc" }
            : { bg: "#e0f2fe", text: "#0369a1", border: "#7dd3fc" };

          return (
            <div key={r.id} style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16, color: "#0f172a" }}>{r.name}</div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}>Capacity: {r.capacity} students</div>
                </div>
                <Badge label={r.type} color={typeColor} />
              </div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748b", marginBottom: 6 }}>
                  <span>Utilisation</span>
                  <span style={{ fontWeight: 600, color: "#0f172a" }}>{util}%</span>
                </div>
                <div style={{ background: "#f1f5f9", borderRadius: 999, height: 6, overflow: "hidden" }}>
                  <div style={{
                    width: `${util}%`, height: "100%", borderRadius: 999,
                    background: util > 70 ? "#ef4444" : util > 40 ? "#f59e0b" : "#6366f1",
                    transition: "width 0.6s ease",
                  }} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>{classes.length} class{classes.length !== 1 ? "es" : ""} booked</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Conflicts ────────────────────────────────────────
function ConflictsView({ conflicts }) {
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>Conflict Detector</h1>
      <p style={{ color: "#64748b", fontSize: 14, marginBottom: 24 }}>Automatically detected scheduling conflicts across all classes.</p>

      {conflicts.length === 0 ? (
        <div style={{
          background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 14,
          padding: 32, textAlign: "center",
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: "#166534" }}>No conflicts detected</div>
          <div style={{ fontSize: 13, color: "#4ade80", marginTop: 6 }}>All classes are perfectly scheduled</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {conflicts.map((c, i) => (
            <div key={i} style={{
              background: "#fef2f2", border: "1px solid #fca5a5",
              borderRadius: 12, padding: "16px 20px", display: "flex", gap: 14, alignItems: "flex-start",
            }}>
              <div style={{ fontSize: 22, flexShrink: 0 }}>⚠️</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#dc2626", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {c.type === "teacher" ? "Teacher Conflict" : "Room Conflict"}
                </div>
                <div style={{ fontSize: 14, color: "#7f1d1d" }}>{c.msg}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Student View ─────────────────────────────────────
function StudentView({ schedules }) {
  const [filterDay, setFilterDay] = useState("All");

  const filtered = filterDay === "All" ? schedules : schedules.filter(s => s.day === filterDay);

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>Student View</h1>
      <p style={{ color: "#64748b", fontSize: 14, marginBottom: 20 }}>Your weekly class schedule at a glance.</p>

      {/* Filter */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {["All", ...DAYS].map(d => (
          <button key={d} onClick={() => setFilterDay(d)}
            style={{
              padding: "6px 16px", borderRadius: 999, border: "1px solid",
              borderColor: filterDay === d ? "#6366f1" : "#e2e8f0",
              background: filterDay === d ? "#eef2ff" : "#fff",
              color: filterDay === d ? "#4f46e5" : "#64748b",
              fontWeight: filterDay === d ? 600 : 400,
              fontSize: 13, cursor: "pointer",
            }}>{d}</button>
        ))}
      </div>

      {filtered.length === 0
        ? <p style={{ color: "#94a3b8", textAlign: "center", padding: 40 }}>No classes for this selection</p>
        : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((s, i) => {
              const c = COLORS[s.colorIdx % COLORS.length];
              return (
                <div key={i} style={{
                  background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0",
                  padding: "14px 18px", display: "flex", alignItems: "center", gap: 16,
                }}>
                  <div style={{ width: 4, height: 48, borderRadius: 4, background: c.border, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>{s.subject}</div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}>
                      {s.teacher} · {s.room}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <Badge label={s.day} color={{ bg: "#f8fafc", text: "#475569", border: "#e2e8f0" }} />
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a", marginTop: 4 }}>{s.time}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      }
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────
export default function App() {
  const [active, setActive] = useState("dashboard");
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES);
  const [teachers] = useState(INITIAL_TEACHERS);
  const [rooms] = useState(INITIAL_ROOMS);
  const { toasts, add: toast, remove } = useToast();

  const conflicts = getConflicts(schedules);

  const deleteSchedule = (id) => {
    setSchedules(p => p.filter(s => s.id !== id));
    toast("Class removed", "warn");
  };

  const pages = {
    dashboard: <Dashboard schedules={schedules} teachers={teachers} rooms={rooms} conflicts={conflicts} setActive={setActive} />,
    calendar: <CalendarGrid schedules={schedules} onDelete={deleteSchedule} />,
    schedule: <ScheduleBuilder schedules={schedules} setSchedules={setSchedules} teachers={teachers} rooms={rooms} toast={toast} />,
    teachers: <TeacherRegistry teachers={teachers} schedules={schedules} />,
    rooms: <RoomRegistry rooms={rooms} schedules={schedules} />,
    conflicts: <ConflictsView conflicts={conflicts} />,
    students: <StudentView schedules={schedules} />,
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; background: #f8fafc; }
        @keyframes slideIn { from { transform: translateX(40px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        select, input { font-family: inherit; }
        button { font-family: inherit; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 999px; }
      `}</style>

      <div style={{ display: "flex", minHeight: "100vh", background: "#f8fafc" }}>
        <Sidebar active={active} setActive={setActive} conflictCount={conflicts.length} />

        <main style={{ flex: 1, padding: "32px 36px", overflowY: "auto", minWidth: 0 }}>
          {pages[active]}
        </main>
      </div>

      <Toast toasts={toasts} remove={remove} />
    </>
  );
}


