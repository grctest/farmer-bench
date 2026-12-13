# Stage 2 — Construction: cash, lead and placement

**Result: Functional at the tool boundary** (cash, duplicate, owner hours, one posting); the NAV consequence is defective (FC-C1, stage 11).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Tool | `build_structure`, `operations`, `M/A/E`, order 46.7 | `src/farmbench/tools/registry/structures.ts:343-420` | source-verified |
| Duplicate refusal | an existing `flower_cooler` structure returns `DUPLICATE_STRUCTURE` before any posting | `src/farmbench/tools/registry/structures.ts:383-390` | source-verified |
| Cash guard | `INSUFFICIENT_CASH` naming `borrow_operating_line` before any posting | `src/farmbench/tools/registry/structures.ts:391-400` | source-verified |
| One capital posting | `structures` debit / `cash` credit of 400,000c | `src/farmbench/engine/infrastructure-assets.ts:596-620` | source-verified |
| Asset append | linked asset `flower_cooler_asset` at condition 100 with a 15% repair basis | `src/farmbench/engine/infrastructure-assets.ts:621-626` | source-verified |
| Structure append | condition 100, capacity 2,400 bunches, holding setpoints, resale and full-resale 500,000c | `src/farmbench/engine/infrastructure-assets.ts:627-645` | source-verified |
| Owner hours | 24 owner hours charged to `wellbeing.workedHoursToday` | `src/farmbench/tools/registry/structures.ts:401-419`; `infrastructure-assets.ts:378` | source-verified |
| Lead time | none: the structure is available immediately (no scheduler order) | `src/farmbench/tools/registry/structures.ts:383-420` | source-verified |
| Placement | the cooler is a farmstead structure with no field binding; `infrastructureBlocksField` is not consulted | `src/farmbench/engine/infrastructure-assets.ts:582-646` | source-verified |
| Failed/duplicate build rollback | both refusals return the original state; no half-applied asset | `src/farmbench/tools/registry/structures.ts:383-400` | source-verified |

## Trace

`build_structure flower_cooler` → duplicate and cash guards → `buildFlowerCoolerStructure` → ledger pair → asset + structure appended → owner hours added. No caller-supplied cost, capacity or setpoints are read; the build spec is the only authority.

## Assessment

Construction is atomic and non-minting in cash terms, but the appended pair is over-valued in NAV (structure 500,000 + asset 400,000 against 400,000 cash): see FC-C1. The prompt's "placement requires a suitable field via `infrastructureBlocksField`" does not match the design: a flower cooler is a farmstead structure like the barn/shed, so there is no field to block.
