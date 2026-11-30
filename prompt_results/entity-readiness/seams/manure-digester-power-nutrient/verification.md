# Verification — manure→digester→power→nutrient seam re-run

## Method

Read all non-test `lat.md/*.md` plus root README/CHANGELOG first (focus: `enterprise-economics.md`, `crops.md`, `environmental-systems.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`). Then re-derived behavior from direct source reads and searched callers of every named helper.

## Caller search (source-verified)

| Symbol | Current caller(s) |
|---|---|
| `buildDigester` | `tools/registry/diversification.ts:369` |
| `settleBiogasRevenue` | `tools/registry/diversification.ts:394` |
| `applyDigestate` | `tools/registry/diversification.ts:456` |
| `digesterNavDeltaCents` | `diversified-enterprises.ts:920,993`; `observe-views.ts:788,790-796` |
| `applyNutrients` | `soil.ts:637`; `diversified-enterprises.ts:1173`; crop/manure/soil-amendment paths |
| `lienSaleGuard` | `powerExportLienBlock` (`diversification.ts:75-88`) and many sale outlets; **not** with a digester id (SM-01/SM-04) |
| `computeNav` / structure bucket | `scoring.ts:744` region, `559-560,662,781` |
| `creditStandalonePowerSurplus` / `creditPowerExportMeter` | advisory helpers; **no caller in digester settlement** (SM-01) |

## Evidence ledger

| Claim | Label | Source |
|---|---|---|
| Feedstock/capital/single-digester guards | source-verified | `engine/diversified-enterprises.ts:258,283,908-996` |
| Flat annual cash + unique digestate lot | source-verified | `diversified-enterprises.ts:999-1089` |
| Digestate inventory and byproduct gate | source-verified | `diversified-enterprises.ts:287-322,1144-1168`; `market-system.ts:1123`; `markets-specialty.ts:940`; `market-channels.ts:345` |
| Nutrient single-writer | source-verified | `diversified-enterprises.ts:1169-1174`; `soil.ts:637-646` |
| Power export, tariff, lien gate, once-guard | source-verified | `diversification.ts:75-88,242-355`; `power-system.ts:440-549` |
| NAV delta vs scoring | source-verified | `diversified-enterprises.ts:898-905`; `scoring.ts:559-560,662,781` |
| Design intent | committed-artifact | `lat.md/enterprise-economics.md:59-71`; `lat.md/scoring.md:9-27`; `lat.md/crops.md#Nutrients and fertilizer`; `lat.md/environmental-systems.md:45-49` |
| Prior audit claims | historical | prompt family (this folder rewritten) |
| Dispatcher runs / cash / NAV at year boundary | runtime-probed | **none — not authorized** |

## Reconciliation

| Prior claim | Current status |
|---|---|
| Digester gate/mint defects | RESOLVED |
| Digestate saleable as grain | RESOLVED |
| Second nutrient writer | RESOLVED; residual SM-02 (N only) |
| Power export caller price / lien bypass | RESOLVED for export tools; residual SM-01/SM-04 for digester linkage |
| Advertised NAV delta equals scoring | NOT REPRODUCED — SM-03 |
| Four-domain chain actually connected | NOT REPRODUCED — SM-01 |

## Boundary

No source, test, config, `lat.md/`, prompt, golden or reference artifact was modified. No dispatcher probe, `bun test`, check chain or live provider; no runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG/#applyDigestate`, `engine/waste-system.ts#pollutionRiderPremiumCents`, `engine/market-system.ts#byproductSaleGate`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 2 resolved finding group(s), 2 still open (CLN-01, SM-03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
