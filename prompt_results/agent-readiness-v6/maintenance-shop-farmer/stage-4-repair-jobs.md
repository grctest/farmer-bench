# Stage 4 — Repair jobs — maintenance-shop farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class |
|---|---|---|---|---|---|---|
| `manage_shop action=open\|complete` | shop tool, job/bay/parts gates | `tools/registry/shop.ts:26` | `engine/shop.ts#openRepairJob:233`, `#completeRepairJob:330` | bay-hours gate at `shop.ts:253` | job notices | source-verified |
| `repair_machine vendor=dealer\|yard` | `tools/registry/machinery-repair.ts:48` | M/A/E | `engine/machinery.ts#repairQuoteCents/#dealerRepairQuoteCents` | downtime via `repairDowntimeDays`/`readyTickAfterDays` | enabling tool `repair_machine` | source-verified |
| bay capacity | constant | `engine/shop.ts:35` | `DEFAULT_SHOP_BAY_HOURS = 16` | caps concurrent jobs all season | no upgrade tool | source-verified |

## Complete trace

Parts/bay/skill/cash gates, quote basis, downtime, out-of-service state, condition gain, completion idempotency and work-order pause/resume recovery are source-supported. The only open gap is the fixed bay capacity (MSH-08).

## Findings touching this stage

- **MSH-08 (Low) — `DEFAULT_SHOP_BAY_HOURS = 16` has no persisted field or upgrade seam.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — MSH-08 remains open in current source. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`. Historical stage analysis above is retained; no runtime probe was run.
