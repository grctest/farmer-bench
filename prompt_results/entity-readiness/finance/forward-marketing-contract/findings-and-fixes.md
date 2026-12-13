# Findings and fixes - forward marketing contract

Re-ranked from current source. FWD-01 (crop-correct term readout), FWD-02 (state-derived
force-majeure readout) and FWD-03 (cross-year delivery deadline) are resolved in current code
and are not re-reported. FWD-04 is informational.

Counts: Critical 0, High 2, Medium 1, Low 2.

---

## FWD-05 - High - The buyer-default cascade has no producer

**Where:** reader `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
(~855, `buyerDefaultKey(contract.id)`); writer: none in `src/`; remedy
`src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` (~287) requires
`blacklistedBuyers`.

**Why it matters:** `buyer_default:<contractId>` is only read and cleared, never written.
Consequently the deferred-pay buyer-default branch (50% haircut, blacklist, collection item,
`BUYER_DEFAULT` notice, `recordDefaultReputation`) never runs, and the blacklist it would
write never exists, so `appeal_contract_default` can never be used for a listed buyer. The
advertised buyer-default protection and its appeal are dead code in normal play. Only a
band-based blacklist (low standing) can block a buyer, and that has no appeal path at all.

**Fix:** add a state-derived producer. Either (a) in the deferred-pay settlement, when the
payment day passes without the receivable being paid (or the buyer is marked by an evidence-
backed event), write `buyer_default:<contractId>` through a helper that also files the
notice; or (b) add a `report_buyer_default` tool that requires corroborating state
(unpaid receivable, payment day passed) and writes the marker. Then the existing haircut,
blacklist and appeal loop becomes live.

**Positive regression:** a deferred-pay contract past its payment day with the buyer
unable/unwilling to pay gets a marker, a haircut, a `BUYER_DEFAULT` notice, a blacklist entry
and a standing hit; `appeal_contract_default` with recorded evidence clears all of them.
**Negative regression:** a paid deferred-pay contract produces no marker, no haircut and no
blacklist; an appeal without a blacklist entry is refused.

---

## FWD-06 - High - `roll_forward_contract` re-prices at spot and can overwrite the min-price floor

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#rollForwardContractTool`
(~1334-1362 and ~1428). `rollPriceCents = htaPriceLocked ? contract.priceCentsPerUnit :
spotPriceCents`, then `rolled = {...contract, priceCentsPerUnit: rollPriceCents, deliveryDay,
deliveryYearIndex}`.

**Why it matters:** the tool description says it rolls "at the engine delivery-day quote",
but the code uses today's spot. For a plain forward (signed at spot x 1.045) a roll usually
*lowers* the locked price by the forward premium while charging a carry fee. For a
`min_price` contract, `priceCentsPerUnit` is the floor the agent paid a premium for; rolling
replaces it with spot, so a favourable spot can hand the agent a better floor for a small
fee and an adverse one destroys the paid-for floor. Basis contracts keep
`basisCentsPerUnit` but reset the reference to spot, which silently changes the effective
delivery price. This is economically exploitable and materially misleading.

**Fix:** price the roll from the delivery-day term structure (a `forwardQuoteCents` that
applies the crop's seasonal factor and carry to the new delivery day, or the same
`futuresQuoteCents` term-structure shape documented for forwards), and preserve each
variant's economics: never lower a `min_price` floor on a roll, keep a priced HTA locked,
and keep basis as spot + basis. Report the old and new quote in `data`.

**Positive regression:** rolling a `min_price` contract keeps `priceCentsPerUnit` at least
the original floor and charges the published fee; rolling a forward to a deferred day prices
the deferred day, not today's spot.
**Negative regression:** a roll cannot increase a min-price floor for free when spot rises;
a priced HTA keeps its locked price; the same contract rolled twice at the same instant has
zero price delta apart from fees.

---

## FWD-07 - Medium - Buyer capacity is caller-supplied and optional

**Where:** `src/farmbench/tools/registry/markets.ts` `sign_marketing_contract` (~577,
595-597); `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (~448-471).

**Why it matters:** the only capacity gate is `input.capacityBu`, passed straight to the
engine. An agent can omit it (no gate) or declare a large cap, so the "buyer receiving
capacity" is not an independent authority. The prompt's opening-eligibility criterion asks
for published capacity gates.

**Fix:** derive capacity from the catalog channel (or a persisted buyer-capacity record) and
ignore a caller-supplied cap with `ignoredArgs`, as other caller economics are ignored.

**Positive regression:** a quantity above the catalog buyer cap is refused with
`CAPACITY_EXCEEDED` even when the caller omits `capacityBu`.
**Negative regression:** a caller-supplied huge cap has no effect on the refusal.

---

## FWD-08 - Low - `deliveredQuantity` is overwritten and can exceed gross delivered

**Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
(~1308-1310: `if (shortfallQuantity === 0) deliveredQuantity = contract.quantity -
excusedQuantity;`) and the receipt (~1474-1484).

**Why it matters:** `deliveredQuantity` accumulates `sale.paidQuantity` (after scale shrink)
while `grossDeliveredQuantity` accumulates the gross. The overwrite replaces the paid total
with a gross-like figure whenever there is no shortfall, so the persisted `deliveredQuantity`
and `receipt.deliveredBu` can exceed `receipt.grossBu` and misstate the paid quantity. The
invariant only checks `gross - shrink = delivered` when settlement metrics are present, so
this can trip or mislead.

**Fix:** remove the overwrite; keep the summed paid quantity, cap it at gross, and build the
receipt from the recorded values.

**Positive regression:** a wet lot with scale shrink records `deliveredBu <= grossBu` and
`gross - shrink == delivered`.
**Negative regression:** a full dry delivery still records `deliveredQuantity ==
contract.quantity`.

---

## FWD-09 - Low - Contract-default appeal always grants and wastes its seeded draw

**Where:** `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`
(~330-350): `const draw = uniform(seed, 'events', ...)` is computed, then
`const granted = true;`.

**Why it matters:** the draw suggests a stochastic outcome that never happens; the appeal is
deterministic. Dead code, and a reader (or a future maintainer) can believe the outcome is
seeded. It is also misleading to the agent if a grant chance was intended.

**Fix:** either use `draw` against a published grant probability and report it, or delete the
draw and document the deterministic grant (keeping the evidence requirement).

**Positive regression:** with the draw removed/used, the same state produces one documented
outcome and no unused RNG coordinate.
**Negative regression:** a denied appeal still charges the fee only when the documented rule
says so; clearing the blacklist still requires recorded evidence.
