# Stage 8 — Settlement and evidence

The final question: does a fixed-seed 365-day year show traceability value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic? Cash settlement for the livestock sale itself is real; **traceability value is cosmetic** because nothing prices a complete chain on success, no chain-audit record reaches NAV, and the committed profitable baseline is a crop-only script that never exercises the persona's loop. The fixed-seed probe needed to measure the delta failed.

## What works

- Successful livestock sales post balanced entries and refresh cash from the ledger: cash debit, inventory credit, `livestock_sales` gain/loss, then `recordSaleReputation` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:643-685`; `src/farmbench/engine/ledger.ts#postLedgerEntry`). Grade/honey/shell quality multipliers reach `revenueCents` (`:224-254,643-695`). [[lat.md/events-markets#Markets and prices]]
- A residue failure posts a real 30,000c fine and standing hit (`registry-livestock-sales.ts:282-347`); `recordViolation` and `RESIDUE_TEST_FINE_CENTS` are live (`src/farmbench/engine/food-safety.ts:86`). Chain-audit records themselves are durable and invariant-checked (`src/farmbench/engine/state/invariants-advanced-systems.ts:224,1003`).
- The committed artifact `docs/reference/scripted-year-baseline.json:14-45` records a completed 365-day `scripted_farm_year` run: seed 1 opening NAV 21,166,000c → terminal 21,601,967c, `profitCents` 435967, `profitable:true`, `harvestedCropLots:1`. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- NAV is assembled from priced buckets with haircuts (`src/farmbench/engine/scoring.ts:93,394-405,463-484,589`), and `scoreFarmRun` scores opening vs terminal on the same fold (`:596-606`).

## What is broken or missing for an AI agent

- **No traceability bucket or premium in NAV.** Grepping `scoring.ts` finds no chain-audit, traceability or lineage input. `settledLotPrice` prices grade, settled value factor/quality index and counterparty score (`src/farmbench/engine/market-sale-paths.ts:110-189`), none of which is audit-derived. `chainAuditReport` is never passed to scoring. A complete lineage cannot move NAV.
- **No receivable effect either.** Forward collections are priced by `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` ([[lat.md/marketing-channels#Forward contracts and collections]]) with buyer-default haircuts; no traceability input exists there. Buyer standing on rejection is written to `marketSalePaths.counterpartyStanding['livestock_buyer']` (`registry-livestock-sales.ts:329-333`), but success uses a different counterparty (`reputation.ts#recordSaleReputation`, `processor`), so the persona's standing reward/punishment loop is not closed.
- **The profitable artifact cannot evidence the edge.** `docs/reference/scripted-year-baseline.json:4,22` names driver `scripted_farm_year` with `harvestedCropLots:1`; no chain audit, livestock product sale or residue test occurs in that script. Seed 1's +$4,359.67 is a crop-year result, not a traceability result.
- **Probe failure blocks direct evidence.** The one seed-1 dispatcher attempt emitted `run started` and then `Canonical JSON does not allow values of type undefined` (exit 1). No traced-vs-untraced cash, receivable, NAV or standing delta was observed; none is asserted here.
- **No scenario or V-gate for traceability.** The counterfactual/validity machinery (`src/farmbench/validity/counterfactual.ts#compareArchivedOutcomes`, [[lat.md/validity#Exploits, metamorphic, and counterfactual]]) has no traceability case, so a cosmetic mechanic can ship unflagged.

## How to fix

1. Add an engine-derived traceability credit to `settledLotPrice` (`market-sale-paths.ts:123-189`) from `chainAuditReport` completeness, and carry it into cash/receivables plus a named NAV bucket in `scoring.ts#scoreFarmRun`.
2. Unify buyer standing so a `livestock_buyer` rejection penalty is read by the channels that quote later sales (`src/farmbench/tools/registry/market-channels.ts:109-152`).
3. Add a `traceability_rejection` driver and regenerate `docs/reference/scripted-year-baseline.json` with a traced-vs-untraced cash/NAV delta; add a V-gate asserting the delta survives `compareArchivedOutcomes`.
4. Re-run the seed-1 dispatcher probe once the canonicalization crash is fixed and record the observed values rather than the current failure.

## Evidence

Source-verified: `registry-livestock-sales.ts:224-254,282-347,329-333,643-685`; `food-safety.ts:86`; `invariants-advanced-systems.ts:224,1003`; `scoring.ts:93,394-405,463-484,589-606`; `market-sale-paths.ts:110-189`; `reputation.ts#recordSaleReputation:154-161`; `market-channels.ts:109-152`; `docs/reference/scripted-year-baseline.json:4,14-45`. Probe failed as recorded in the folder README.
