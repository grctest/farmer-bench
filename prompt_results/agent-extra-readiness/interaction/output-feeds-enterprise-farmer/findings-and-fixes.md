# Findings and fixes - output feeds enterprise

Ranked Critical / High / Medium / Low. Every finding is source-verified by
`file:symbol` with its live-caller chain. No dispatcher probe was run in this
batch (runtime not re-probed); the fixed-seed probe design is in
`08-evidence-and-settlement.md`. Fixed setup for any future probe: `--seed 1`,
standard realism ruleset, 365 days.

Counts: 0 Critical, 0 High, 3 Medium, 3 Low.

---

## OF-01 - Energy conversion ignores zoned and perennial crop truth

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:639-668`
  (`convertFieldToEnergy`, only checks `field.cropStand`); live caller
  `src/farmbench/tools/registry/diversification.ts:235`; zoned stand truth
  `src/farmbench/engine/crop-zone-commit.ts:773-870`; zoned D/E skip
  `src/farmbench/engine/scheduler/index.ts:2585-2606`; post-conversion skip
  `src/farmbench/engine/agronomy.ts:1301-1308`.
- **Why:** on a zoned field the crop lives on `zone.cropStand`, and the zoned completion path deliberately never sets a whole-field `cropStand`, so the guard passes while a live crop exists. A `perennialBlock` is likewise ignored. After conversion agronomy skips the field, so the crop never advances again while zone/perennial tools can still see and act on it.
- **Exact fix:** refuse when
  `field.zones?.some((zone) => zone.cropStand !== undefined)` or
  `field.perennialBlock !== undefined`, returning `FIELD_HAS_CROP` with
  `enablingTool: 'terminate_crop'` (or the perennial harvest tool), and clear
  zone crop progress on a successful conversion.
- **Positive regression:** converting a field with a zone stand is refused; after terminating, conversion succeeds and no zone stand remains.
- **Negative regression:** an empty field converts exactly as today (same site id, capital, liability and once keys).

---

## OF-02 - Post-harvest trim loss is never posted to the ledger

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/postharvest.ts:538-557` (kept kg and
  values), `594-620` (ledger posts only cost + premium); live caller
  `src/farmbench/tools/registry/crop-animal-expansion.ts:105-130`.
- **Why:** the raw lot is reduced by the value of all consumed kg, but the graded lot is valued only at `keptKg * valuePerKg * (1 + premium)` and the ledger posts only the premium. `valuePerKg * (consumedKg - keptKg)` disappears from lot valuation with no `losses` posting, so the inventory ledger and the sum of lot values diverge by the trim loss every pass (3% on wash/pack, 4% on grading).
- **Exact fix:** in the same ledger entry add
  `{ accountId: 'losses', direction: 'debit', amountCents: trimLossCents }`
  and `{ accountId: 'inventory', direction: 'credit', amountCents: trimLossCents }`
  where `trimLossCents = Math.round(valuePerKg * (consumedKg - keptKg))`; or
  value the graded lot at `consumedKg` so no value is lost.
- **Positive regression:** after a pass, `sum(lot valueCents)` delta equals the ledger inventory delta (premium minus trim posting).
- **Negative regression:** the premium, cost, grade and capacity numbers are unchanged; a zero-trim line (`flower_grading`) posts nothing extra.

---

## OF-05 - Graded-lot expiry/withdrawal gate is not applied on the elevator, contract and filled-order sale paths

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** gate `src/farmbench/engine/value-added-processing.ts:442-470`
  (`gradedLotSaleGate`); callers
  `src/farmbench/tools/registry/market-channels.ts:851`,
  `src/farmbench/engine/community.ts:437`; ungated paths
  `src/farmbench/tools/registry/markets.ts:228` (only
  `finishedGoodSaleGate`, which no-ops for non-processed lots at
  `value-added-processing.ts:512-513`), `engine/marketing-contracts.ts:1262`,
  `engine/market-system.ts:1789`, all settling through
  `engine/markets.ts:1052`.
- **Why:** an expired (`gradedSpoiled`) or withdrawal-active graded lot is refused at specialty outlets but accepted at the ordinary grain/contract outlets, even though the gate's own doc says graded lots must enforce lineage and shelf life. The same lot is blocked or sold depending on the outlet.
- **Exact fix:** call `gradedLotSaleGate` inside `sellSpotLot` (single choke point) and map its codes to `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE`, or wrap every outlet with it; keep `finishedGoodSaleGate` for `processed_*`.
- **Positive regression:** an expired graded lot is refused at every outlet with the same code.
- **Negative regression:** a fresh graded lot sells at the same price and proceeds as today.

---

## OF-03 - `get_value_added_status` expected revenue ignores withdrawal and traceability blocks

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/value-added-processing.ts:249-257`;
  gate `src/farmbench/engine/value-added-processing.ts:517-572`.
- **Why:** expected revenue is zeroed only for spoiled/expired batches, while the sale gate also blocks `WITHDRAWAL_ACTIVE` and `TRACEABILITY_INCOMPLETE`. The agent sees a positive number for a lot no outlet will buy.
- **Exact fix:** compute the block with `finishedGoodSaleGate(state, lot, state.clock)` in the status tool and publish `expectedRevenueCents: block ? 0 : quote` plus `saleBlock` and its enabling tool.
- **Positive regression:** a withdrawal-active finished lot shows zero expected revenue and the block code.
- **Negative regression:** for a clean lot the quote is unchanged.

---

## OF-04 - Graded lots lose the source herd id, so withdrawal checks scan every herd

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/postharvest.ts:578-592` (graded lot
  fields); `src/farmbench/engine/value-added-processing.ts:442-470`
  (`gradedLotSaleGate` reads `sourceHerdId` from the lot itself).
- **Why:** with no `sourceHerdId` on the graded lot, `sourceHerdIds` is empty and `matchingWithdrawalActive` checks all herds, so a clean herd's lot can be blocked by an unrelated herd's treatment. It is conservative, not unsafe, but it is wrong attribution for the agent.
- **Exact fix:** copy `sourceHerdId` (and `origin`) from the source lot onto `gradedLot`.
- **Positive regression:** with herd A under withdrawal and a graded lot from herd B, the lot sells.
- **Negative regression:** a graded lot from the treated herd is still blocked.

---

## OF-06 - Digestate daily stamp is set even for a partial application

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:1546-1553`
  (applied kg capped by the lot), `1528-1545` (once-per-day guard),
  `1596`/`1618` (stamp); live caller
  `src/farmbench/tools/registry/diversification.ts:392`.
- **Why:** if the digestate lot holds fewer kg than the field's acreage, only the lot is applied, yet the field is stamped for the day and the agent cannot top up with another lot until tomorrow.
- **Exact fix:** record `lastDigestateKg` on the stamp and allow another application the same day when the recorded kg is below the field rate; or stamp the day only when the target rate was fully met.
- **Positive regression:** with two small lots, a second call the same day applies the remainder.
- **Negative regression:** a full-rate application still stamps once and refuses repeats.

---

## Non-findings / verified sound

- All five named helpers have live tool callers (stage 2-5).
- `consumeInventoryQuantity` removes fully consumed lots, pro-rates value and throws on over-draw (`storage-logistics.ts:885-925`).
- Value-added outputs are distinct products and cannot be reprocessed (`value-added-processing.ts:248-256`, `748-757`).
- Biogas, energy and power-export settlements are ledger once-keyed (`diversified-enterprises.ts:855-950`, `1214-1255`; `power-system.ts:619-690`).
- The graded-lot re-run guard and unique graded ids prevent a second grading (`postharvest.ts:456-470`, `565-575`).
