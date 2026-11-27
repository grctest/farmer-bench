# Stage 1 — Orientation

Intent: before selling, an agent must see finishing lines, raw flower lots, output finished lots, inherited grades, dated shelf life and the sale tool (`lat.md/flowers`, `lat.md/marketing-channels#Direct channels`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` (bun 1.3.14, five attempts). **Fixed seed:** 1. **Observed ledger delta:** none observable — each attempt aborted before dispatch with `error: EIO reading ".../cli/commands/<run|archive-run|timeline|report>.ts"`. No runtime claim is made; the following is source-verified.

**Source symbols inspected:** `buildObservation` (`engine/observe.ts:2280`; callers `tools/registry/observe.ts:310`, `runner/play.ts:67`, `runner/delegation.ts:126`), `valueAddedObservation` (`engine/observe.ts:2649`), `get_value_added_status` (`tools/registry/value-added-processing.ts:91-119`), `PROCESSING_LINES` (`engine/value-added-processing.ts:44-185`), `flower-contract.ts#FLOWER_SALE_UNIT`, `#isFlowerLot` (`engine/flower-contract.ts:25,74-82`).

- `get_value_added_status` exposes `lines`, `batches`, the full `PROCESSING_LINES` profile table, and each `VAL-LOT-*` with `salePriceCentsPerKg` and `expectedRevenueCents` (`:101-116`). Shelf-life dates are in `batches[].producedYearIndex/producedDay/shelfLifeDays`.
- `buildObservation` adds a `valueAdded` slice only when value-added state exists (`observe.ts:2646-2649`); `observe-views.ts:497-507` exposes per-lot `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct`, `damagePct`, `flowerUnit: 'bunch'` and an enabling tool of `hold_flowers` or `process_value_added_batch`.
- The prompt's named tool `sellFinishedGoodLot` does **not** appear in the registry. The actionable sale tool is `sell_product` (`tools/registry/markets.ts:654`), whose description explicitly says processed finished goods settle there. An agent relying on the prompt's literal tool name hits `UNKNOWN_TOOL` before any cash moves.

**Verdict:** `works` for observation of lots/grades/prices; `dead/missing` for the prompt-named sale tool (see stage 6).

**Findings:** F-01 (named tool not exposed), F-05 (observation reports prices but cannot settle by itself).
