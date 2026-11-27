# Stage 7 — Per-zone quality and unique lot IDs

Verdict: **Not functional**. `ZoneCommodityLot:811` has no cut number and `harvestZone:822` mints `L-<field>-<zone>-<crop>`; a cull from one zone cannot be tied to a specific cut, and no florist grade derives from per-zone stem quality.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower grade or cut-number argument |
| Reachable | Fail | No flower lot |
| Executed | Fail | No flower grade function caller |
| Effective | Fail | No per-zone grade persisted |
| Observable and recoverable | Fail | No lot-id collision guard for cuts |
| Settled and durable | Fail | No grade to price |
| Repeatable and economical | Fail | A second cut would reuse the same lot id |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Zone lot has no cut number | `src/farmbench/engine/crop-zones.ts#ZoneCommodityLot:811` | `fieldId`, `zoneId` only | source-verified |
| Lot id is crop-level | `src/farmbench/engine/crop-zones.ts#harvestZone:887` | No cut ordinal | source-verified |
| Zone history keeps crop-level entries | `src/farmbench/engine/crop-zones.ts#appendZoneHistory:947` | No flower grade/cut stamp | source-verified |
| Grade table lacks florist grades | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19` | No `florist_a/b/c/cull` | source-verified |
| Design intent requires per-cut ids | prompt §3.7 (committed) | Unique per zone per cut; no relabeling | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No grade or cut-number argument.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `harvestZone:822` cannot derive a florist grade.
4. **Engine mutation.** No per-zone grade/cut stamp.
5. **Scheduler / Night caller.** No flower cut order.
6. **Persisted state + invariants.** No unique per-cut lot id.
7. **Observation / alert.** No grade readout.
8. **Ledger / NAV settlement.** No grade-based price.
9. **Exact symbols / evidence class.** Source rows **source-verified**, prompt row **committed-artifact**.

## Findings

FZONE-04 and FZONE-05 (Critical/High). Fix: mint `` `L-${fieldId}-${zoneId}-${cropId}-cut${cutNumber}` `` with a collision check, derive florist grade from that zone's persisted stem quality, and keep grade/cut/zone together in `appendZoneHistory:947`. See `findings-and-fixes.md`.
