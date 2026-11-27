# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict: Partially functional** — invariants, ticks and the year boundary hold, and guard paths fail safely; a 365-day run cannot be proven complete without a probe, and the effective-outcome gap remains.

## Public tool / action and exact schema

- `manage_consultation action=request|status` across the 365-day horizon (`tools/registry/consultation.ts:30-83`); closed schema as stage 1.

## Registration / availability predicate

Single M/A/E entry; no horizon-specific availability. The canonical horizon is `SEASON_HORIZON_DAYS = 365` (`lat.md/season-workflows.md:11`).

## Handler / engine mutation

- Fee posting keeps `ledger` cash and `finance.cashCents` consistent (`consultation.ts:263-272`), so the next tick's invariant check passes.
- `advanceConsultationNight` skips already-resolved records (`consultation.ts:293`), so no double-resolution across ticks.

## Scheduler / Night caller

- `createFinanceSystem` runs only on `clock.phase === 'night'` (`finance-system.ts:94-98`) and is in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`, assembled in `systems.ts:207`).
- `runTick` advances the clock, runs systems in order, then calls `assertStateInvariants` (`tick.ts:80-105`). A year-boundary crossing is plain absolute-day arithmetic (`addInfoDays`, `info-state.ts:196-205`), so a day-360 request lands in year 1 with a valid 1..365 arrival day.

## Persisted state and invariants

- `assertStateInvariants` (`invariants.ts:89`) enforces schemaVersion, unique ids, non-negative safe integers, ledger cash == `finance.cashCents` (`lat.md/invariants.md:11`) and calls `assertConsultationState` (`invariants.ts:42,133`).
- `assertConsultationState` (`invariants-extra.ts:1006-1044`) checks 24 cap, unique ids, valid specialist/topic/suggestion, cost ≥ 0, requested/arrival day 1..365, confidence 0..1, per-specialist ≤6.
- Persisted reads re-run invariants (`lat.md/remediation-state.md:15`), so a corrupt consult seam fails closed on load.

## Observation / alert

`consultationAlerts` survives ticks because it derives from persisted state (`consultation.ts:348-369`, `observe-views.ts:2147`); `CONSULT_REPLY_READY` notices are bounded and deduped by id (`consultation.ts:336`).

## Ledger / NAV settlement

Fee posts once and is counted in NAV (stage 10); `scoreFarmRun` reads terminal cash (`scoring.ts:508,827-835`). No money mint exists in any guard path: insufficient-cash, cap and topic checks all return unchanged state (`consultation.ts:190-226`).

## Exact source symbols

| Symbol | File:line |
|---|---|
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:89,133` |
| `assertConsultationState` | `src/farmbench/engine/state/invariants-extra.ts:1006-1044` |
| `runTick` | `src/farmbench/engine/tick.ts:80-105` |
| `CANONICAL_SYSTEM_ORDER` / finance slot | `src/farmbench/engine/tick.ts:26-43` / `systems.ts:207` |
| `addInfoDays` (year rollover) | `src/farmbench/engine/info-state.ts:196-205` |
| `SEASON_HORIZON_DAYS` | `src/farmbench/season/manager.ts` (lat.md/season-workflows.md:11) |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | Tools stable across phases/years | Pass | source-verified |
| Reachable | Guards reachable and fail closed | Pass | source-verified |
| Executed | Night caller in canonical set | Pass | source-verified |
| Effective | Outcome effect after tick/year | Fail | source-verified |
| Observable | Alerts/notices persist | Pass | source-verified |
| Settled | No mint; ledger cash invariant | Pass | source-verified |
| Repeatable / 365-day | Terminal state without harness fault | Not verifiable (no probe) | not re-probed |

## Regression scenarios

- **Positive:** a fixed-seed 365-day run books a lawyer consult on day 360, crosses the year boundary, resolves on day 6 of year 1, and `assertStateInvariants` passes on every tick and on the persisted read; NAV shows exactly one −30,000 hit.
- **Negative:** too-early (short brief), insufficient-cash, 7th-lawyer and wrong-topic requests all return specific codes with state/hash unchanged; no second resolution occurs on later Nights.

Runtime: **not re-probed** — no dispatcher probe, `bun test`, check chain or live provider was run; a 365-day terminal run is therefore not claimed.
