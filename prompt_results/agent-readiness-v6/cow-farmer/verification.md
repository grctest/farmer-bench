# Verification

This file records how each claim in the cow-farmer audit was derived, what evidence class it
carries, and what was deliberately not done.

## Constraints honoured

| Constraint | Status |
| --- | --- |
| No tests, full check chain or live model provider | Honoured — nothing was executed |
| No fixed-seed public-dispatcher probe | Honoured — no dispatcher call was made |
| No `runtime-probed` claims | Honoured — no claim carries that label |
| No source/test/catalog/config/`lat.md` modification | Honoured — only files under `prompt_results/agent-readiness-v6/cow-farmer/` were written |
| `plans/` and `deferred/` not read | Honoured |
| Prior report used only as a lead | Honoured — the archive at `/tmp/opencode/agent-readiness-v6-archive/cow-farmer/` was **absent**, so nothing was consulted |

## Evidence classes

- **source-verified** — read directly in current source (`src/farmbench/**`) during this pass.
- **committed-artifact** — asserted by a committed design doc, the published reference artifact
  or the changelog, not re-derived from code.
- **historical** — a prior-report lead quoted in the scenario prompt; never proof.
- **not re-probed** — would require a run; no run was made.

## Claim ledger

| Claim | Class | How derived |
| --- | --- | --- |
| `realism_v1` and `livestockDetail: individual` are fixed per run | source-verified | `src/farmbench/engine/run-config.ts#resolveRunConfig`, `#resolveLivestockDetail` |
| Cattle caps: dairy 40, beef 40, feedlot 60; min dairy/beef 6 | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS`, `#HERD_MIN_CAPACITY_CAPS`; mirrored by `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` |
| Purchase price and starter reserve are engine/catalog owned | source-verified | `buyLivestock` reads `purchase_price_cents_per_head`, charges 3 days at `NOMINAL_FEED_VALUE_CENTS_PER_KG` |
| Dairy collect is gated by parlor/robot, tank, hold, withdrawal, SCC, temperature | source-verified | `registry-livestock.ts#collectLivestock` (1194–…) |
| Wood curve drives nightly production and stops at day 245 | source-verified | `livestock-tick-helpers.ts#productUnitsPerHead` → `dailyMilkKg` → `woodLactationYieldLbPerDay`; `dairyDryOffDue` |
| Milk settlement base is the catalog 42 c/lb quote, not the Class III base | source-verified | `sellLivestockProduct` line ~701 (`livestockProductBaseQuoteCents`), `milkSettlementMultiplier`; `products/livestock.json` |
| 42 c/lb = $42/cwt ≠ the note's $19/cwt or the 1,850 c/cwt calibrated midpoint | source-verified (arithmetic) | 1 cwt = 100 lb; `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` |
| `get_herd_status` dairy `dumpShare` disagrees with `tankDumpShare` | source-verified | `foundation.ts#herdStatus` dairy block vs `dairy-operations.ts#tankDumpShare` |
| `calvingDate` does not roll the year | source-verified | `foundation.ts#herdStatus` |
| Gestation advances on Night and calving is seeded | source-verified | `livestock-tick.ts:783`, `livestock-breeding.ts#advanceHerdGestation`, `#gestationLossProbability` |
| Timed AI resolves inside the Night labour pass | source-verified | `labor-system.ts:532` → `advanced-reproduction.ts#advanceReproductionNight` |
| `cull_advice`/`age_class` dispatch but are unadvertised | source-verified | `registry-livestock-followups.ts:1624`, `registry-livestock-depth.ts:199`, `MANAGE_LIVESTOCK_ACTIONS` |
| Health diagnostics are skill-, due- and cash-gated and post to the ledger | source-verified | `herd-health-programme.ts#runHealthDiagnostic` |
| Vaccine coverage depends on fridge cold chain | source-verified | `vaccine-efficacy.ts#vaccineEfficacy`, `herd-work.ts#advanceHerdWorkNight`, `runHealthDiagnostic` |
| Ration switch penalty and growth curve are live consumers | source-verified | `livestock-husbandry.ts:363`; `weightAtAgeKg` callers in cohorts/detail tick/sale gate |
| MMP threshold is 500 AU and cattle caps cannot reach it | source-verified (arithmetic) | `manure-management.ts#mmpApplicable`, `#STARTING_FACILITIES_BY_CONFIG`; `housing-grazing.ts#AU_PER_HEAD_BY_SPECIES` |
| Winter spread ban needs liquid CFO manure > 500 AU | source-verified | `manure-application.ts#manureWinterSpreadAssessment` |
| Synthetic-NMP enforcement is disabled | source-verified | `manure-management.ts:79` |
| Manure application records and storage mass are invariant-checked | source-verified | `state/invariants.ts` calls `assertManureApplicationRecords`, `assertManureStorageState`, `assertManureStorageMassConservation` |
| Product sale runs the shared gate before head/value removal | source-verified | `sellLivestockProduct` |
| Other outlets (auction, processor delivery, `send_to_processing`, `process_livestock`) share the gate | committed-artifact | `lat.md/livestock-systems.md#Movement, processing, and reportables`; not re-read this pass |
| Scoring includes herd value and feed reserve; forced liquidation haircuts livestock 0.85 | source-verified | `scoring.ts#collectRawSums`, `FORCED_LIQUIDATION_HAIRCUTS` |
| Committed mixed reference is unprofitable on seeds 1–3 | committed-artifact | `lat.md/validity-evidence.md#Baselines`, `docs/reference/scripted-year-baseline.json` |
| Dry-off alert at day 305 (`dryPeriodDays = 0`) | historical, **not current** | Source now defaults to `CALIBRATED_DAIRY.dryPeriodDays` (60) → 245; `observe-alerts.ts` uses `dairyDryOffDue` |

## What was not verified

- **Runtime behaviour of any stage** (no tests, no dispatcher, no provider). Enrollment,
  dispatch validation, idempotency, single posting and terminal state are argued from code and
  invariants, not observed.
- **All sale outlets' gate parity** beyond `sellLivestockProduct`.
- **Economic viability.** Only source arithmetic and the committed mixed reference exist; no
  cattle-only fixed-seed margin was produced.
- **The prior v6 report's findings.** Its archive was absent; the scenario prompt's notes were
  treated as historical leads and each was re-checked against source where possible (the
  dry-off one did not hold; the milk price, synthetic-NMP and COW-01 ones did).

## Residual risk

The highest-risk unmeasured areas are (1) milk price authority (a 2.2× revenue difference),
(2) dairy feed-cost margin inside 365 days, and (3) whether the processor/auction/cull outlets
post exactly once under replay. A future authorized fixed-seed cattle-only run should probe
those three first.
