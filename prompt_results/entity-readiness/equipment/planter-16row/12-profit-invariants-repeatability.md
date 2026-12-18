# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** for wiring/arithmetic; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all acquire/operate/settle tools registered |
| Reachable | PASS | gates and enabling tools present |
| Executed | NOT VERIFIED | no dispatcher run was executed (explicitly forbidden) |
| Effective | PARTIAL | source shows real acres/stand/cash effects; no fixed-seed evidence |
| Observable and recoverable | PASS | status, notices, enabling tools |
| Settled and durable | PASS (source) | `runTick` → `assertStateInvariants`; ledger once-keys; canonical snapshots |
| Repeatable and economical | NOT VERIFIED | no 365-day year run; no second-year replay |

## Reconciliation available from source (not a runtime result)

- **Acquisition → planting → settlement chain.** Buy/lease → T2 + 150 hp gate → 21-day delivery → calibration stamp (buy path) → `areaRateAcH = 9` work order → seed once-key → stand + compaction → wear/breakdown/repair → lay-up/cold exposure → resale/auction → NAV. Every leg has a live caller as traced in stages 1–11.
- **9 ac/h advantage vs breakdown exposure.** More acres per productive hour means a larger block is exposure when a mid-window breakdown pauses the order (`scheduler/index.ts#runScheduler`, 1108–1115; `repairDowntimeDays` up to 4 + 5 parts days in planting peak). This is a source-derived risk asymmetry, not a measured profit.
- **Condition/calibration/compaction persist.** `machine.condition`/`calibrationDays` and `field.compaction` are written into `FarmState`; `runTick` validates via `assertStateInvariants` (`tick.ts:117`) and dispatcher validates post-invoke state; canonical envelopes hash snapshots across the year boundary (`state-model.md#Canonical envelopes`).
- **Ledger/NAV.** `postLedgerEntry` posts balanced entries with once-keys; `scoreFarmRun`/`computeNav` fold machinery, standing crops, receivables and cash into holding and forced-liquidation marks (`scoring.ts`).
- **Invariants and guard paths.** `assertStateInvariants` runs at tick and post-invoke; repair, buy, sell, auction handlers call it directly or rely on the dispatcher. Negative paths in stage 11 return unchanged state.

## Why verdict is Not verifiable

- The operator forbade all tests and any fixed-seed dispatcher probe. No `bun test`, no harness, no live model provider was run.
- Source can establish the wiring, the arithmetic impossibility `LEAD_TIME_EXCEEDS_HORIZON` (day + 21 > day 365) and the used-basis NAV gap, but it cannot prove that a seeded 365-day path reaches terminal state without harness faults, that a second year reproduces condition/calibration/compaction, or that the entity is profitable.
- Neither seed 1 nor a reference margin establishes entity profitability; one seed is not a distribution.

## Findings relevant to this stage

- `PL16-USED-BASIS` **Medium** — economic result distorted at acquisition (stage 10).
- `PL16-LEASE-CAL-DEBT`, `PL16-NO-TILL-OPTION`, `PL16-SEED-BUFFER` — technical gaps that a full-season repeat would expose; see [findings-and-fixes.md](findings-and-fixes.md).

## Proposed verification when authorized (not executed)

1. Fixed seed `planter16-audit-2026`, ruleset `standard`, opening `standard`, 365-day horizon; acquire the T2 planter on day ≤344, qualify via hired `equipment_training`, order input seed, match the 150 hp tractor.
2. Assert per-plant: seed debited once, `createCropStand` population matches calibrated rate, compaction increases with 4,500 kg + option weight, `areaRateAcH = 9`.
3. Drive guard paths: underpowered tractor, untrafficable/frozen field, empty seed, overdue calibration, grounded/broken planter, failed cold start, rejected repair, failed auction reserve.
4. Repeat year 2 and assert condition, `calibrationDays` and `field.compaction` persist; assert `assertStateInvariants` and once-keys hold across the boundary. Report technical support and economic viability separately with ≥5 seeded attempts before any profit claim.

Back to the [pack index](README.md).
