# Stage 13 — Economics, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day run through hiring, certification exam costs, wages, chemical cost, calibration and drift/label penalties into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second spray cycle to prove durability. Report technical support and economic viability separately.

## Stage verdict

**Not verifiable** (economic and durability) — source-only audit. No fixed seed, ruleset, opening scenario, horizon or dispatcher probe was run. The technical settlement paths are present.

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Cost ledger | Certification fee → `professional_fees`/`cash`; chemical → `crop_protection`/`inventory` (+`accounts_payable` shortfall); cleanout → `crop_protection`/`cash`; stop breach → `crop_protection`/`cash`; wages → `labor`/`cash` + comp `insurance`; hire cost. | `engine/workforce.ts#attemptCertification`; `engine/crop-operations.ts#applySprayWorkOrderCore`; `engine/sprayer-hygiene.ts#cleanSprayer`; `tools/registry/labor-payroll.ts`; `engine/ledger.ts#postLedgerEntry` | source-verified |
| Settled once | Spray completion is keyed by order id and effect data; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` guard repeat entry; effect union replay-checked. | `engine/ledger.ts#hasLedgerOnceKey`, `postOnceKeyedLedgerEntry`; `engine/crop-operations.ts` | source-verified |
| NAV / scoring | `scoreFarmRun` includes `labour.wagesPayableCents`, `payAccruedCents` as liabilities and inventory/fixed assets; check-run produces ledger reconciliation. | `engine/scoring.ts#scoreFarmRun` lines 1668–1703 | source-verified |
| Invariants | `assertStateInvariants` hub runs the standing-duty, sprayer-hygiene, community and finish invariants after each tick. | `engine/state/invariants.ts#assertStateInvariants`; `engine/state/invariants-extra.ts#assertSprayerHygieneState` | source-verified |
| Durability | REI stamp carries `untilYearIndex`, plant-back `plantBackUntilYear`, spray-rate counters carry `sprayRateYearIndex` (resets on year), complaints and standing persist in `extendedSystems`, hygiene records persist. | `engine/crop-operations.ts`; `engine/community.ts`; `engine/sprayer-hygiene.ts` | source-verified |
| Night / repeat cycle | `createSchedulerSystem` and `runTick` call the scheduler each tick; `runNightDomainPasses` advances rest, duties, compliance; `advanceStoredCropQuality` etc. run nightly. | `engine/tick.ts#runTick`; `engine/scheduler/index.ts#createSchedulerSystem`; `engine/labor-system.ts#runNightDomainPasses` | source-verified |
| Observation | `buildObservation` publishes label gate inputs, spray-stop status, drift decision, hygiene alerts, worker performance. | `engine/observe.ts#buildObservation` | source-verified |

## Reconcile (source-derived)

- Certification: 2 passes × 6,000¢ = 12,000¢ (plus retries if failed; 0.7 base prob scaled by skill).
- Wages: hourly wage × hours (order ticks × 2h + duty hours) accrued then settled via `pay_payroll`; unfunded wages ride as `wagesPayableCents`.
- Chemical: `appliedRateLPerAcre × acres` litres at lot average value; over-application adds a payable rather than minting free chemistry.
- Calibration: `calibrate_equipment` charges worker hours, no separate cash line; cleanout charges `CLEANOUT_COST_CENTS`.
- Drift/label: penalties appear as record violations, standing deltas and, for stop breaches, a `crop_protection`/`cash` rebook debit.

## Report of technical support vs economic viability

- **Technical support:** partially functional (see README and findings). The chain exists but has the defects SPRAY-01…SPRAY-11.
- **Economic viability:** **not established**. No fixed-seed 365-day run was executed, and a scripted reference seed would not prove the role profitable. Repeating a second spray cycle and running `assertStateInvariants` remain open verification steps.

## Findings referenced

- SPRAY-01 … SPRAY-11; runtime durability is unverified.
