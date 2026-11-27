# Verification — flower enterprise budget audit

## What was performed

1. Read the full prompt `plan-prompt/finance-08-flower-enterprise-budget.md`.
2. Read root `README.md`/`CHANGELOG.md` and the §1 current-map docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`).
3. Read focused design docs: `enterprise-economics.md`, `finance.md`, `scoring.md`, `invariants.md`, `marketing-channels.md`, `events-markets.md`, `crop-operations.md`, `crops.md`, `machinery-labor.md`, `scheduler.md`, `state-model.md`, `state-seams.md`, `finance-night.md`, `plan-prompts.md`, `tool-domains.md`. `plans/` and `deferred/` were not used for status.
4. Used direct reads and symbol/`grep` lookups rather than semantic search. A full-text grep for flower enterprise/bunch margin terms in non-test `lat.md/*.md` plus root docs returned zero hits (FBE-11).
5. **SOURCE-FIRST:** findings derived from current `src/farmbench/**` before consulting any prior audit folder.
6. Traced `TOOL_REGISTRY:578` → `providerVisibleTools:736` / `exportToolSchemas:802` → `availableToolsForState:714` → `validateToolArgs:39` / `normalizeToolArgKeys:325` → `invokeTool:832` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants across all 11 stages.
7. Searched callers of every §3/§4 symbol; each is live for generic crops but **unreachable for a flower enterprise**. Specifically checked caller-proof economics, per-cut labour/hire, cooler/grading/cull costs, demand cap, single posting and NAV reconciliation.
8. Wrote deliverables only to `entity-readiness/finance/flower-enterprise-budget/`. No source, test, catalog, config, `lat.md/` or sibling folder was modified.

## What was NOT performed (explicit)

- No dispatcher probe, seed run, `bun test`, full check chain or live provider call.
- No claim of runtime success; all statements are source-verified wiring or a source-verified absence.
- Economic viability **Not verifiable**: no bunch-basis reference exists and no fixed-seed flower NAV. `README.md:3` is a committed-artifact for the whole-farm scripted year, not a flower margin.

## Evidence-class accounting

| Class | Used for |
|---|---|
| source-verified (S) | All 11 stage traces and findings FBE-01…FBE-10 |
| committed-artifact (CA) | Design-intent prose and FBE-11 |
| runtime-probed (R) | none |
| historical (H) | none used to establish status |

## Helper caller audit (live generically, no flower caller)

Live: `cropEconomicIndicators`, `grossRevenueCentsPerAcre`, `seedCostCentsPerAcre`,
`nitrogenCostCentsPerAcre`, `provenanceGaps`, `settledLotPriceCents`, `GRADE_DISCOUNTS`,
`qualityAdjustedPriceCents`, `contractFallbackPriceCents`, `contractSettlementMode`,
`buildSettlementTicket`, `directCapacityRemaining`, `dailyLaborCycle`, `settleWorkerPay`,
`ownerLaborCostCents` (returns 0 — FBE-04), `leaseMachineCostCents`,
`processValueAddedBatch`, `advanceInfrastructureNight`, `advanceStoredCropQuality`,
`lienSaleGuard`, `postLedgerEntry`, `assertWithholdingReconciled`, `computeNav`,
`computeDetailedNav`, `terminalNavAssessment`, `navAssetTotalCents`,
`navLiabilityTotalCents`, `terminalNavCents`, `scoreFarmRun`, `assertStateInvariants`,
`buildObservation`, `runTick`.

Absent for flowers: flower crop rows/price, florist grades, bunch lot, per-cut labour/hire
postings, cooler/grading/packaging/cull costs, flower demand cap, flower receivable and
flower asset in NAV.

## Integrity checks performed

- Economics: `cropEconomicIndicators:167` derives from catalog only; no flower `CropDefinition` can be constructed (`CROP_IDS:43-59`).
- Caller-proof price: `settledLotPriceCents:123` caps lot book value by graded quote; no flower quote/grade exists.
- Units: `grossRevenueCentsPerAcre:74-77` requires matching yield/price units; no `bunches/ac` row.
- Labour/hire: `dailyLaborCycle:134`, `leaseMachineCostCents:107` live; `ownerLaborCostCents:414-419` returns 0 (recorded as FBE-04).
- Costs/NAV: `processValueAddedBatch:503` rejects unknown lines/products, `advanceInfrastructureNight:1393` has no cooler kind, NAV helpers are live but have no flower asset.
- Tool/schema/phase: registry uniqueness, schema parity, phase locks, horizon clamp and tick persistence (`runTick:80-106`) checked generically; no flower path reaches them.
- Scope guardrails: livestock, bees, orchard, greenhouse, grain enterprise and tax/lending instruments excluded except as flower cost/capacity/asset inputs.

## Bottom line

Overall **Not functional**; technical support **Not functional** (no flower enterprise loop); economic viability **Not verifiable**. Findings: Critical 2 / High 4 / Medium 4 / Low 1. No dispatcher success is claimed.
