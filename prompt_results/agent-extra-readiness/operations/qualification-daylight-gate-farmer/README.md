# Qualification / daylight gate farmer - agentic readiness audit

Narrow lens: **only qualified, non-fatigued operators within daylight bind orders** across the public tool surface and the 365-day season.

- **Verdict:** the gates are live and enforced on both booking and dispatch. `operatorQualifiedForOperation` checks owner fatigue and hired-hand availability, shift caps, spray commitments, skill floor, specialty and certifications; activation independently refuses exhausted/injured/ill/unqualified operators; daylight is enforced at the phase level through `phaseCapacity.fieldHours`; and `selectNextQueuedOrder` advances without skipping eligible orders. Gaps are consistency and documentation issues, not advisory-only gates.
- **Severity counts:** Critical 0, High 0, Medium 0, Low 4. See [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence style:** source-only (symbol + live-caller chain). No dispatcher or `--seed 1` runtime probe was executed in this batch; runtime behaviour is **not re-probed** (see [verification.md](verification.md)).

## Stage documents

1. [Orientation](stage-1-orientation.md) - skill, authority, fatigue and daylight before binding.
2. [Qualification gate](stage-2-qualification-gate.md) - `operatorQualifiedForOperation`.
3. [Fatigue gate](stage-3-fatigue-gate.md) - over-fatigued operators fail binding.
4. [Daylight gate](stage-4-daylight-gate.md) - who is considered inside daylight.
5. [Queue selection](stage-5-queue-selection.md) - `selectNextQueuedOrder`.
6. [System wiring](stage-6-system-wiring.md) - `createSchedulerSystem`.
7. [Negative probe](stage-7-negative-probe.md) - unqualified/fatigued assignment stays queued.
8. [Evidence and settlement](stage-8-evidence-settlement.md) - legal bindings in settled work.

## Design sources

- `lat.md/scheduler.md#Scheduling loop`
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`
- `lat.md/environmental-systems.md#Worker safety`
- `README.md` (root)
