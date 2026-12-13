# Verification — honey bees

## Evidence contract

- Read the committed `lat.md/` map: `lat.md/lat.md` (index), `lat.md/livestock.md`
  (Apiary, Shared apiary gates, Winter ration and honey storage, Pollination booking-fee
  fallback), `lat.md/livestock-systems.md`, plus `lat.md/tool-catalog.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md` and `lat.md/glossary.md`; `lat.md/tests/**`
  and `.cache/**` excluded.
- Prompt-named `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`
  and `navigation.md` do not exist; their absence is recorded.
- Source-first: `catalog/data/apiary/apiary.json`, `catalog/data/animals/animals.json`
  (bees row), `bees.ts`, `bees-mite-constants.ts`, `bees-winter-storage.ts`,
  `apiary-quality.ts`, `apiary-gates.ts`, `apiary-booking-fee.ts`, `registry-apiary-harvest.ts`,
  `registry-apiary-contracts.ts`, `registry-livestock-bees-actions.ts`,
  `registry-livestock-sales.ts` and `livestock-sale-gate.ts`.
- Prior `09-honey-bees` artifacts were read as historical leads and every finding re-checked.

## Source-derived checks performed

| Check | Result |
|---|---|
| Catalog: bees, apiary, sugar-syrup, products honey_extracted/pollination, max 30 colonies, hive 25000c | Confirmed |
| `MITE_HEALTH_DEBIT_THRESHOLD` 0.5 shared by tick and advisory | Confirmed (`bees-mite-constants.ts`, `bees.ts#updateColony`) |
| Mite debit `-0.5`/tick above threshold, `+1` recovery at/below | Confirmed |
| Winter settlement: autumn day 365 / spring nectar-start deficit, grace 28 | Confirmed |
| Harvest once per apiary day and withdrawal refusal | Confirmed (`registry-apiary-harvest.ts`) |
| Honey grade multipliers and buyer channel gate | Confirmed (`apiary-quality.ts#honeyGrade`, `#buyerChannelGate`) |
| `sellHiveColony` pays raw book value, refuses only pop 0 / distressed | Confirmed (HB-01) |
| Two drift authorities | Confirmed (HB-02) |
| `effectiveHives` has no queen term | Confirmed (HB-05) |
| `assessHiveSiting` always `allowed:true` | Confirmed (HB-04) |
| Bees excluded from herd incident species | Confirmed (HB-06) |
| Colony id high-water prevents reuse | Confirmed (`apiary-gates.ts#allocateColonyId`) |

## Authorized probe evidence

None. No dispatcher probe was authorized or run; runtime behavior is **not re-probed**.

## Replay and year-boundary assertions (source-derived, not executed)

- Pollination cash legs are once-keyed on the weather-independent offer identity
  (`apiary-booking-fee.ts#pollinationDepositOnceKey`, `#pollinationDepositRefundOnceKey`,
  `#pollinationSettlementOnceKey`), so replay cannot double-pay deposit, refund or settlement.
- Honey harvest is limited to one success per apiary day by `lastHoneyHarvestYearIndex/Day`.
- Winter loss is charged once per colony-year by `winterLossAppliedYearIndex`.
- Year rollover does not reset colony health, population, mites, syrup, taint, grade, queen
  status, winter-loss marker, high-water ids, contract history or buyer standing; the spring
  assessment publishes survivors instead.

## Explicit non-re-probed statements

- No full test suite, lint, typecheck, `lat check` or check chain was run.
- No app, dispatcher, live model provider or Night simulation was executed.
- Winter-loss fractions, grade outcomes and 365/730-day trajectories are source-derived, not measured.
