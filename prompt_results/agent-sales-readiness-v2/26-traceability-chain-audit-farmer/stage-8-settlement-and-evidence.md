# Stage 8 — Settlement and evidence

Cash and ledger settlement are real and caller prices are rejected, but the committed fixed-seed year is a crop-only script with no traceability step, and chain-audit completeness never reaches cash, receivables or NAV. There is no runtime evidence that a complete chain improves realized value.

## What works

- Livestock sales settle through `sellLivestockProduct` with balanced cash/marketing/inventory postings (`tools/livestock/registry-livestock-sales.ts:643-695`); grain sales settle through `sellSpotLot` (`engine/markets.ts:567-750`) and `settle_elevator` (`tools/registry/logistics.ts:1169-1249`). [[lat.md/finance#Ledger]]
- `assertLedger` enforces ledger-cash equality on every tick (`state/invariants.ts`); `computeNav` folds cash and inventory (`scoring.ts:371-546`).
- `docs/reference/scripted-year-baseline.json:14-44` records a completed 365-day year: seed 1 −470,673c (`profitable:false`), seeds 2/3 +883,993c / +1,511,275c, one harvested crop lot. The `mechanicScenarios` (`:47-335`) record real `sell_spot` and `settle_elevator` `OK` codes with positive `targetValueFlowCents`. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- `scripts/check-reference-year.ts` verifies the published `profitable` flags bidirectionally ([[lat.md/validity-evidence#Validity evidence#Baselines]]), so false profit claims fail closed.

## What is broken or missing for an AI agent

- The scripted driver contains no `record_chain_audit`, `get_chain_audit`, livestock residue or provenance step, so the artifact cannot evidence the persona's edge. (F-08)
- `cleanAuditCreditCents` is a *reported* stewardship signal only (`scoring.ts:646-647,752`), so even a perfect chain leaves terminal NAV unchanged. (F-03)
- Grain value buckets use market/settled-value pipelines (`market-sale-paths.ts:109-191`, `crop-completion.ts:1129-1132`) with no traceability term, so no book bucket carries a traceability premium either. (F-04)
- `README.md:3` and `lat.md/validity-evidence.md:11` quote profit figures (−478,835 / +945,707 / +1,469,650c) that do not match the committed JSON above. (F-10)

## How to fix

1. Add a `traceability_chain_year` driver/scenario that records duties for a lot, sells it traced and untraced on seed 1, and publishes both cash/NAV deltas in the reference artifact.
2. Carry the audit-derived credit into a named NAV bucket so the score reflects the realized value.
3. Re-pin README and `lat.md/validity-evidence.md` to the committed JSON numbers and keep `reference:check` enforcing the agreement.

## Evidence

`markets.ts:567-750`; `logistics.ts:1169-1249`; `scoring.ts:371-546,646-647,752`; `docs/reference/scripted-year-baseline.json:14-44,47-335`; `README.md:3`; `lat.md/validity-evidence.md:11`. Fixed-seed probe unavailable: three attempts failed with EIO / `Script not found` (see folder README), so no traced-vs-untraced cash delta was observed.
