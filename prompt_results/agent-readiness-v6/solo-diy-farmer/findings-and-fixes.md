# Findings and fixes — solo do-it-yourself farmer

Ranked by severity. Counts: **Critical 0 · High 0 · Medium 0 · Low 3.**

Owner-only capacity is correctly derived (crew = `1 + employed`), so no phantom crew slot was found. The items below are localized readout/constant inconsistencies.

---

## SOLO-A — `schedulableCrewSlots` can return a slot at zero productive hours

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (`:635-648`) versus `#crewSlotsAfterReserves` (`:620-628`).
- **Why:** With `reserveHoursPerDay > 0` the legacy helper returns `max(1, effectiveCrew - 1)`, so a solo owner (`effectiveCrew = 1`) always gets `1` slot even when the reserve has consumed all crew hours. The newer `crewSlotsAfterReserves` returns `slots = crewHours > 0 ? effectiveCrew : 0`, which can be `0`. The helper is exported on the public engine (`src/farmbench/public/engine.ts:797`) with no internal dispatch caller, so the two can silently disagree for external consumers.
- **Fix:** Deprecate `schedulableCrewSlots` (or make it delegate to `crewSlotsAfterReserves` semantics) so the zero-hours case returns `0`.
- **Positive regression:** Solo owner, reserve ≥ crew hours → both helpers return 0 slots.
- **Negative regression:** Solo owner, reserve < crew hours → both helpers return 1 slot.

---

## SOLO-B — A zero-machine farm still receives one machine slot

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:374-377`) with `#DEFAULT_CAPACITY_RESOURCES` (`:78-82`).
- **Why:** `machines: state.machinery.machines.length > 0 ? serviceable.length - grounded : base.machines` falls back to `base.machines = 1`. The surrounding comments state that crew and truck fallbacks are "never a phantom slot/floor", but a farm that owns no machine still gets one machine-hour of capacity. This may be an intended hand-tool baseline, but it is not stated as such and contradicts the stated fallback philosophy.
- **Fix:** Either return `0` when a state is supplied with no machines, or rename/document `base.machines` as an explicit hand-tool allowance (e.g. `HAND_TOOL_MACHINE_SLOTS = 1`) with a test pinning the intent.
- **Positive regression:** A state with zero machines reports `machines: 0` (if no hand-tool allowance is intended).
- **Negative regression:** A state with one serviceable machine still reports `1`, and a grounded machine reports `0`.

---

## SOLO-C — Design-doc references in the audit contract point at archived files

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` are absent; content lives in `latest_plans/archive/`.
- **Why:** Following the prompt literally yields missing reads and risks treating archived status as current truth.
- **Fix:** Restore current versions under `lat.md/` or update the prompt reference list and mark archive copies historical.
- **Positive regression:** Every prompt-named path resolves.
- **Negative regression:** A link checker flags the missing path.
