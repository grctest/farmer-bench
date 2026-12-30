# Stage 11 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season with `fusarium_head_blight` pressure through scouting, the 2,400¢/acre treatment cost, the yield/grade saved versus the loss taken, and resistance carryover. Repeat a second season on winter_wheat and barley to prove pressure and resistance state persist and `assertStateInvariants` holds. Report technical support and economics separately.

## Verdict: Partially functional / economics not verified (source-verified)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Seed/ruleset/horizon recordable | `runner/run-provenance.ts` (`rulesetId:'realism_v1'`), `engine/run-config.ts`, `runner/scenario-library.ts` | source-verified | pass — declared in README (seed `scenario-fusarium-01`, `realism_v1`, 365 d × 2) |
| 365-day tick + phase clock | `tick.ts#runTick` (83) | source-verified | not run |
| Tick advances agronomy pressure | `agronomy.ts` per-field tick | source-verified | not run |
| Pressure survives tick | `withStandTelemetry` keeps previously stamped `infectionPressure` | source-verified | not run |
| Resistance persists across seasons | `fieldMoaResistanceDetail` prior-year loop; streak reset at year boundary | source-verified | not run |
| Invariants cover pressure fields | `state/invariants.ts#assertCropStands` | source-verified | **partial — F-07** (no bound on `infectionPressure` / `leafWetnessHours`) |
| Scoring includes the asset | `scoring.ts#scoreFarmRun` (1408), NAV via `computeDetailedNav` | source-verified | not run |
| Loss settled once | lot value/grade mutation at harvest, no second posting | source-verified | not run |
| Treatment cost 2,400¢/acre | `agronomy.ts:861` → `pestTreatmentChargeCents` | source-verified | not run |
| Second season repeatable | state is derived from persisted stand + work orders; no in-memory counters | source-verified | not run |

## Technical support vs economics (separate)

**Technical support — source-verified**

- End-to-end wiring exists for the diagnostic core: profile → pressure model → persisted stand → harvest grade/value → DON/mycotoxin (barley) → sale outlet → NAV.
- The treatment path is real: scout gates → spray booking → 2,400¢/acre charge → head-spray credit → reduce disease pressure → harvest value preserved.
- Recovery/refusal paths are specific and non-destructive (stage 10).
- Known gaps: F-01 winter-wheat DON, F-02 winter-wheat spray window, F-03 hard-coded loss band vs 0.3 profile max loss, F-04 harvest explain, F-05 flowering label trap, F-06 no dedicated test, F-07 no invariants for pressure fields, F-08 no head-blight beneficial, F-09 no post-application rain wash-out.

**Economic result — NOT VERIFIED**

- A source-only audit cannot establish that a fixed-seed 365-day season yields a positive or negative expected return for head blight on wheat/barley. No model run was executed.
- The reference arithmetic in the profile is internally inconsistent (advisory band 0.3 max loss vs harvest band up to 0.4), so even a source-derived point estimate would be ambiguous (F-03). Treat profitability as **unverified** and do not compare against generic reference profitability.

## Operational trace

- **Public tools:** `scout_field`, `spray_field`, `harvest_field`, `sell_crop`, `get_field_status`.
- **Handler / engine mutation:** `runTick` → agronomy → harvest → inventory lot → sale quote.
- **Scheduler / Night:** `settleSprayCharges`, `withStandTelemetry`, `settledPestProfileId` stamp.
- **Persisted state / invariants:** `FieldState.cropStand`, `cropQuality`, `workOrders`, `inventory`, `finance`; `assertStateInvariants` (no pressure bounds — F-07).
- **Observation / alert:** alerts from stage 9; harvest `explain` partial (F-04).
- **Ledger / NAV / scoring:** 2,400¢/acre charged at Night; grade-discounted lot value; `scoreFarmRun` uses holding and liquidation marks.
- **Exact symbol:** `tick.ts#runTick`, `agronomy.ts#settleSprayCharges`, `crop-completion-harvest.ts#applyHarvestCompletion`, `scoring.ts#scoreFarmRun`, `invariants.ts#assertStateInvariants`.
- **Evidence class:** `source-verified` (no `runtime-probed` claims).

## Repeatability review

- There is no in-memory accumulator for fusarium; `infectionPressure` and resistance are derived from persisted state every tick, so a replay with the same seed reproduces byte-for-byte barring unrelated systems.
- The missed exit is the year boundary: a stand is replaced on harvest, and a second wheat/barley season gets a fresh stand. Resistance carries because `fieldMoaResistanceDetail` reads completed `workOrders` across years; pressure does not carry as a stored scalar, it is recomputed from GDD/inoculum/weather.
- A dedicated two-season test is absent (F-06), and no runtime run was performed; repeatability is therefore **not verified** in practice.
