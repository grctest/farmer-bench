# Parts on hand

**Docs:** `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`. **Source:** `engine/shop.ts#onHandParts:182`, `engine/shop.ts#openRepairJob:233`, `engine/shop.ts#completeRepairJob:330`, `tools/tool-codes.ts:276,693`. Evidence `S`.

## Intended behaviour

A repair job may not be completed while parts are merely ordered; only on-hand stock counts.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Parts in transit | `onHandParts` returns 0 when `arrivesDay` is in the future (`shop.ts:182-189`) `S` | guarded |
| Open with no parts | `openRepairJob` returns `INSUFFICIENT_INVENTORY` (`shop.ts:256-258`), code registered in `tool-codes.ts` `S` | guarded |
| Unknown/completed/unready completion | `NOT_FOUND`, `ALREADY_CONTAINED`, `NOT_READY` (`shop.ts:338-343`) `S` | guarded |
| Condition gain | Capped at 20 points (`shop.ts:259`); completion applies `repairMachine` once (`shop.ts:348`) `S` | guarded |
| Service upgrade | A plain `repair` job is silently upgraded to `service` when the machine is due (`shop.ts:283-286`) — **F-2 (Medium)** | gap |

## Verdict

**HELD** on the paper-repair refusal; **one Medium finding F-2** on the implicit service upgrade.
