# Stage 9 - Pollination contracts and crop sensitivity

**Verdict: partial.** `pollinationFactor`/`effectiveHives` consume persisted colony condition and bloom, and the factor really reaches crop value at both the flowering tick and harvest. Contracts are real, settle once, honour the booking-fee fallback and reconcile on colony loss. But potato has no sensitivity row (HB-19), a bloom spray only debits health and docks the fee instead of killing colonies (HB-09), and the contract is a farm-to-itself deal whose deposit is booked as income at acceptance (HB-18).

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Crop sensitivities | `src/farmbench/engine/bees.ts#CROP_POLLINATION` - pumpkin 1.0, canola 0.5, sunflower 0.5, soybean 0.25, alfalfa 0.5, dry_bean 0.6, sugar_beet 0.35, cut_flowers 0.25, ... | source-verified | matches prompt except **potato absent** (HB-19)
| Hive density | `bees.ts#requiredHivesPerAcre` (pumpkin 1, canola/sunflower 0.5, soybean 0.25, alfalfa 0.5) | source-verified | density per acre
| Service factor | `bees.ts#pollinationFactor` - `1 + 0.15·sensitivity·(2·coverage·forage − 1)`, clamped to 1±0.15·sensitivity | source-verified | bounded yield effect
| Effective hives | `bees.ts#effectiveHives` - health/100 × placementFactor for live unreserved colonies | source-verified | reads persisted colony state, not caller labels
| Rented hives | `bees.ts#rentedHivesForField`, `#activePollinationContractColonyIds` | source-verified | contracted colonies seamed onto one field
| Flowering gate | `src/farmbench/engine/agronomy.ts:1401-1412` → `phenology.ts#dailyQualityProduct` (bounded 0.85..1.15) | source-verified | pollination enters the persisted quality product
| Harvest gate | `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor`; `crop-zone-commit.ts:553-567`; whole-field `crop-completion-harvest.ts:1323` | source-verified | pollination multiplies harvest value factor (root crops capped at 1)
| Contract offers | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` - bloom-timed offer per field stand, `requiredHives = ceil(acres·density)`, fee = calibrated midpoint 7,750¢ × seeded 0.9-1.1 bid factor | source-verified | start/end from GDD projection, observationOnly once started
| Accept | same file, `accept_contract` - reserves colonies, stamps seams to `offer.fieldId`, posts 25% deposit (cash debit / custom_work credit) once, `direction:'rent-out'` | source-verified | no external counterparty (HB-18)
| Settlement | `src/farmbench/engine/bees.ts:1695-1951` - at endDay Night; fulfilled = flowering field, live colony, bloom overlap >0; feeFactor = (1−dock)·forage·coverage·risk; once-keyed posting | source-verified | pays only the remainder after the deposit
| Booking fallback | `apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE:0.25`; invariant re-derives | source-verified | zero delivered colonies pay 25% of fee×contracted hives
| Invariant | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified | accepted contracts need live colonies; settled recomputes; no colony overlap
| Spray evidence | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` from active/complete `spray_field` orders in the window | source-verified | caller label cannot create a breach
| Bloom-spray consequence | `beekeeperFallout` - standing −12 and fee dock 0.25; drift health −5 once/day | source-verified | no colony kill (HB-09)
| Mow starvation | `bloomBonusForField` 45-day blackout → dearth ticks → health/population | source-verified | the stage-3 failure is real

## Complete trace

- **Tool/schema.** `manage_bees action=offers|accept_contract|cancel_contract|inspect_contracts`; crop-side reads `get_field_status`/`get_observation` publish hive and pollination context.
- **Handler.** `manageApiaryContracts` (`registry-apiary-contracts.ts:212-580`).
- **Engine mutation.** `state.apiaryContracts` (accepted/settled), `state.apiarySeams[].fieldId`, `bloomOverlapDays`, deposit and settlement ledger postings, `colony.healthPct` (drift), neighbour standing.
- **Scheduler/Night caller.** Apiary Night tick (`bees.ts#createApiarySystem`): daily bloom-overlap accumulation, settlement at endDay, cancellation on colony loss, winter loss before settlement.
- **Persisted state/invariants.** Contract shape and window 1..365, start ≤ end, accepted before start, booking/delivery settlements re-derived, no overlapping colony in a year, settled contracts may keep departed colony ids.
- **Observation.** Contract info on apiary block (`bloomOverlapDays`, `deliveryBasis`), `apiaryAlerts`, field `pollinationPct` in the harvest explain block.
- **Ledger/NAV.** Deposit: cash debit / custom_work credit; settlement income: cash debit / custom_work credit; settlement expense for a seeded rent-in: contractor_expense debit / cash credit; refund on cancel/colony loss once-keyed.

## Stage findings

- **HB-19 (Medium):** `CROP_POLLINATION` has no `potato` row, so `pollinationFactor('potato')` is always 1 even though the prompt publishes 0.5 and the harvest helper treats potato as a root crop.
- **HB-09 (Medium):** spraying the colony's own bloom costs 5 health once per day and docks 25% of a contract fee; it does not kill a colony.
- **HB-18 (Low):** the pollination offer is generated from the farm's own fields with no external counterparty, and the 25% deposit is recognized as `custom_work` income at acceptance before any service is delivered.
