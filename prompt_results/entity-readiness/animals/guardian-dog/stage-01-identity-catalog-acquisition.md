# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `guardian_dog`/`Guardian dog`, 40000¢/head, `0-4 working dogs`, `products: []`, 0.5 kg feed, 4 L water, 0.5 kg manure | `src/farmbench/catalog/data/animals/animals.json:132-149` | source-verified |
| Working-animal cap 4 single-sourced | `src/farmbench/engine/livestock-constants.ts:10`, `:58` | source-verified |
| Buy cap 4 with distinct rejection code | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1323`, `:1472-1485` | source-verified |
| `dog` canonicalizes to `guardian_dog` | `registry-livestock-sales.ts:1392-1393` | source-verified |
| Provider-visible `buy_livestock` | `src/farmbench/tools/livestock/livestock.ts:99` | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_livestock` with `species:'guardian_dog'` (or `dog`), `head`, `housing`; no caller cap override.
- **Registration / availability.** Single livestock-domain entry; buy callable from empty farm.
- **Handler.** `buyLivestock` (`:1403`) resolves catalog price 40000, enforces `WORKING_DOG_CAP=4` before state/ledger, posts balanced ledger, creates stable herd + prem ids; fifth dog returns `WORKING_DOG_LIMIT_EXCEEDED`.
- **Engine mutation.** Herd record is a real livestock row with `speciesId='guardian_dog'`; predation seam is optional and added by `registerPredation` (`predation.ts:229`).
- **Night caller.** `advancePredationNight` (`predation.ts:595`) runs on opted-in herds.
- **State + invariants.** Herd count/health/yard siting; invariants bound head/reserves.
- **Observation / alert.** Herd status publishes dog count; `speciesChoreAlerts` publishes yard/work gaps (`species-husbandry.ts:473-479`).
- **Ledger / NAV.** 40000¢/head posted as a livestock asset debit, cash credit; NAV includes herd value (cost carried by the farm, never as revenue).
- **Exact source symbols.** `WORKING_DOG_CAP` `livestock-constants.ts:10`; `HERD_CAPACITY_CAPS` `registry-livestock-sales.ts:1315`; `registerPredation` `predation.ts:229`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Cost is a one-time capital/livestock debit; no product/receivable path exists (stages 8–9).
- Working-animal classification is a persisted `speciesId` read by `assignedGuardianReduction`/`assignGuardian`, not a description. Pass.
