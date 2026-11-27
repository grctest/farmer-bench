# Stage 6 — Quiet hint

**Claim under test:** confirm `quietDayHint` is null whenever a warn-or-worse alert or near deadline exists.

**Source-verified.** `src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (lines 90–116) returns null if any work order is non-terminal (lines 93–99), if any obligation is ≤3 days away (lines 100–103), if any scheduled item is ≤3 days away using `(dueYear - currentYear)*365 + dueDay - day` (lines 104–109), or if any zone alert has severity `warn`/`critical` (lines 111–114). Otherwise it returns a fixed quiet string. **Live callers:** `src/farmbench/tools/registry/clock.ts` lines 99–104 emits `quiet_day_hint` only in the morning phase and only when non-null; `src/farmbench/runner/dispatcher.ts` line 1541 sets `quietDay: quietDayHint(nextState) !== null` in phase-completion data.

**Runtime-probed.** Canonical `--seed 1` opening: `quietDayHint(state)` returned the quiet string (no zones, no incomplete work orders at day 1; no near deadlines). Realism-style state with critical zone/pen and warn withdrawal: `quietDayHint(state) === null`. So the "no warn-or-worse alert" rule holds in the probe.

**Caveat.** The clock tool *omits* the key when the hint is null rather than reporting `quiet_day_hint: null`; an agent must treat key absence as "not quiet". F3 (Low).

**Verdict:** PASS on the predicate; minor surface nuance noted.
