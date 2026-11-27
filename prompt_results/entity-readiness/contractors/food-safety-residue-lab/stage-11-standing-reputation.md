# Stage 11 — Standing and reputation

**Stage verdict: Partially functional.** A raw livestock residue rejection lowers `counterpartyStanding['livestock_buyer']` by 10, which widens the live auction bid spread; apiary residue violations feed buyer-standing bands. No residue success improves standing, and there is no lab-relationship standing distinct from the generic buyer standing.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Residue failure moves buyer standing | source-verified | `registry-livestock-sales.ts:510-514` (`livestock_buyer: max(0, standing-10)`), apiary `residueViolations` in `registry-apiary-harvest.ts:278-300` | PASS |
| Claimed effect has a live caller | source-verified | `auctionSpreadFractionForState` (`livestock-processing.ts:186-198`) → `auctionBidsForState` (`:756-770`) → `registry-livestock-depth.ts:360` → `getBuyerStanding` (`buyer-standing.ts:42-81`) | PASS |
| Failed test does not silently improve standing | source-verified | decrement only (`registry-livestock-sales.ts:512`); apiary standing monotone for residue (`registry-livestock-bees-actions.ts:559-563`) | PASS |
| Lab relationship has its own standing band | source-verified | no residue-lab-specific standing field; only generic counterparty/apiary standing | PARTIAL |
| Standing neutral where not wired | source-verified | traceability/honey-gate success does not raise standing (`community.ts:214-249`, `food-safety.ts`) | PASS |

## Full trace

- **Public tool/action + exact schema.** `sell_product`, `manage_bees action:treat/standing`, `get_community`, `get_apiary_quality`, `appeal_contract_default` (standing recovery). Generated schemas; no caller `standing`/`score` for residue.
- **Registration / availability predicate.** `communityToolEntries` (`registry.ts:182`), apiary entries (`:183`), livestock sales (via livestock group `:179`).
- **Handler.** Residue standing hit (`registry-livestock-sales.ts:463-528`); apiary forced-treatment standing (`registry-livestock-bees-actions.ts:554-594`); `buyerStanding` derivation (`apiary-quality.ts`).
- **Engine mutation.** `extendedSystems.marketSalePaths.counterpartyStanding` (`state/types.ts:290`); apiary `buyerStanding` (`bees.ts:190`).
- **Scheduler/Night caller.** None residue-specific; standing read at sale time.
- **Persisted state + invariants.** Apiary standing score/band bounds checked (`invariants-livestock.ts:355-377`); no invariant on `counterpartyStanding['livestock_buyer']`.
- **Observation/alert.** `get_community`/`observe-views.ts:732,807` expose standing; `get_apiary_quality` exposes honey buyer band/premium (`observe-views.ts:715-717`).
- **Ledger/NAV settlement.** Standing changes price via auction spread (`livestock-processing.ts:765`) and buyer multipliers (`buyer-standing.ts:70-72`); no direct ledger leg.
- **Evidence class:** all **source-verified**; no runtime probe.

## Findings

- No Critical/High finding unique to this stage; standing effect is **live** (unlike many advisory seams). FSL-03 amplifies repeated standing hits on repeated failed sales.
