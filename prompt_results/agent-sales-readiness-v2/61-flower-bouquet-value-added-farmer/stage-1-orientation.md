# Stage 1 - Orientation

Fixed evidence: seed 42, current ruleset, "standard diversified farm", 365 days.
Probe command (planned, NOT run): `bun run src/farmbench/cli.ts run --seed 1 ...` then `get_value_added_status`, `get_inventory`.
Ledger delta: **not re-probed**.
Status: **works** (with a misleading readout; see F61-1).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Finished lines/lots visible | status returns lines, batches, profiles and each finished lot's price/revenue/spoilage | `src/farmbench/tools/registry/value-added-processing.ts:151` (`get_value_added_status`) | source-verified |
| Engine sale price visible | `salePriceCentsPerKg` from the register | `src/farmbench/engine/value-added-processing.ts:206` (`finishedGoodPriceCentsPerKg`) | source-verified |
| Inherited grade visible | lot row is spread into the readout (`...lot`), including `grade` | `src/farmbench/tools/registry/value-added-processing.ts:178` | source-verified |
| Shelf-life status visible | batch `shelfLifeDays` and `spoiled` flag surfaced; `enablingTool` only when spoiled | `src/farmbench/tools/registry/value-added-processing.ts:184` | source-verified |
| Raw flower lots visible | inventory/observation exposes flower lots, grade and vase life | `src/farmbench/engine/zone-observability.ts:619`; `src/farmbench/engine/observe-views.ts` flower slices | source-verified |

## Trace

`get_value_added_status` is exposed (`phase: '*'`, read-only) and reads persisted state only. It lists owned lines, active batches, the `PROCESSING_LINES` profile table and every `VAL-LOT-*` finished lot. For flower-derived lots it adds `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct`, `damagePct`, `sourceUnit` and an enabling tool.

## What works

- The agent can see the finishing lines, the finished lots, the source grade and the spoilage flag before selling.
- Spoiled lots name `dispose_expired_finished_good` as the next tool.

## What is broken

- `expectedRevenueCents` is `priceCentsPerKg * quantity` using the flat register price, so it ignores the inherited florist grade. The readout therefore advertises a revenue the settlement also pays, but for the wrong reason: it makes a graded-down bouquet look as valuable as a premium one (same root cause as F61-1).
- There is no explicit expiry-day field in the readout; the agent must compute `producedDay + shelfLifeDays`. Low friction only.

## Fix

Price the readout through the same grade-aware helper the sale must use (F61-1 fix), and add `expiresYearIndex/expiresDay` to each finished lot row.
