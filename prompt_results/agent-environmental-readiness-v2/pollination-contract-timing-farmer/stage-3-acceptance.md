# Stage 3 — Acceptance (pollination-contract timing)

**Intent.** `accept_contract` should create a live, tracked contract with assigned colonies (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** Acceptance creates `ApiaryPollinationContract` (`bees.ts:287`) with `colonyIds`, `requiredHives`, `feeCentsPerHive`, `bloomOverlapDays` and window; `activePollinationContractColonyIds:635-655` resolves rental colonies for a given day; required hives per acre come from the offer/catalog. Settlement settles each accepted contract at `endDay` (`bees.ts:1455-1470`).

**Findings.**
- **Medium (F38-02) [S]** — acceptance writes `apiarySeams.fieldId` for every rented colony at signing (`registry-apiary-contracts.ts:443-457`) without charging `hiveMoveStress`/`repositionCost` or requiring the stand-plan briefing that `manageBeesPlace` enforces. **Fix:** route assignment through the place/briefing gate.

**Resolved:** contract tracking and assigned-colony resolution are live.
