# Stage 6 — Sales

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F19-02, Medium).

## Scope

Settle both outputs through proper tools (`sell_spot`, `sell_forage`, `sell_product`, apiary harvest/sale) without cross-contaminating lots or bypassing withdrawal, lien or quality gates. The forage head-day budget should constrain feed draw (F19-02).

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All sale tools registered once with lot args. | `tools/registry/markets.ts#marketsToolEntries`; `markets-tool-sell-spot.ts`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Pass |
| Reachable | Lot identity, withdrawal, lien and quality gates precede settlement. | `engine/livestock-sale-gate.ts#livestockSaleGate`; `apiary-gates.ts`; `lender.ts#lienSaleGuard` | source-verified | Pass |
| Executed | `sellSpotLot` and product sale handlers consume lots and post cash. | `engine/markets.ts#sellSpotLot`; `storage-logistics.ts#consumeInventoryQuantity` | source-verified | Pass |
| Effective | Engine-derived price and grade; no caller-forged price. But the forage budget is advisory — feed consumption is not gated by `setForageBudget` (F19-02). | `market-sale-paths.ts#settledLotPriceCents`; `forage.ts#forageAlerts:1170-1182` | source-verified | Partial |
| Observable / recoverable | Specific rejection codes and enabling tools. | `tool-codes.ts#TOOL_RESULT_CODES`; `observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Separate lot settlement; combined NAV in `computeDetailedNav`. | `scoring.ts#computeDetailedNav`; `state/nav.ts#detailedNavSync` | source-verified | Pass |
| Repeatable / economical | Second sale cycle structurally available; combined margin not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `sell_spot`, `sell_forage`, `sell_product`, apiary harvest/sale.
- **Registration / availability predicate:** lots present; gates clear.
- **Handler:** lot consumption and cash posting.
- **Engine mutation:** inventory/cash/ledger persisted.
- **Scheduler / Night caller:** none (synchronous sales).
- **Persisted state / invariants:** unique lot ids; no cross-contamination.
- **Observation / alert:** typed codes and enabling tools.
- **Ledger / NAV / settlement:** one posting per lot; combined NAV.

## F19-02 (Medium) — forage budget advisory

`setForageBudget` writes a head-day budget read by `forageAlerts` and observations, but `manage_livestock action=feed` never checks it. An agent can feed beyond budget with no rejection/warning. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Positive path

Settle crop and livestock/honey lots through their proper tools; assert separate cash postings and correct NAV.

## Negative / guard path

Feed beyond the budget; currently no specific rejection or warning is raised (F19-02).

## Findings raised in this stage

- **F19-02 (Medium)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Historical stage analysis above is retained; no runtime probe was run.
