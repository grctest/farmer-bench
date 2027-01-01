# Parts on hand

## Scope

`openRepairJob` and `completeRepairJob` must not complete a repair while the part is merely ordered; `onHandParts` must exclude in-transit deliveries and the job must reserve a real part.

## Sources read

- `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` — `openRepairJob` gates throughput on on-hand parts; `onHandParts` excludes arrivals still in transit; completion runs the real `repairMachine`.
- `src/farmbench/engine/shop.ts#shopFor`, `#orderParts`, `#onHandParts`, `#openRepairJob`, `#completeRepairJob`
- `src/farmbench/tools/registry/shop.ts#shopToolEntries` (`manage_shop` `open` / `order` / `status`).
- `src/farmbench/engine/state/invariants-extra.ts#assertShopState`

## Static reading (source-verified)

- `onHandParts` (`shop.ts:237`) returns `0` while `arrivalOrdinal > now`; arrival is stamped from `SHOP_PARTS[partId].leadDays` in `orderParts`.
- `openRepairJob` (`shop.ts:308`) refuses with `INSUFFICIENT_INVENTORY` when `onHandParts(state, partId) < 1` and, on success, decrements the part line before opening the job.
- `completeRepairJob` (`shop.ts:434`) does not re-check `onHandParts`, because the part is reserved/consumed at open; it does refuse with `NOT_READY` before `readyDay` and `ALREADY_CONTAINED` on a completed job.
- `manage_shop` `open` forwards only `machineId` and `partId` (no `kind` or `express`).

## Runtime probe (seed 1, runtime-probed)

Probe: `probes/probe-parts-on-paper.seed1.ts` (`stage1`). Output: `probes/probe-parts-on-paper.seed1.out`.

| Step | Observation | Code / state |
|---|---|---|
| `manage_shop` open on `row_crop_tractor_150` with no parts | refused | `INSUFFICIENT_INVENTORY` |
| `manage_shop` order `oil_filter` ×1 | accepted; part line `{quantity:1, arrivesDay:3}` (2,500c per `SHOP_PARTS.oil_filter`) | `OK` |
| `manage_shop` open on day 1 while in transit | `onHandParts` = 0; refused | `INSUFFICIENT_INVENTORY` |
| Advance 2 days to day 3 | `onHandParts` = 1 | — |
| `manage_shop` open on day 3 | job `JOB-0-3-0`, `conditionGain: 20`, `quoteCents: 1,381,818`, `readyDay: 4` | `OK` |
| Machine after open | `outOfService: true`, `repairTimeDays: 1`, `readyTick: 12`, `partsStatus: "in_stock"`, `workshopJobId: "JOB-0-3-0"` | — |
| `manage_shop` open a second job while one is open | **harness fault** | `HARNESS_ERROR` (unregistered `JOB_ALREADY_OPEN`) |
| `manage_shop` complete on the open day | refused | `NOT_READY` |
| Advance 1 day, complete | condition 55 → 75, `resaleValueCents` 427,500 → 582,955, `fullConditionValueCents` unchanged | `OK` |
| Complete again | refused | `ALREADY_CONTAINED` |

## Findings from this path

- Core gate passes: a paper repair cannot open, and a job cannot complete before its downtime.
- `openRepairJob` returns the literal `JOB_ALREADY_OPEN` (`shop.ts:327`) that is not in `TOOL_RESULT_CODE_LITERALS`; the dispatcher maps it to `HARNESS_ERROR` instead of a clean rejection. See [findings-and-fixes.md](findings-and-fixes.md) F3.
- A reorder of an already-delivered part reuses the past `arrivesDay` (`shop.ts:215`) and becomes immediately on-hand; the lead time is bypassable. See F4.

## Status

- Evidence class: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: pass on the parts gate; open-question on harness result-code registration.

## Post-fix status (2026-12-31)

- F3 fixed: a repeated `manage_shop open` now returns a registered `JOB_ALREADY_OPEN` rejection (probe `probes/probe-parts-on-paper.fixed.seed1.out`, `tests/unit/engine/shop.test.ts`).
- F4 fixed: a reorder of an already-delivered part restamps `arrivesDay` and keeps only `deliveredQuantity` on hand (`tests/unit/engine/shop.test.ts`).
- Final outcome: **pass** for the parts gate, reorder lead time and dispatcher result-code handling.
