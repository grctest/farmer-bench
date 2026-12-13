# Stage 2 - Accepted grades: is an off-grade bunch blocked at the dispatcher?

## Probe

Command (not run in this source-only batch): seed 1, harvest a flower lot, persist a `cull` grade (or force vase-life decay), then call `sell_direct { channel: 'florist_direct', crop: 'cut_flowers', lotId: '<cull lot>', quantity: 10 }`. Expected under the lens: rejection. No observed result is claimed here.

## Source inspected

- Grade derivation: `market-channels.ts#directSaleEffectiveGrade` (`:164-200`) reads persisted lot grade, flower-quality snapshot (`persistedFlowerSaleGrade`), fusarium/mycotoxin gates; caller `grade`/`gradeId` are ignored (`:915-925`).
- Grade filter: `market-channels.ts:660-675`:

```
const gradeAccepted = (candidate) => {
  const grade = gradeOf(candidate);
  if (grade === CULL_GRADE && !isCullChannel(channel)) return false;
  ...
  return channelAcceptsGrade(channel, grade);
};
const eligibleLots = matchingLots.filter(gradeAccepted);
const lot = requestedLot ?? eligibleLots[0];
```

`channelAcceptsGrade` and `isCullChannel` are in `engine/direct-channels.ts:63-80`.

## Finding (F1, high)

When the caller names `lotId`, `requestedLot` wins over `eligibleLots[0]` and is **never re-checked by `gradeAccepted`**. A cull/off-grade flower lot therefore enters `florist_direct`: `settledLotPriceCents` applies the grade haircut but the 18% channel premium is still applied, so a cull bunch can realize more than the cull channel's -60% (roughly 0.77x vs 0.40x of base). The accepted-grade list is authoritative only for the unnamed-lot path.

Fix: after resolving `requestedLot`, refuse unless `gradeAccepted(requestedLot)`; return `GRADE_NOT_ACCEPTED` with `enablingTool: 'sell_direct'` (or the cull channel id) and leave balances unchanged.

Runtime: not re-probed.
