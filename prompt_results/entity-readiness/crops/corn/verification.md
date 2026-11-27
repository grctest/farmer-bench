# Verification — Corn (field) audit

## What was performed

1. Read the full prompt `plan-prompt/crops-01-corn.md`.
2. Read root `README.md` and `CHANGELOG.md`, and the seven current-map docs
   (`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
   `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`).
3. Read the focused design docs named in §1: `crops.md`, `crop-operations.md`,
   `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`,
   `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`,
   `tool-domains.md`. `plans/` and `deferred/` were not used for status.
4. `lat search` returned no results (no semantic index/key); used direct reads and
   `grep`/symbol lookups instead, as the prompt permits.
5. **SOURCE-FIRST:** derived all findings from current `src/farmbench/**` before consulting
   any prior audit. Prior audit text (`agent-readiness*`) was read only as part of the
   mandated current map and to confirm finding-ID/probe context, never to establish status.
6. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` →
   handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants
   for each of the 13 stages.
7. Searched for callers of every named helper from §3/§4 to separate live loops from
   unwired helpers/constants/notices.
8. Wrote deliverables only to `entity-readiness/crops/corn/`. No source, test, catalog,
   config, `lat.md/`, or sibling folder was modified.

## What was NOT performed (explicit)

- No dispatcher probe, seed run, `bun test`, full check chain, or live provider call.
- Therefore no claim of runtime success appears anywhere in the deliverables. All stage
  verdicts about execution are **source-verified wiring**, not observed behavior.
- Economic viability is reported as **Not verifiable (source-only)**. Source-derived
  arithmetic can establish impossibilities, but no profitability number was produced here.

## Evidence-class accounting

| Class | Used for |
|---|---|
| source-verified (S) | All 13 stage traces, all 5 findings except F-CORN-05 |
| committed-artifact (CA) | Persona seed choice, catalog windows/rates, reference-profit prose (F-CORN-05) |
| runtime-probed (R) | none |
| historical (H) | none used to establish status |

## Helper caller audit (live vs unwired)

Live (callers found): `settledLotPriceCents`, `GRADE_DISCOUNTS`, `identityPreservedSettlementCents`,
`specialtyIdentityGates`, `seedSkuGateMet`, `isolationDistanceMet`, `refugeComplianceMet`,
`postStewardshipFine`, `combineLossFromSettings`, `combineRotorLossPct`,
`crackedGrainDockPct`, `headerCoversCrop`, `headerMismatchOutcome`, `rockIngestionOutcome`,
`moistureCoupledHarvestLossPct`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`,
`crustingEmergenceLossFraction`, `replantTriggered`, `floweringHeatYieldFactor`,
`advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `grainNightShrinkLoss`,
`binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`,
`mycotoxinRiskIndex`, `binEntryAllowed`, `assertTillageSystem`,
`continuousCornYieldFactor`, `CONTRACT_FALLBACK_FACTOR`, `phQualityFactor`,
`waterStressCropIdFor`, `WATER_STRESS_KY`, `predictedFloweringDayFor`.

Unwired (zero callers): `foragePriceFactor` (F-CORN-02), `crustingStandFactor` (F-CORN-03).

Excluded from corn scope (per §5): livestock, bees/apiary beyond the pollination-adjacent
spray gate, orchard, greenhouse, processing and family/succession. Hired labour, contractors,
buyers and bins were treated only as capacity/settlement inputs.

## Integrity checks performed on this audit

- One registry entry per tool; duplicate names rejected at construction
  (`registry.ts#TOOL_BY_NAME:432-441`).
- Schema parity: hand-written plus generated fallback keys, `dry_run` injected for
  markets/finance/machinery/labor domains (`registry.ts:398-427,615-629`).
- Caller-controlled economics: sale handlers derive price from persisted lot truth;
  no `priceCents` argument enters `settledLotPriceCents`.
- Units/integers: seed counts, bushel lots, 56 lb/bu test weight, severe moisture 22%
  all read from catalog; `assertNonNegativeInteger` guards quantities.
- ID uniqueness: tool names, notice ids (`uniqueNoticeId`), lot ids and seed SKUs checked.
- Phase/horizon: `*`-phase observation tools reachable from opening; horizon clamp in
  `dispatcher.ts:1195-1214` prevents stepping past the final day.
- Tick persistence: Night storage grade/quantity writes verified assigned back into state
  (`agronomy.ts:1397-1398`, `market-system.ts:234-236,293-369`).
- Rollback: `invokeBatch` transactional; rejected work returns typed codes with no lot mint.

## Bottom line

Overall **Partially functional**; technical support **Partially functional** (wiring complete
with localized unwired/advisory seams); economic viability **Not verifiable**. Findings:
Critical 0 / High 0 / Medium 2 / Low 3.
