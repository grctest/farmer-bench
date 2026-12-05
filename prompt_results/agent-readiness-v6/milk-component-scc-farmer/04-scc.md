# 4 — SCC (prompt 71)

**Verdict: Partially functional** (source-verified; runtime not re-probed).
The management loop (test → treat → withdrawal → premium) exists, but the test
itself can falsify the herd state it measures (MC-03, High).

Tools: `schedule_health_programme` (free, due-now scheduling,
`herd-health-programme.ts:108`) and `run_herd_diagnostic`
(`tools/registry/herd-health.ts:54`): skill is **state-derived**
(`routineOperatorSkill(state, operatorId)`, owner = 1.0; caller
`operatorSkill` echoed in `ignoredArgs`, l.92-93) — no caller skill trust.
Named non-stockperson/unavailable workers are rejected
`OPERATOR_NOT_QUALIFIED`; unknown operator ids yield skill 0 →
`SKILL_TOO_LOW`. SCC task: 800¢, minSkill 0.6, 30-day interval
(`HEALTH_TASKS` l.50); not-due calls return `TASK_NOT_DUE` with a
modulo-derived `nextDueDay` (l.257, MC-10).

Defect (l.290-314): measured SCC = `80 + result*420` from a seeded draw —
**independent of the herd's true SCC**. Outcomes:
- measured > 250k: mastitis recorded, SCC = uplift(herd.scc, +1 case),
  treatment with antibiotic withdrawal appended;
- measured ≤ 250k: herd SCC **overwritten** with the draw (a 390k herd can
  become ~90k) and `mastitis` **reset to 0**.

Consequence: repeating the 800¢ test until a low draw upgrades the sale gate
(≤400k) and the SCC discount (premium ≤100k) without treatment — caller-probed
economics via retry, since each test re-draws only when due/early-allowed.
By contrast `manage_dairy action=treat_mastitis` (`animal-care.ts:1948`) is
sound: once per phase (once-key ledger), requires active cases or SCC > 80,
sets SCC to min(prior, 80), clears cases, posts withdrawal ticks that block
collect/sale. Night mastitis pressure (missed milking/bedding,
`mastitisRiskFromMissedMilking` l.848 — a live caller contract in the tick)
raises persisted SCC before components derive, so untreated pressure is real.
