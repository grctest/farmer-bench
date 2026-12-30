# Gate 5 — Persistent

**Verdict: Pass (with H1 caveat; no silent reset at year rollover).**
Evidence class: `source-verified`. No runtime probe.

## Required proof

SCC, mastitis, withdrawal, hold, tank/dump stamps, lactation/dry-off and replacement records survive tick, phase and year boundaries.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | `manage_dairy action=get_dairy_status`; `get_herd_status`; `get_food_safety_status`; `manage_livestock action=standstill_status` | source-verified |
| Registration / availability predicate | reads phase-agnostic on observations; `get_dairy_status` phase `M/A/E` (`L2`) | source-verified |
| Handler | `buildObservation` → `herdDetailView`; `HerdObservation.milkHold`; `get_dairy_status`; `milkHoldStatus` | source-verified |
| Engine mutation | None on read — persistence is carried on `HerdState`: `scc`, `mastitis`, `lactationDay`, `treatments[]` (tick-based `startedTick`/`withdrawalTicks`), `milkHoldUntilTick` (absolute tick), `tankTempC`, `cooler`, `incident` (severity+history), `lastMilkYear`/`lastMilkDay`, `missedMilkings` | source-verified |
| Scheduler / Night caller | `advanceHerdForTick` increments `lactationDay` only; the turn loop advances `clock.yearIndex` without touching these fields; `resetColostrumForYear` only resets colostrum | source-verified |
| Persisted state | All dairy clocks are absolute day/tick or monotonic counters; no per-year `% 365` reset on `scc`/`mastitis`/`lactationDay`/`milkHoldUntilTick`/`treatments` | source-verified |
| Observation / alert | `HerdObservation.milkHold` published for every dairy herd (clear hold is `active:false`, not absent); `get_dairy_status.scc`, `.mastitis`, `.lactationDay`, `.withdrawalTicksRemaining` | source-verified |
| Recovery action | Treat to clear SCC/mastitis; let `milkHoldUntilTick` elapse; `dry_off`; replacement purchase | source-verified |
| Buyer / disposal gate | Withdrawal/hold gates read absolute ticks; a new lactation does **not** clear a persisted `treatments[]` or `milkHoldUntilTick`; only a sale of the last head removes the herd row (then H1) | source-verified |
| Ledger / NAV settlement | Herd-level value carries `scc`/`mastitis` via welfare; dumped-lot history is not persisted as a per-lot record (only the ledger loss + notice), see caveat | source-verified |
| Exact source symbol | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-reportable.ts#milkHoldStatus`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |

## Gate verdict detail

- **Year boundary:** the clock rollover only advances `yearIndex`/`day`; `advanceHerdForTick` recomputes `lactationDay` from persisted state (not from day-of-year) and never resets `scc`/`mastitis`/`treatments`/`milkHoldUntilTick`. A new calving resets `lactationDay/scc/mastitis/missedMilkings`, but the treatment records and `milkHoldUntilTick` remain, so a new lactation cannot launder a residue or quarantine gate.
- **Dump stamps:** `tankTempC` and the cool-tank state persist; full-dump history is a notice + ledger loss, bounded rather than an unbounded per-tank log.
- **Caveat H1:** persistence is on the herd row; once the last head is culled the row (and its hold/screen state) is deleted, though the milk lot retains its frozen `scc`/`grade`/`netPriceMultiplier`.
- **Caveat M1:** the "held too long" age is read from `herd.lastMilkDay` (most recent collection), not per-lot origin, so a fresh collection masks an old lot.

## Regressions for this gate

- **N-Y1 (negative):** after a `scc` diagnostic at day 340, a year rollover to year 1 keeps `scc` and the `treatments` record; a subsequent `sell_product` still returns `WITHDRAWAL_BLOCKED` until the tick elapses.
- **P-Y1 (positive):** a clear `milkHold` is published as `active:false` (not dropped) at both year ends and a new calving does not clear it.
