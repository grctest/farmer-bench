# Stage 3 — Training system and crop load

## Scope

Verify `TRAINING_SYSTEMS` (`open_center`, `vertical_shoot`, `pergola`,
`spur_pruned`) and `TRAINING_SYSTEM_FACTORS` (1/1, 1.08/1.05, 1.15/1.18,
0.96/0.92) change both yield and establishment cost, that `thinFruit` accepts
only a finite 0–100 `cropLoadPct` inside 90–150 and once per year, and that a
caller cannot set a crop load that bypasses the overload penalty.

**Verdict: pass.** Training factors change both cost and yield; the thinning
action is windowed, annual, paid, and bounded; overload is priced in
`perennialBlockFactor` and there is no other writer for `cropLoadPct`.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Four published training systems | pass | source-verified | `perennial-blocks.ts:233-238` |
| Cost factors 1 / 1.05 / 1.18 / 0.92 | pass | source-verified | `perennial-blocks.ts:241-256`; consumed by `perennialBlockValueCents` (`:278-290`) at establish and by `perennialBlockRemovalPreview` |
| Yield factors 1 / 1.08 / 1.15 / 0.96 | pass | source-verified | `perennial-blocks.ts:241-256`; consumed in `harvestBlock` (`:1004-1015`) — `quantityLb = max(1, round(acres × yieldLbPerAcreAtBearing × qualityFactor × yieldFactor))` |
| Training system must be published | pass | source-verified | `establishBlock` `:407-409`; handler `registry/perennial-blocks.ts:212-222` |
| `thinFruit` validates finite 0–100 | pass | source-verified | `perennial-blocks.ts:581-583` → `VALIDATION_ERROR` |
| Thin window for peach is 90–150 | pass | source-verified | `PERENNIAL_PROFILES.peach.thinStartDay/EndDay` `:150-151`; `inWindow` `:371-373`; `perennial-blocks.ts:584-586` → `PRECONDITION_FAILED` |
| Once per crop year | pass | source-verified | `perennial-blocks.ts:587-589` — `block.lastThinYearIndex === clock.yearIndex` → `PRECONDITION_FAILED`; the stamp is written by `applyBlockWork` (`:603-607`) |
| Paid through `applyBlockWork` | pass | source-verified | cost = `max(1, round(acres × 30_000))` (`:590-593`); `applyBlockWork` (`:611-645`) posts `labor` debit / `cash` credit once and updates `finance.cashCents` |
| Insufficient cash refused | pass | source-verified | `perennial-blocks.ts:594-596` `INSUFFICIENT_FUNDS` |
| Default load is the profile target | pass | source-verified | `establishBlock` `:448` sets `cropLoadPct: profile.targetCropLoadPct` (60 for peach) |
| Caller cannot bypass the overload penalty | pass | source-verified | `cropLoadPct` is only written by `establishBlock`, `thinFruit` (constrained 0–100) and the block state invariant (`invariants-extra.ts:590-591`, 0..100). In `perennialBlockFactor` (`:1484-1486`) any load above 60 multiplies by `1 − min(0.25, (load − 60) × 0.005)`, i.e. up to a 20% penalty at 100; the penalty is consumed by `harvestBlock`, so a high load cannot be escaped by naming a different price or grade |
| Handler schema admits `cropLoadPct` and `fieldId` | pass | source-verified | `registry/perennial-blocks.ts:301-360`; `REQUIRED_TOOL_ARGS.thin_perennial_fruit` (`registry.ts:608`); snake alias `crop_load_pct` generated from the fallback key list (`registry-types.ts:251-262`) |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | `thin_perennial_fruit` (order 146.8, `field_work`, phase `M/A/E`) on top of the training-system schema of `establish_perennial_block` |
| Schema | Closed hand-written `inputSchema` requiring `fieldId|field_id` and `cropLoadPct` (number), plus `dry_run` |
| Availability predicate | phase `M`/`A`/`E`; `perennialCapacityGate(state, 'thin')` (2 owner hours) |
| Handler | `registry/perennial-blocks.ts:301-360`; echoes `careWindowData` on both success and failure |
| Engine mutation | `thinFruit` → `applyBlockWork` (`perennial-blocks.ts:565-645`) |
| Scheduler / Night caller | none (synchronous direct mutation) |
| Persisted state | `perennialBlock.lastThinYearIndex`, `lastThinDay`, `cropLoadPct` |
| Observation / alert | thin alert (`perennial:thin:<fieldId>`) clears once `lastThinYearIndex === yearIndex`; `perennialBlockView` reports `cropLoadPct`, `targetCropLoadPct`, `thinDue` |
| Ledger / NAV settlement | one `labor` debit / `cash` credit; the block structure value is unchanged |
| Key symbols | `TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS`, `thinFruit`, `applyBlockWork` |

## Notes

- The thinning cost and the overload penalty are both real. For peach at bearing
  age with the default load (60) the factor stays at the ~0.92 base; at load 100
  the penalty is 0.8× and drives the grade toward US No. 2.
- `thinFruit` rounds the accepted value: `Math.round(cropLoadPct)` (`:607`); a
  fractional input 59.6 becomes 60.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/perennial-blocks.test.ts`; not re-run.
