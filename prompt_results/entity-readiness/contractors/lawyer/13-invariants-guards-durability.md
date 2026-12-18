# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict: Not verifiable** for the fixed-seed 365-day run (no runtime probe is authorized, so no run was executed). At source level the invariant wiring is present and the guard paths fail safely, with two recorded gaps: the day-359 arrival trap (**LAW-15**) and invariant coverage that does not enforce specialist/topic pairing, absolute expiry ordering or fee-to-ledger backing (**LAW-22**).

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days / 1,460 ticks. Runtime behaviour is **not re-probed**.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | Every tool mutation is followed by `assertStateInvariants` before the state is committed | source-verified | dispatcher.ts:1618-1640 |
| 2 | Every `runTick` validates the full invariant hub by default | source-verified | `src/farmbench/engine/tick.ts#runTick` :83-120 |
| 3 | The hub calls `assertConsultationState` | source-verified | `invariants.ts:198`; `invariants-extra.ts:1565-1648` |
| 4 | The consultation invariant bounds the collection at 24, enforces unique ids, per-year/per-specialist caps, catalog fee equality, brief quality 0.5..1, conflict flag equality, day ranges, verdict vocabulary and expiry year ordering | source-verified | invariants-extra.ts:1565-1648 |
| 5 | It does **not** enforce specialist/topic pairing, absolute expiry ≥ arrival, integer day fields, or that `costCents` is backed by a ledger posting | source-verified | invariants-extra.ts:1565-1648 |
| 6 | Too-early path: no rejection; advice simply expires after 90 days and the gate turns `CONSULT_STALE` | source-verified | consultation.ts:498, 1207-1239, 1362-1367 |
| 7 | Too-late path: cross-year arrival refused before the fee; day-359 arrival accepted but unusable | source-verified | consultation.ts:478-494; stage 4 arithmetic |
| 8 | Insufficient-cash path: refused before any record or posting | source-verified | consultation.ts:475-477 |
| 9 | Duplicate path: refused before the fee by `requestKey` or identical brief | source-verified | consultation.ts:417-448 |
| 10 | No money mint is established from source: the fee posting is balanced, the refund is its exact reverse, and the forfeiture only reclassifies an expense | source-verified | consultation.ts:523-539, 1546-1577; ledger.ts:175-191, 438-477 |
| 11 | A fixed-seed 365-day run using the lawyer reaches terminal state without harness faults or money minting | **not runtime-probed** | requires an authorized dispatcher/engine run (seed `farmbench-lawyer-audit-2026`, standard, default opening, 365 days) |
| 12 | The reply draw is keyed on `clock.day` (resolution day) rather than the request/arrival identity, so resolving from a later snapshot changes the draw | source-verified | consultation.ts:614-620; `core/rng.ts#uniform` :99-107 |

## Full trace

```
tool mutation → dispatcher.ts:1618-1640 assertStateInvariants(nextState)
              → invariants.ts:198 assertConsultationState
              → invariants-extra.ts:1565-1648
every phase tick → tick.ts:83-120 runTick → assertSummaryInvariants
                                        → assertStateInvariants (default validate=true)
year boundary → clock advance only; consultations stay in extendedSystems
              → expiry may wrap via addInfoDays; infoNotExpired compares absolute days
              → no consultation-specific boundary code to crash or reset
```

Guard matrix:

| Path | Outcome | Safe? |
|---|---|---|
| Too early | advice goes stale, gate blocks gated sales | Yes, recoverable by rebooking |
| Too late (cross-year) | `VALIDATION_ERROR`, no fee | Yes |
| Too late (day 359) | fee posted, reply resolves after final evening | **No** (LAW-15) |
| Insufficient cash | refusal, no state change | Yes |
| Duplicate | refusal, no state change | Yes |
| Resolved cancel | `PRECONDITION_FAILED`, no state change | Yes |
| Unknown cancel | `NOT_FOUND`, no state change | Yes |

## Gate assessment

| Gate | Result |
|---|---|
| Settled and durable | Source-level pass; runtime not probed. |
| Repeatable and economical | Technical pass; economic fail (stage 12). |
| 365-day terminal state | **Not verifiable** without a runtime probe. |

## Findings

- **LAW-15 (Medium)**.
- **LAW-21 (Low)**.
- **LAW-22 (Low)**.
