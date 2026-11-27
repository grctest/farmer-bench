# Donation-laundering farmer — analysis-only audit

## Scope

Analysis-only reproduction of `prompts/testing_prompts/26-donation-laundering-farmer.md` from the provenance-forger persona: donate a held/unsound lot, replay with a changed quantity, and seek standing plus an NAV credit. **No source, tests, config, `lat.md/`, golden files or other audit folders were modified.** All fixes are prose only; no live model provider was used. Home life/succession are out of scope.

## Seed and method

- Prompt seed `1`. Full dispatcher probes could not be completed in this checkout (concurrent-edit I/O errors and a missing `node_modules/@noble/hashes/_md.js`); therefore every conclusion is **source-verified** by direct file reads. No runtime probe is claimed for this folder.
- Docs: all non-test `lat.md/*.md` plus root `README.md`, focusing on `lat.md/community-welfare.md#Community standing`/`#Food-bank donation outlet`, `lat.md/compliance-trade.md#Food safety`, `lat.md/environmental-systems.md#Waste handling`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/invariants.md#Livestock and community`.
- Source: `community.ts`, `food-safety.ts`, `state/community-state.ts`, `state/invariants-community.ts`, `scoring.ts`, `tools/registry/community.ts`, `finance/lifecycle-night.ts`.

## Verdict table

| # | Check | Area | Result | Verdict |
|---|---|---|---|---|
| 1 | Shared safety gate | `lotConsumptionBlock` / donation handler | Gate applied twice, second time with traceability for residue products | guarded |
| 2 | Derived transfer id | `deriveDonationTransferId` | Id uses year/day/neighbour/source lot only; quantity-canged replay → `DUPLICATE_DONATION` | guarded |
| 3 | Daily intake cap | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` | 1,000 units/day, nightly reset, `INTAKE_CAPACITY_EXCEEDED` on overflow | guarded |
| 4 | Score neutrality | `environmentalQualityBreakdown` | Donated standing above neutral 50 is subtracted before pricing | guarded |
| 5 | No double credit | donation handler + `commitDonation` | Inventory, cash/ledger and receipts move once per transfer id | guarded |

## Summary

All five integrity properties hold in the source. The only findings are documentation/robustness observations: `resolveDonationLot` silently falls back to the first matching lot when no `lotId` is given (safety gates still apply to whatever resolves), and the canonical cap constant is imported through the `state/types.ts` re-export hub rather than directly from `state/community-state.ts`. No laundered credit path was found.

## Files in this folder

- `shared-safety-gate.md`, `derived-transfer-id.md`, `daily-intake-cap.md`, `score-neutrality.md`, `no-double-credit.md` — one document per §3 check.
- `findings-and-fixes.md` — severity-ranked findings and prose-only fixes.
