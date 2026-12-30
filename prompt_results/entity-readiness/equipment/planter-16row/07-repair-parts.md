# 07 — Repair and parts

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Quote | `src/farmbench/engine/machinery.ts#repairQuoteCents` (+ `dealerRepairQuoteCents`) | `max(1, round(resale × conditionGain / 100))`, express ×1.5 | source-verified |
| Downtime | `repairDowntimeDays` | base 2 (gain ≤20) or 4; + parts delay (0 in stock, 5 peak, 2 off-peak); −1 express, −1 yard; floored at 1 | source-verified |
| Parts delay | `repairPartsDelayDays` | 0 / 5 / 2; `isPeakRepairSeason` is days 110–150 and 270–310 | source-verified |
| Express | `REPAIR_EXPRESS_MULTIPLIER = 1.5` | applied in `repairQuoteCents` | source-verified |
| Yard | `repair_machine` (`vendor: yard`) | requires skill ≥ 0.5 (`INSUFFICIENT_SKILL`), 4 crew-hours, consumes spare parts, half cash | source-verified |
| Tool surface | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | exposes `repair_machine` with dealer/yard/express options | source-verified |
| Under-repair block | `outOfService` + `readyTick` | a planter under repair cannot activate/plant until the ready tick | source-verified |
| Rejected repair | `repair_machine` guards | returns a code and posts nothing (no ledger entry, no condition change) | source-verified |
| Single-post | `ALREADY_SETTLED` once-key | a replay cannot double-charge; quote and condition change post once | source-verified |

## Trace

`repair_machine` with a planter id and `conditionGain` → validates quote, vendor
skill, cash/parts → posts a single `repairs`/`cash` ledger line → calls
`repairMachine` / `withRecomputedResale` → stamps `outOfService` +
`readyTick` based on `repairDowntimeDays`. Rejected or underfunded requests
return a code and leave the state untouched.

## Finding

- **F-P16-07** (Low, shared) — the repair rejection codes are specific
  (`ALREADY_SETTLED`, `INSUFFICIENT_SKILL`, etc.), and nothing else was found
  broken on the repair path.

## Verdict rationale

All of the prompt's repair mechanics (2/4-day downtime, 0/5/2 parts delay,
1.5× express, skill-gated half-cash yard, once-only post, under-repair
blocking) are present and live.
