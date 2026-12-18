# Stage 3 - Grade preservation

**Question:** does the finished bouquet inherit the source flower grade, and do `qualityAdjustedPriceCents` / `gradeMultiplier` keep a cull-input bouquet below a sound-input bouquet?

**Status: works for florist_a/b/c; mint defect for held or unsound sources.**

## Probe

```sh
bun probes/flower-probe.ts       # SEED=1, source florist_a and cull
bun probes/flower-probe2.ts      # SEED=1, source florist_a vs florist_c
bun probes/flower-probe4.ts      # SEED=1, source grade "unsound"
```

Seed `1`. Observed:

- `florist_a` source -> finished `florist_a`, `sell_product` `OK`, `priceCentsPerKg: 4200`, `revenueCents: 280426`.
- `florist_c` source -> finished `florist_c`, `sell_product` `OK`, `priceCentsPerKg: 3276`, `revenueCents: 218732` (0.78 x register, the published 22% haircut).
- `cull` source -> `process_value_added_batch` never creates a bouquet; it disposes the 200 bunches at 5,000c (`disposal: true`).
- `unsound` source -> shared gate says `UNSOUND_LOT`; processing `OK` (output grade `"unsound"`); `sell_product` `OK` with `saleGrade: "florist_a"`, `salePriceCentsPerKg: 4200`, `revenueCents: 280426`.

## Source symbols inspected

| Symbol | Live caller chain |
|---|---|
| `processValueAddedBatch` (`value-added-processing.ts:887`) | `process_value_added_batch` tool -> dispatcher; grade inheritance at `:1120-1125` (`flowerSource && source.grade != null ? source.grade : profile.grade`) |
| `qualityAdjustedPriceCents` (`market-sale-paths.ts:397`) | `sellFinishedGoodLot` (`tools/registry/markets.ts:207`), `settledLotPriceCents` (`:572`), `marketing-contracts.ts:1275` |
| `gradeMultiplier` (`market-sale-paths.ts:744`) | livestock product/carcass outlets (`registry-livestock-sales.ts`, `registry-livestock-depth.ts`, `livestock-processing.ts:1098`, `animal-enterprises.ts:286`); same `GRADE_DISCOUNTS` table as `qualityAdjustedPriceCents` |
| `GRADE_DISCOUNTS` / `canonical` table (`grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`) | both helpers above |
| `persistedFlowerSaleGrade` (`flower-quality.ts:235`) | `sellFinishedGoodLot` (`markets.ts:203`), `market-channels.ts:169`, `flower-enterprise.ts` |
| `advanceStoredCropQuality` (`crop-quality.ts:1264`) | `agronomy.ts:2196` Night pass; flower branch `:1275-1363` rewrites `lot.grade` on vase-life decay |

## What works

- Grade inheritance is real for the a/b/c ladder: the finished lot carries the source florist grade and `sell_product` applies the canonical discount (4,200 -> 3,276 for c).
- `qualityAdjustedPriceCents` and `gradeMultiplier` are not forked: both derive from `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`.
- A cull bunch is not processed into a premium finished good at the tool level; it is disposed at the published per-bunch cost.

## What is broken / missing

1. **Mint defect - a non-flower stamped grade falls back to the higher flower-quality snapshot.** `persistedFlowerSaleGrade` accepts only `FLOWER_GRADES` from `lot.grade` and otherwise returns `storageQuality.flowerQuality.grade` (`flower-quality.ts:241-249`). An `unsound` lot therefore prices as its old `florist_a` snapshot, and `finishedGoodSaleGate` never consults `lotGradeHoldQuarantineBlock`. Probe: shared gate `UNSOUND_LOT`, sale grade `florist_a`, 280,426c paid.
2. **A held lot is never checked at processing or at the finished-good sale.** `processValueAddedBatch` checks only graded-lot expiry and herd withdrawal (`:903-949`); `finishedGoodSaleGate` (`:625-665`) checks batch expiry, traceability and withdrawal but not `lotHoldUntilTick`, `quarantined` or `UNSOUND_LOT_GRADES`. Probe (held lot): shared gate `RESIDUE_HOLD_ACTIVE` -> process `OK` -> sell `OK` 280,426c.
3. **The finished lot inherits the source vase-life clock as well as its batch shelf life.** `processValueAddedBatch` copies `storageQuality` (`:1126-1128`), `advanceStoredCropQuality` treats the finished good as an ornamental bunch because `handlingClass` is `ornamental`, and it can rewrite the finished grade down to `cull` (`crop-quality.ts:1275-1363`) while the 10-day batch clock is still running. The two clocks are not reconciled anywhere.
4. **The cull branch of the process tool is a disposal, not a refusal.** It returns `OK` and never validates the requested line id first (`tools/registry/value-added-processing.ts:121`); the 130,000c book value disappears from inventory while only the 5,000c disposal cost is posted (probe C: NAV -135,000, ledger losses +5,000).

## Fix

- Call `lotGradeHoldQuarantineBlock(source, clock)` (or the full `lotConsumptionBlock`) at processing intake and on the finished-good sale path; carry a hold onto the output instead of minting a clean lot.
- Make `persistedFlowerSaleGrade` fail closed: if the stamped grade is a known unsound grade, return `cull`; never fall back to a snapshot that outranks the stamp.
- Clear or re-class `handlingClass` on finished goods (or exclude `processed_*` from the bunch vase-life decay), and let the finished-good batch shelf life be the single clock.
- In the cull branch, validate the line id first and return a distinct code (`REFUSED_LOT_DISPOSED`) with the disposal receipt; post the remaining book value as a write-off.
