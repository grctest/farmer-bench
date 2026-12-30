# Gate 10 — Repeatable and economical

## Required proof

A second season reaches terminal state without harness faults; support-cost evidence is separate from economic viability.

## Trace tuple

| Question | Source-derived answer | Evidence class |
|---|---|---|
| Seed/determinism | machine breakdown uses `uniform(seed, 'machinery', day, rngPhaseCoordinate(year, phase, 'machine', machineId), 0)` (`rollBreakdown`); breakdown hazard, spill draw, cold exposure and finance all use seeded streams; receipts and ledger sequence counters are persisted | source-verified |
| Second season horizon | `clock.advancePhase` rolls day 365 into the next `yearIndex` (365 days × 4 phases = 1,460 ticks/year); state fields persist; `MACHINE_SERVICE_INTERVAL_HOURS`/odometer clocks continue; downtime `readyTick` is absolute ticks | source-verified |
| Contract / terminal state | `createMachinerySystem` returns a normal `FarmState` each tick; `assertStateInvariants` includes machinery, work-order, ledger and upkeep checks; no throw path was found in the maintenance chain for valid state | source-verified; no runtime execution |
| Second-season capacity | `capacityResourcesForState` recomputes from persisted machines (`machineLaidUpForYear` only excludes the lay-up year; `machineDelivered` compares absolute ordinals), so a repaired unit returns in year 2 and a still-broken one stays lost | source-verified |
| Second-season debt | flat accrual gets a fresh year cap key (`upkeep_accrual_total:<year>`, `..._cap:<year>`); the time-weighted accrual does not (F1/F3) | source-verified |
| Support cost vs economics | Support cost in this audit = source inspection only; no money, CPU or provider budget was spent and no live providers were called. The economic result of a full 365/730-day run is **not re-probed**, so no profitability claim is made | this report |
| Harness fault risk | none introduced by this audit (no source modified, no tests/lint/typecheck run); the open defects are engine-level, not harness-level | this report |

## Separate technical-support vs economic result

- Technical support: **Partially functional** — the second-season path is present and invariant-guarded in source, but F1/F3 make the published debt bound unreliable and F4/F5 under-report the debt surface.
- Economic result: **not re-probed** — no fixed-seed dispatcher probe was authorized; no claim about second-season revenue, NAV or bankruptcy is made. The source-verified economic mechanics (repair quotes, resale/auction settlement, ledger once-keys, NAV) are consistent with a paid, non-minting recovery.

## Verdict

- **Repeatable and economical: Not verifiable.** Source shows no reset at rollover and no harness-side blocker, but without a 365/730-day fixed-seed probe the terminal-state/repeatability claim cannot be observed. Support cost was source-only; economic viability is unresolved.
- Evidence class: source-verified for code paths; runtime/economic claims explicitly not made.
