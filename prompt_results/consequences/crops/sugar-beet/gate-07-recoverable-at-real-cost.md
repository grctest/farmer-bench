# Gate 7 — Recoverable at real cost (sugar_beet)

Verdict: **Partial.** Replant, paid clamp protection and the plow are reachable and charged, but
there is no re-scheduled defoliation, no careful re-lift, no beet sorting, and the one paid clamp
recovery can be erased and re-charged.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `plant_field` with `replant: true`; `manage_storage action=protect_clamp`; `start_work_order` (`till`); `donate` | source-verified |
| Registration/availability predicate | `replant` only when `cropStand.stage === 'failed'` or `replantRecommended`; `protect_clamp` dispatched at `storage.ts:2394`; `till` in `WORK_ORDER_OPERATIONS` | source-verified |
| Handler | `createPlantingWorkOrder` → `replantEconomics`; `protectClampPaid`; `createOperationWorkOrder` | source-verified |
| Engine mutation | New stand replaces the failed one; `protectClampLot` raises `storability` ≤0.95 and writes `clampCondition: 'protected'`; till clears `plowRequiredNext` | source-verified |
| Scheduler/Night caller | Replanting is a scheduler order; protection is a direct handler; plow is a scheduler order | source-verified |
| Persisted state | `cropStand`, `storageQuality`, `plowRequiredNext`/`plowRequiredSince*` | source-verified |
| Observation/alert | `replantRecommended`, `REPLANT_REQUIRED` quote, `CLAMP_HOLD_EXCEEDED`, plow alert | source-verified |
| Recovery action | Replant; protect; plow; donate | source-verified |
| Buyer/disposal gate | Replanted stand sells normally; protected lot still sells through the same gate | source-verified |
| Ledger/NAV settlement | Replant seed expense; protection `storage` debit / `cash` credit 1,200 ¢; till fuel/wear | source-verified |
| Exact source symbol | `timing-curves.ts#replantTriggered`, `#replantEconomics`; `storage.ts#protectClampPaid`, `#PROTECT_CLAMP_COST_CENTS`; `crop-quality.ts#protectClampLot`; `crop-operations.ts#applyFieldOperationCompletion` | source-verified |

## Recovery paths that work

- **Replant:** a crusted/failed beet stand (`replantRecommended`) earns a `REPLANT_REQUIRED` quote
  from remaining-season GDD and the surviving stand fraction, then a paid second planting. It is
  bounded to failed/thin stands.
- **Clamp protection:** one call charges 1,200 ¢, raises storability by at most 0.1 to 0.95 and sets
  `protected`, which (a) removes the clamp-condition multiplier, (b) stops frost exposure and
  (c) reduces subsequent decay. It is a bounded improvement, not a value restore: sugar, tare and
  `storageLossPct` are never reset.
- **Plow:** a till pass in the current crop year clears the plow flag; without it a follower
  planting is refused.

## Recovery defects

- **Protection is reversible and repeat-chargeable.** `store_root_crop` accepts a caller-declared
  observed condition and writes `clampCondition: observedClampCondition ?? quality.clampCondition`,
  so storing a protected lot with `clampCondition: 'frozen'` erases `protected`. The next
  `protect_clamp` is admitted again (the guard only checks the current condition), charges another
  1,200 ¢ and ratchets storability another +0.1. The paid stamp is not an irreversible one-shot key.
- **No defoliation reschedule / re-lift.** There is no defoliation work order and no second lift; the
  harvest consumes the stand. Tare and breakage stamped on the lot cannot be undone by a later pass.
- **No beet sorting.** The post-harvest sorting path is produce/root-storage quality around graded
  lots; sugar beet has no sort/clean action that removes tare or rot from a lot.
- **Feed diversion has no cash outlet.** Only `donate` is available, and it mints no cash.

Gate 7 is **Partial**.
