# Stage 10 - When to harvest, sell and cull, and price by grade

**Verdict: partial.** Harvest is a real, phase-gated, capacity-gated, once-per-day extraction that mints a graded lot; sales enforce the same persisted grade and hold truth at the apiary and livestock outlets; hive sale and disposal are priced with real gates. Remaining defects: generic `VALIDATION_ERROR` on several apiary refusals (HB-03) and caller-priced hive moves (HB-06).

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Harvest timing | `registry-apiary-harvest.ts#harvestApiaryHoney` - `phase==='evening'`, one harvest per apiary day | source-verified | too-early/too-late is the agent's choice; no ripeness gate
| Harvest capacity | `apiary-quality.ts#harvestCapacity`; defaults 200 kg extraction / 500 kg storage per apiary plus booked seam capacity | source-verified | partial harvest when bound; zero-capacity rejects
| Harvest exclusions | rented colonies excluded; withdrawal violations refuse with `LABEL_VIOLATION` and days remaining | source-verified | honey kept in supers if capacity-bound
| Lot grade at harvest | worst per-colony grade and storage grade; value × multiplier | source-verified | one lot per harvest
| Honey sale | `registry-livestock-sales.ts#sellLivestockProduct` - `honeyTradeBlocked`, `honeyStateGrade`, buyer gate, lot hold gate, channel spot/auction/processor | source-verified | auction only in nectar season; caller grades ignored
| Other honey outlets | `manage_bees` wrapper hold for `sell_honey`/`sell`/`trade` (no handler, HB-05); `food-safety.ts#lotGradeHoldQuarantineBlock` at alternate outlets | source-verified | held lots refused everywhere the shared gate is used
| Hive sale | `bees.ts#sellHiveColony` - refuses unknown, contracted (`CONTRACT_REVIEW_REQUIRED`), zero population, withdrawal, distressed (<50 health); pays `valueCents × standing multiplier` | source-verified | cull-vs-sell decision real
| Disposal | `bees.ts#disposeColony` - refuses unknown/contracted; posts losses/apiary write-off; removes colony and seam | source-hedged | no cash disposal fee (only write-off)
| Hive value once | establish debits `apiary` 25,000 once; `sellHiveColony` credits `apiary` and removes the colony; monotonic ids prevent the same hive being sold twice | source-verified | acquisition asset, not repeated sale
| Move cost | `manageBeesPlace`/`manageBeesReposition` - `repositionCost({colonies:1, distanceKm: caller ?? 1, labourRateCentsPerHour: caller ?? 1800})` | source-verified | caller can zero the rate (HB-06)
| Generic codes | e.g. `manageBeesSplit` gate refusal, `manageBeesPlace` already-configured, `manageBeesTreat` active-treatment all return `VALIDATION_ERROR` | source-verified | HB-03

## Complete trace

- **Tool/schema.** `manage_bees action=harvest|dispose_colony|sell_hive|grade`; `sell_product product=honey_extracted`; `get_bee_treatment_guard`.
- **Handler.** `harvestApiaryHoney`, `disposeColony`/`sellHiveColony` via `manageBeesCore:216-252`, `manageBeesGrade`, `sellLivestockProduct`.
- **Engine mutation.** Honey removal, harvest stamps, lot creation, colony removal, apiary value and ledger.
- **Scheduler/Night caller.** The Night apiary tick maintains grade inputs; harvest and sale are synchronous.
- **Persisted state/invariants.** Harvest stamps must be a valid year/day pair or both absent (`invariants-livestock.ts:716-724`); lot hold is read at every shared outlet; apiary contracts block colony removal.
- **Observation.** `get_apiary_quality` publishes grade, extraction quote, buyer standing, chain audit; `manage_bees grade` returns `gradeSource:'state'` and echoes rejected caller labels.
- **Ledger/NAV.** Harvest: inventory debit / livestock_sales credit / labour debit / cash credit. Sale: cash debit / inventory credit / margin to livestock_sales or losses. Hive sale: cash debit / apiary credit. Disposal: losses debit / apiary credit.

## Stage findings

- **HB-03 (Low, preserved per prompt note; the stored prior report numbered it HB-02):** apiary-specific refusals use the generic `VALIDATION_ERROR` instead of a registered apiary code.
- **HB-06 (Medium):** hive-move cost is caller-priced through `labourRateCentsPerHour` (and `distanceKm` when no plan exists).
