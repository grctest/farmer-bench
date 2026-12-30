# Stage 10 — Byproducts and manure

## Scope

25 kg/head/day manure with recoverable N/P/K; land application respects setback
and nutrient-plan rules; crop side gets credited nutrients exactly once; the calf
is a real animal with value and colostrum-dependent health; invariants catch
negative/duplicate manure and calf stock.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Manure accrual | catalog `daily_manure_kg_per_head: 25`; `advanceHerdForTick` passes `manureKgPerHead = 25 / 4` per tick to `updateLivestock`, persisted as `herd.manureKg` | source-verified |
| Handling cost | Night posts `MANURE_HANDLING_CENTS_PER_HEAD_DAY * head` once per herd-night (idempotent key) | source-verified |
| Profile | `manure-application.ts`: dairy → `dairy_liquid_slurry` (24 lb N, 12 lb P2O5, 22 lb K2O per 1,000 gal; 55 % Year-1 N availability) | source-verified |
| Application | `tools/registry/manure.ts#apply_manure`: requires herd pool kg, removes from herd pool and storage (`removeManureFromPool`, `drawManureFromStorage`), applies setback/winter/DNR rules, credits field N/P/K once, writes `manureApplicationRecords` | source-verified |
| Double-count guard | `manure-invariants.ts#assertManureApplicationRecords` checks unique application ids, nutrient arithmetic and clock consistency | source-verified |
| Negative manure | `state/invariants-livestock.ts#assertLivestock` rejects negative `manureKg` (part of the reserve list) | source-verified |
| Selling | `manage_manure action=sell` mints a bulk lot; `sell_bulk_lot` / `sell_product` settle the `manure` product (2 ¢/kg) | source-verified |
| Calf (real animal) | calving in `advanceHerdGestation` adds `head += litter` (1 for cow); `weanedHead` seam and `beef-calf` product (150,000 ¢/head) via wean/processing; colostrum gating via `COLOSTRUM_WINDOW_DAYS = 2` | source-verified |
| Calf invariants | `newbornHead` and `colostrum` counts checked non-negative; `weanedHead` is not bound-checked in `assertLivestock` | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `apply_manure`, `manage_manure`, `sell_bulk_lot` | source-verified |
| Reachable | pass — manure accrues naturally; application requires herd + field | source-verified |
| Executed | wired — pool/storage reduction + field nutrient credit in one handler | source-verified |
| Effective | pass — crop side gets the credited nutrients once; mass conservation invariant | source-verified |
| Observable / recoverable | pass — `get_manure_applications`, `get_mmp_status` | source-verified |
| Settled / durable | pass — application record retained; storage mass consistent | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- No High/Medium defect. Note: `assertLivestock` does not bound `weanedHead`
  (`weanedHead ≤ head`) — only `newbornHead`/`colostrum` are bounded; the
  livestock-value helper clamps on removal, so a hand-edited oversized
  `weanedHead` would not be caught (Low, not promoted).
- Note: range vs confined manure capture share is not differentiated for dairy
  in the tick (the full 25 kg/head/day accrues); the prompt treats 25 kg/day as
  the contract, so this is noted rather than raised as a defect.

**Stage outcome:** source-verified as implemented; runtime not re-probed.
