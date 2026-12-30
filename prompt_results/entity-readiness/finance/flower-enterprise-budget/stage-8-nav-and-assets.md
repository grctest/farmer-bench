# Stage 8 — NAV and asset treatment

## Scope

Verify `computeNav`/`computeDetailedNav`/`terminalNavAssessment` count the
cooler and grading line as assets once, count outstanding
expenses/receivables correctly, and never count both an asset and its resale
proceeds; confirm `scoreFarmRun` and `navAssetTotalCents`/`navLiabilityTotalCents`
reconcile to the enterprise result.

## Verdict

**Fully functional** for NAV asset treatment (`source-verified`), with one
enterprise-budget accounting defect: cooler capital is also counted as an
operating cost in `flowerEnterpriseBudget` (**FBE-11**, Medium). Runtime path
not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Cooler counted once in NAV | `scoring.ts#collectRawSums`: `linkedInfrastructureAssetIds` excludes assets whose `infrastructureAssetId` links to a structure; the cooler structure is priced once through `structureNavBasisCents` and the asset is excluded from the unlinked infrastructure bucket | source-verified |
| Infrastructure valuation | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` uses `registrationCostCents` (cooler = 400,000) × condition/100 minus failed repair write-down | source-verified |
| Grading/processing lines in NAV | `buildPostharvestLine` adds a `structures` row (`resaleValueCents = capitalCents`, 350,000 for `flower_grading`); `buildProcessingLine` adds a structure (`1,800,000`/`1,500,000`/`1,200,000` bouquet/wreath/dried); no infrastructure link, so counted once in `structures` | source-verified |
| No asset + resale double count | `structureNavBasisCents` prices a structure at its resale basis; selling it debits cash and removes the structure; `structureRecordedSaleBasisCents` caps a build→sale flip at booked cost | source-verified |
| Receivables / expenses | `computeNav` includes `receivables` at par and `prepaidExpenses` at par; `infrastructure` link exclusion documented; no flower-specific receivable | source-verified |
| Terminal assessment and score | `scoring.ts#computeNav`, `#computeDetailedNav`, `#terminalNavAssessment`, `#scoreFarmRun`, `#navAssetTotalCents`, `#navLiabilityTotalCents`; `state/nav.ts#terminalNavCents` delegates to them | source-verified |
| NAV reconciles with enterprise result | `flowerEnterpriseBudget` margin is a ledger margin; `computeNav` is the independent balance sheet; there is no double-count of the cooler asset+proceeds | source-verified |
| Cooler capex in enterprise margin | `flowerEnterpriseBudget.coolerCents` includes the `Build flower cooler` 400,000c cash debit as an enterprise cost while NAV also carries the cooler asset | source-verified (defect, FBE-11) |

## Complete trace

- **Public tools / actions:** `get_nav_breakdown` (read, order 6.6, phase `*`),
  `get_flower_enterprise_budget`, `get_balance_sheet`/`get_cash_flow_statement`
  (finance reads).
- **Schema / registration / availability:** reads registered in
  `tools/registry/observability.ts` and `diversification.ts`; available in all
  phases; no hidden state.
- **Handler:** `get_nav_breakdown` projects `computeNav`; `get_flower_enterprise_budget`
  projects `flowerEnterpriseBudget`; no mutation.
- **Engine mutation:** Night `advanceInfrastructureNight` writes asset
  condition/failure; `structure-wear-night` reduces condition; both feed the
  condition-scaled NAV basis.
- **Scheduler / Night:** Night structure wear and infrastructure inspection run
  in `finance-system.ts`; `runTick` carries state forward.
- **Persisted state / invariants:** `extendedSystems.infrastructure.assets`
  (unique ids, bounds) and `structures` (unique ids, condition/basis) validated
  by `assertStateInvariants`; `scoreFarmRun` uses opening vs terminal NAV.
- **Observation / alert:** `get_nav_breakdown` returns bucket rows and basis
  labels; cooler failure/due notices in observation; `flowerEnterprise` does not
  publish the cooler's NAV contribution directly.
- **Ledger / NAV:** cooler build posts `structures` debit / `cash` credit; asset
  carried at cost × condition in NAV; operating cost posts `utilities`/`storage`
  expense; post-harvest/processing lines carry capital as `equipment`/`structures`
  (NAV) and per-batch labour/energy as expense.
- **Exact source symbols:** `scoring.ts#computeNav`, `#computeDetailedNav`,
  `#scoreFarmRun`, `#terminalNavAssessment`, `#navAssetTotalCents`,
  `#navLiabilityTotalCents`, `#collectRawSums`; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`;
  `state/nav.ts#terminalNavCents`; `infrastructure-assets.ts#buildFlowerCoolerStructure`,
  `#flowerCoolerOperatingCostCents`; `postharvest.ts#buildPostharvestLine`;
  `value-added-processing.ts#buildProcessingLine`.

## Finding

- **FBE-11 (Medium, shared with revenue/cooler year-scoping):** counting the
  cooler build's capital debit inside the operating cost stack while NAV also
  carries the cooler asset makes the enterprise margin and NAV non-comparable.
  Fix in `flower-enterprise.ts#flowerEnterpriseBudget`: split capital vs
  operating (exclude `Build flower cooler` from the annual operating cost stack,
  or report it as a separately labelled capital line) and year-scope all
  components.
