# Stage 5 - Grade truth

Does the oilseed lot's stored grade price the sale, with no ornamental flower grade leaking
into the oil quote?

- Probe command (intended): `bun run farmbench smoke --seed 1`, sell a graded sunflower lot through `oil_crush` with a forged `grade: "florist_a"` and compare with the stored grade.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` :474-710,
  `#qualityAdjustedPriceCents` :398-406, `#grADE_DISCOUNTS` alias :368-369.
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` :21-65.
- `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` :358-377,
  `#failedLotPriceCents` :333-347,
  `#FAILED_LOT_DISCOUNT_CENTS_PER_BU` :330.
- `src/farmbench/tools/registry/markets-specialty.ts:1261-1271, :1352-1395`.

## Verdict: works with a latent unit defect

Works:

- The sale grade is the persisted lot grade (`lot.grade`), with a caller `grade` echoed as
  ignored (`markets-specialty.ts:1369-1383`; `market-channels.ts:919-928`).
- `settledLotPriceCents` prices the grade through the single canonical table; an
  ornamental grade on an oilseed lot can only arise if a state writer stamped one, and
  `directSaleEffectiveGrade` uses the flower authority only for actual flower lots
  (`market-channels.ts:163-199`).

Latent defect (F65-01):

- `identityPreservedSettlementCents` applies the per-bushel
  `FAILED_LOT_DISCOUNT_CENTS_PER_BU` (40c) to whatever unit `commodityPriceCentsPerBu`
  is in. For sunflower at 25c/lb a failed lot prices `max(0, 25 - 40) = 0` - the whole
  lot is wiped instead of paying the documented failed-lot price. The live specialty tool
  rejects a failed gate before settlement (`IDENTITY_GATES_FAILED`,
  `markets-specialty.ts:1166-1236`), so `passedSpec` is only false when the IP branch is
  not used; the defect is in the exported helper consumed by API callers and any future
  path.

Fix: express the failed-lot discount per unit (divide by the oilseed bushel weight for
pounds lots) before subtracting, or take a per-unit discount argument.

Findings: F65-01.
