# Stage 3 — Acceptance (pollination-contract timing)

**Intent.** Is the contract live and tracked after `accept_contract`?

**Source-verified chain.** `manageApiaryContracts` (`registry-apiary-contracts.ts:316-470`) re-derives fresh offers, matches the `offerId`, rejects elapsed/observation-only offers (`:369-383`), validates `hiveCount` against `maxHives` (`:384-397`), and selects live unreserved colonies (`:398-421`). It persists `ApiaryPollinationContract` with `status:'accepted'`, `startDay/endDay`, `colonyIds`, `feeCentsPerHive`, `settlementRisk`, `acres`, `requiredHives` and `coverageShortfall` (`:422-442`), then **writes an `apiarySeam` fieldId for every colony** (`:443-457`). `activePollinationContractColonyIds` (`bees.ts:635`) then treats those colonies as rented during the window; `isColonyReservedForPollination` (`:654`) blocks double booking.

**Finding (Medium).** The auto-seam at `:443-457` relocates colonies to the contracted field without `hiveMoveStress` (`bees.ts#hiveMoveStress:459`) or `repositionCost` (`apiary-quality.ts#repositionCost:595`), and without the stand-plan briefing required by `manageBeesPlace` (`registry-livestock-bees-actions.ts:89-99`). A rental therefore teleports hives stress-free. **Fix:** route contract assignment through the same briefing/move-cost gate as `manage_bees action:place`.

**Verdict:** tracking is real and enforced; the free relocation is the only defect.
