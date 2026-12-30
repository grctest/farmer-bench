# Gate 10 — Repeatable and economical

A second cycle or 730-day run must terminate without harness faults; support cost is
separate from viability.

## Evidence class

`source-verified` for determinism and cost separation; **no runtime probe**, so terminal
behaviour at seeds 2/3 and 730 days is **not verified**.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | Same as Gates 2/7/8; `advance_one_day`/`end_phase`/`end_day` respect `clampSleepToHorizon` |
| Registration/availability | `TOOL_REGISTRY` + `availableToolsForState`; dispatcher round/budget guards |
| Handler | all handlers are pure state replacement; no wall-clock/random outside `core/rng.ts` |
| Engine mutation | `runTick` runs `CANONICAL_SYSTEM_ORDER` every phase; `assertSameSystemSet` blocks added/dropped systems |
| Scheduler/Night caller | `tick.ts#runTick`, `facade.ts#endPhase`, `createStandardSystems` |
| Persisted state | full canonical `FarmState`; `persistence` snapshots and SQLite archive |
| Observation/alert | `settlementBasis.persistedIds` disjoint from advisory projections |
| Recovery action | priced support actions; support cost is posted to `ledger` (e.g. `veterinary`, `repairs`, `crop_protection`) |
| Buyer/disposal gate | same as Gate 8 |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav`, `bankruptcyReason`, `scoreFarmRun` |
| Exact symbols / evidence | determinism: `core/rng.ts#uniform`, `#rngPhaseCoordinate`; scoring: `scoring.ts#scoreFarmRun`, `#SCORING_POLICY_HASH` |

## Repeatability design

- RNG is counter-addressed: `uniform(seed, domain, day, phaseCoord, index)` uses
  `farmbench-rng-v2-blake2b-64`; per-coordinate prefix cache returns byte-identical output
  and has no mutable generator state (`core/rng.ts`).
- `CANONICAL_SYSTEM_ORDER` + `assertSameSystemSet` pin the system set.
- `canonicalHash` sorts keys/Map/Set by UTF-16 code units so host ICU cannot change hashes.
- `canonicalHashCached` is memo-only and verified under `FARMBENCH_VERIFY_CACHE=1`.
- Long horizons are handled by absolute ordinals (`yearIndex * 365 + day`, `clock.ticks`)
  rather than day-of-year resets; 730-day carry-over uses the same comparisons.
- `clampSleepToHorizon` prevents crossing the attempt horizon.

## Cost separation

| Cost | Where it lands | Viability surface |
|---|---|---|
| Vet visit, treatment | `veterinary` debit / `cash` credit (`call-vet.ts`, treatment handler) | `computeNav` (cash decrease only; no separate viability metric) |
| Drying | `crop_protection`/fuel debit (`dryerBatchFeeOnceKey`) | cash/NAV |
| Repair | `repairs` debit (`repairLedgerOnceKey`) | cash/NAV |
| Burst repair | posted by `agronomy-charges.ts` (`burstIrrigationRepairOnceKey`) | cash/NAV |
| Complaint mitigation | `repairs` debit (`respond_to_complaint`) | cash/NAV |
| Fines | `fines` debit; unpaid remainder to `accounts_payable` | cash/AP and `bankruptcyReason` |
| Support cost vs viability | support costs are ordinary ledger posts; viability is the **separate** `scoreFarmRun`/NAV outcome | `scoring.ts#scoreFarmRun` |

## Non-verified items

- Deterministic propagation at seeds 2 and 3 was not re-probed.
- 730-day termination and any harness fault at the horizon were not re-probed.
- The prompt default `livestock detail herd` is not reachable via `resolveRunConfig`
  (forced `individual`), so the exact declared run identity cannot be probed without a
  source change.

## Tool schema notes

- All tools use closed schemas validated by `validateToolArgs`; `exportToolSchemas`
  publishes them with `TOOL_SCHEMA_VERSION` 1. The dispatcher enforces round budgets and
  `clampSleepToHorizon` so neither a replay nor a long-horizon run can bypass the horizon.

## Verdict

**Not verifiable at runtime** (no probe authorized); **source-verified** that the design is
deterministic and separates support cost from viability.
