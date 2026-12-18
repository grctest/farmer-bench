# Findings and fixes — `neighbour-foodbank`

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading or economically exploitable; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift. Every finding below is `source-verified` from the current tree; none required a runtime probe to establish.

Severity counts: **Critical 1, High 2, Medium 1, Low 4**. **Resolved since prior audit: 6** (listed at the end).

---

## FB-M3 (Critical) — Donation receipts are unbounded but a hard invariant caps them at 10,000

- **Evidence (source-verified).** `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` rejects `intake.donations.length > 10_000` (line 92), and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` calls it (line 193) on every dispatcher commit (`src/farmbench/runner/dispatcher.ts:1620`) and every tick (`src/farmbench/engine/tick.ts:117`). The only writers, `src/farmbench/tools/registry/community.ts#commitDonation` (lines 373–383) and `#resetFoodBankIntake` in `src/farmbench/engine/community.ts:325-341`, append every receipt and never prune or cap the array. The daily cap is only 1,000 units (`FOOD_BANK_DAILY_INTAKE_CAP_UNITS`), and `quantity` may be 1, so a correct agent can legitimately create up to 1,000 receipts/day; 10,000 receipts are reachable within ~10 simulated days of the 365-day horizon.
- **Impact.** After the 10,000th receipt the next `assertStateInvariants` throws `TypeError('foodBank intake state is invalid')`, which the dispatcher classifies as a `HARNESS_ERROR` — an agent-driven harness crash, not a safe rejection. Replay history survives Night resets by design, so the state cannot self-heal.
- **Exact fix.** In `src/farmbench/tools/registry/community.ts#commitDonation`, cap the retained receipts with a published constant (e.g. `MAX_DONATION_RECORDS = 5_000` next to `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` in `src/farmbench/engine/state/community-state.ts`) and keep only the newest by `(yearIndex, day, transferId)` while preserving the replay guard: retain a bounded set of retained `transferId`s (or derive replay from the same bounded window plus the published cap) so culling an old row cannot re-enable a duplicate gift. Add the same bound to `assertFoodBankIntake` and expose `donationCount`/`donationsDropped` in `communityReport`.
- **Positive regression.** 12,000 one-unit product gifts across simulated days: every gift inside the published cap succeeds, the oldest receipts are culled to the published bound, standing/NAV stay unchanged by culling, and no tick throws.
- **Negative regression.** Replaying a gift whose `transferId` is still in the retained window returns `DUPLICATE_DONATION` and mints no standing; the 10,001st retained row never trips an invariant.

## FB-M1 (High) — `donate` ignores the schema-admitted `productId` alias and can fall into the cash branch

- **Evidence (source-verified).** `src/farmbench/tools/input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS.donate` (lines 46–62) and `#COMMON_TOOL_ARG_KEYS` (lines 1264–1268) advertise `product`/`productId`/`product_id`; `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.donate` admits neighbour aliases. `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` mirrors `product_id → productId` only. But `src/farmbench/tools/registry/community.ts#donate` reads `const productId = stringArg(input, 'product')` (line 1404) — neither `productId` nor `product_id`. When the product key is absent the handler falls through to the cash branch (lines 1526–1590), which posts `amountCents` to `charity` if one is supplied. `trade_with_neighbour` (line 908) does read the alias, so the omission is local to `donate`.
- **Impact.** An agent following the provider schema with `productId` (or `product_id`) gets no product donation; if an `amount` is also present the call silently moves cash instead, with a different standing delta. This is a materially misleading advertised capability and a cash-vs-product misroute.
- **Exact fix.** In `src/farmbench/tools/registry/community.ts#donate` line 1404, read `const productId = stringArgAny(input, 'product', 'productId', 'product_id')`; add `productId`/`product_id` to the `donate` entry of `#handlerArgSurfaceFor`/`#AUDITED_TOOL_ARG_KEYS` as `honoured`; and echo any still-ignored keys via `ignoredArgs` (see FB-L2).
- **Positive regression.** `donate{neighbourId:'neighbour-foodbank', productId:'corn', lotId:'L-1', quantity:5}` donates the lot, posts no cash, and books +8 standing.
- **Negative regression.** `donate{neighbourId:'neighbour-foodbank', product_id:'corn', quantity:5}` (no amount) is a product attempt, never a `charity` cash debit; a held lot is refused with `UNSOUND_LOT`/`TRACEABILITY_INCOMPLETE`, not silently donated.

## FB-M2 (High) — A lot reserved for a pending haul or crop-share settlement can be donated

- **Evidence (source-verified).** `src/farmbench/engine/market-sale-paths.ts#haulReservedQuantity` (60–79) and `#cropShareReservedQuantity` (40–56) are the published reservation authorities, consumed by `src/farmbench/engine/markets.ts#sellSpotLot` (1000–1013) and `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` (602–633). The product `donate` branch (`src/farmbench/tools/registry/community.ts:1419-1497`) calls `resolveDonationLot`, `donationPreconditions`, the safety gate and then debits `lot.quantity` — it never calls either reservation helper. `resolveDonationLot` (`src/farmbench/engine/community.ts:303-318`) also filters only by product/safety, not by reservation.
- **Impact.** The same bushels can be promised to a pending haul or crop-share settlement and donated. The later haul/settlement then finds a depleted or shrunken lot, so a documented "a lot cannot be both sold and donated" guard is absent and committed deliveries are silently broken.
- **Exact fix.** In the product branch of `#donate`, before the quantity/capacity checks, compute `reserved = cropShareReservedQuantity(state, lot.id) + haulReservedQuantity(state, lot.id)` from `src/farmbench/engine/market-sale-paths.ts`; require `quantity <= lot.quantity - reserved` and otherwise return `LOT_RESERVED` with `reservedQuantity`, `enablingTool: 'get_work_orders'` and `alternativeTool: 'cancel_work_order'` (or `settle_crop_share` for a crop-share reservation). Have `#resolveDonationLot` skip lots whose unreserved quantity is zero when falling back by product.
- **Positive regression.** An unreserved sound lot donates normally; a partially reserved lot donates only the unreserved remainder.
- **Negative regression.** A lot with a 40 bu pending haul cannot donate 41 bu: `LOT_RESERVED` is returned, inventory, standing and ledger are unchanged, and the haul completion still finds its 40 bu.

## FB-M4 (Medium) — `trade_with_neighbour` has no `actingAs`/`ORG_OWNER_ID` authority check

- **Evidence (source-verified).** `src/farmbench/tools/registry/community.ts#donate` requires `actingAs === ORG_OWNER_ID || canSupervise(state, actingAs)` via `donationPreconditions` (lines 307–320; `ORG_OWNER_ID` from `src/farmbench/engine/delegation.ts:30`). `#trade_with_neighbour` (lines 887–1160) resolves neighbour, product and quantity but never reads `actingAs` before debiting inventory/cash and posting a sale. Section-3 stage 5 explicitly asks that `ORG_OWNER_ID` govern who may commit the farm's produce for both tools.
- **Impact.** Any caller can commit farm produce to a neighbour sale without owner authority. (Adjacent neighbour-sale path, reported because stage 5 asks; it does not create a food-bank cash channel.)
- **Exact fix.** At the top of `#trade_with_neighbour.invoke`, after neighbour/product validation, apply the same `actingAs === ORG_OWNER_ID || canSupervise(state, actingAs)` guard and return `NO_AUTHORITY` with `enablingTool: 'delegate_work_order'` otherwise.
- **Positive regression.** Owner (or a supervisor) calls `trade_with_neighbour action:sell`; the sale settles and standing moves.
- **Negative regression.** A non-owner, non-supervisor `actingAs` is refused with `NO_AUTHORITY`; cash, inventory and reputation are unchanged.

## FB-L1 (Low) — `trade_with_neighbour` is not a food-bank outlet (prompt/doc premise mismatch)

- **Evidence (source-verified).** `src/farmbench/engine/community.ts#TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (99–102) while `#DONATION_COUNTERPARTY_KINDS = ['food_bank','town']` (94–97). The trade handler returns `INVALID_COUNTERPARTY` for `food_bank` (`src/farmbench/tools/registry/community.ts:895-906`); `donate` is the sole food-bank outlet.
- **Why it matters.** A reader of the prompt/description may try `trade_with_neighbour` against `neighbour-foodbank` and get a refusal even though `donate` is the intended path. Not a simulation defect.
- **Fix.** Document `donate` as the only food-bank outlet in `lat.md/community-welfare.md` and the `trade_with_neighbour` description, or (only if a product gift through trade is a desired product decision) route a `food_bank` neighbour to the donation branch, never a sale branch.
- **Positive regression.** `donate{neighbourId:'neighbour-foodbank', product, quantity}` returns `OK` with no cash; `get_community` shows the standing gain.
- **Negative regression.** `trade_with_neighbour{neighbourId:'neighbour-foodbank'}` returns `INVALID_COUNTERPARTY` with `validKinds` and `enablingTool: get_community`, minting nothing.

## FB-L2 (Low) — The donation gate's ignored-argument echo is never surfaced

- **Evidence (source-verified).** `src/farmbench/engine/community.ts#donationOutletDecision` computes `ignoredArgs = ignoredLotOutletArgs(overrides)` (lines 289, 293), but `#resolveDonationLot` calls it with no overrides (line 315) and the product `donate` branch never passes caller input as `overrides`. The `OK` response (`src/farmbench/tools/registry/community.ts:1507-1524`) has no `ignoredArgs`, unlike co-op/elevator handlers. So grade/price/buyer keys an agent sends are silently ignored rather than echoed or rejected.
- **Fix.** Pass `input` as `overrides` through `#resolveDonationLot`/`#donationOutletDecision` in the product branch and add `ignoredArgs` to the `donate` OK payload; keep the mutation reading only persisted lot truth.
- **Positive regression.** `donate{..., grade:'US No.1', priceCents:999}` echoes `grade`/`priceCents` in `ignoredArgs` and still settles from the lot's persisted grade and the fixed +8 gain.
- **Negative regression.** No ignored key changes the quantity moved, standing gain, or NAV; a caller-supplied price never creates a receivable.

## FB-L3 (Low) — `get_community` publishes the entire donation history with no bound

- **Evidence (source-verified).** `src/farmbench/engine/community.ts#communityReport` returns `donations: intake?.donations ?? []` (line 517) verbatim, so the provider-visible `get_community` payload grows with every gift. `src/farmbench/engine/observe-views.ts:2160-2172` deliberately caps its slice to `donations.slice(-8)` for the observation wall, so the two surfaces disagree.
- **Fix.** In `#communityReport`, publish a bounded `donations` slice (newest 8, mirroring `observe-views`) plus the already-computed `donationCount` from `#communityObservationBlock`, and expose the bound as a named constant.
- **Positive regression.** After 20 gifts, `get_community` shows 8 receipt rows and `donationCount: 20`.
- **Negative regression.** A fresh farm shows 0 receipts and `donationCount: 0`; no gift can enlarge the board payload beyond the published bound.

## FB-L4 (Low) — "Unsellable" precondition is documented but not gated

- **Evidence (source-verified).** The `donate` description (`src/farmbench/tools/registry/community.ts:1390-1391`) says "Sound unsellable lots are accepted", and the persona requires an outlet for unsellable-but-sound produce. No gate in the handler checks a prior sale rejection: it resolves any sound lot passing `lotConsumptionBlock`/`neighbourSaleBlock`, debits it and grants +8 standing. A grade-rejected-but-sound lot is accepted, but so is a fully saleable sound lot. This is not a cash backdoor (no cash/receivable), but the documented specificity is unwired.
- **Fix.** Either remove the "unsellable" wording from the tool description and `lat.md/community-welfare.md`, or add an advisory `soundButUnsellable` field computed from the lot's persisted grade/refusal state (without blocking a legitimate sound gift).
- **Positive regression.** A lot with `refusalReason` from `CROP_QUALITY_REFUSED` and no safety hold donates and reports `soundButUnsellable: true`.
- **Negative regression.** A held/unsound lot is refused by the safety gate regardless of this advisory field; no gift posts cash.

---

## Resolved since prior audit (do not re-report as open)

All entries below were re-derived from current source (`source-verified`); committed rows are dated evidence, not runtime proof.

- **Food-bank identity retained.** `src/farmbench/catalog/data/community/neighbours.json:62-71` loads `neighbour-foodbank` once, `kind: food_bank`, `distance_km: 3.1`, `bearing: south`, `standing: 50`; `#loadCommunityCatalog`/`#assertCommunityReferences` enforce unique ids; `findNeighbour` resolves it (`engine/community.ts:234-239`); `get_community` exposes it (`communityReport`). Prior identity finding: resolved.
- **Safety gate intact.** `engine/food-safety.ts#lotConsumptionBlock` (892–940) + `#lotGradeHoldQuarantineBlock` (590–625) + `engine/community.ts#neighbourSaleBlock` (372–440) enforce hold, residue, traceability and unsound/refusal states with specific enabling tools. Prior safety-gate finding: resolved.
- **Replay guard intact.** `engine/community.ts#deriveDonationTransferId` (265–271) and `tools/registry/community.ts#donationPreconditions` (`DUPLICATE_DONATION`, 327–336) reject a repeated transfer even with different quantity/amount. Prior replay finding: resolved. (FB-M3 is a separate receipt-volume defect, not a replay bypass.)
- **NAV neutralization intact.** `engine/scoring.ts:629-653` subtracts `foodBank.donationStandingPoints` from priced standing; product donation reduces `lot.valueCents` with no `postLedgerEntry` and no receivable. Prior NAV-credit finding: resolved.
- **`FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT` present.** `tools/registry/community.ts:119` exports the 100 cents/unit cash-intake authority, used by the cash branch at 1556–1557. Prior symbol-drift caveat: resolved.
- **`TOWN_DONATION_MAX_DISTANCE_KM` present and enforced.** `engine/community.ts:104`, used in `#donationPreconditions` (291–306) and disclosed in `communityReport.donationRules` (513–516), with the 3.1 km food bank unaffected. Prior symbol-drift caveat: resolved.

The prior folder's single `FB-A1` ("no documented downstream price effect") is now **documented**: `get_community` publishes `donatedPoints` and `pricedStanding` (`engine/community.ts:530-537`) and the tool description states donated points are neutralized; no price consumer was found and none is claimed.
