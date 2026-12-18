# Stage 3 — Training system and crop load

**Result: fully functional. Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ ·
Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓.

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| Four training systems exist and are admitted | `perennial-blocks.ts#TRAINING_SYSTEMS` (`open_center`, `vertical_shoot`, `pergola`, `spur_pruned`); `#isTrainingSystem` | source-verified | pass |
| Factors change yield and establishment cost | `#TRAINING_SYSTEM_FACTORS`: 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92; costFactor in `#perennialBlockValueCents`, yieldFactor in `#harvestBlock` | source-verified | pass |
| `thinFruit` finite 0–100, window, once/year | `perennial-blocks.ts#thinFruit` lines 579–587: `VALIDATION_ERROR` for non-finite/<0/>100; `inWindow(day, 105, 165)` for cherry; `lastThinYearIndex === clock.yearIndex` guard | source-verified | pass |
| Crop load persists and is bounded | `#applyBlockWork` patches `cropLoadPct: Math.round(cropLoadPct)`; `invariants-extra.ts:537-538` bounds 0–100 | source-verified | pass |
| Overload cannot be bypassed | `perennialBlockFactor` multiplies `1 − min(0.25, (load − target) × 0.005)` when `load > target` (target 68 for cherry); the value is read from the persisted block, never from caller args at harvest | source-verified | pass |
| Thin is paid and single-posted | `#applyBlockWork` debits `labor`, credits `cash`, recomputes cash; cost `acres × thinCostCentsPerAcre` (28,000¢/ac for cherry) | source-verified | pass |

## Complete trace

- **Public tool / exact schema:** `thin_perennial_fruit` (order 146.8, domain
  `field_work`, phase `M/A/E`) with properties `fieldId`/`field_id`,
  `cropLoadPct: number`, `dry_run`, and `allOf` required groups for field id and
  `cropLoadPct`. `establish_perennial_block` carries
  `trainingSystem`/`training_system` aliases with a required alternative.
  `REQUIRED_TOOL_ARGS` lists `establish_perennial_block` system groups and
  `thin_perennial_fruit: [['fieldId','field_id'], ['cropLoadPct']]`.
- **Registration and availability:** both entries in
  `tools/registry/perennial-blocks.ts#perennialBlockToolEntries` once, no
  availability predicate, no placeholder; provider-visible through
  `providerVisibleTools`/`exportToolSchemas`.
- **Handler:** thin invoke reads `numberArg(input,'cropLoadPct', NaN)`, applies
  `perennialCapacityGate(state,'thin')`, calls `thinFruit`, and attaches
  `careWindowData(state, fieldId, 'thin')` (`expectedWindow`, `windowOpen`,
  `nextOpenDay`) to both success and rejection results. Establish handler
  validates crop/system before charging.
- **Engine mutation:** `thinFruit` loads the block, validates amount/window/
  once-per-year/cash, then `applyBlockWork` writes `lastThinYearIndex`,
  `lastThinDay`, `cropLoadPct` and posts one `labor`/`cash` ledger pair.
  `perennialBlockValueCents` applies the establishment `costFactor` at creation;
  `harvestBlock` applies the `yieldFactor`.
- **Scheduler / Night caller:** none — synchronous; owner-hour cap uses the
  same `OWNER_OPERATOR_BANDS.maxHoursPerDay` as the scheduler's daily cap.
- **Persisted state and invariants:** `block.cropLoadPct`,
  `block.lastThinYearIndex`, `block.lastThinDay`, ledger/cash;
  `invariants-extra.ts:530-546` bounds crop load and validates history.
- **Observation / alert:** `perennialBlockView` exposes `cropLoadPct` and
  `targetCropLoadPct` into `buildObservation`; `perennialBlockAlerts` emits
  `perennial:thin:<fieldId>` with the thinning window and enabling tool;
  `get_perennial_profiles` publishes the four systems and factors.
- **Ledger / NAV settlement:** `labor`/`cash` posting once per successful thin;
  establishment `equipment`/`cash` posting includes the training cost factor.
- **Exact source symbols:** `perennial-blocks.ts#TRAINING_SYSTEMS`,
  `#TRAINING_SYSTEM_FACTORS`, `#thinFruit`, `#applyBlockWork`,
  `#perennialBlockFactor`, `#perennialBlockValueCents`, `#harvestBlock`.

## Notes

No finding. A caller cannot lower crop load below the target to avoid the
overload penalty as a yield *bonus* — the factor has no underload credit, and
the persisted load is read by the harvest factor, not a caller-supplied value.
For cherry the target is 68; the overload haircut is capped at 25%.
