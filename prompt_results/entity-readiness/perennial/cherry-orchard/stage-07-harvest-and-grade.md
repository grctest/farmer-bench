# Stage 7 — Harvest and grade

**Result: not reachable in 365 days; settlement mechanics source-verified.
Gates:** Exposed ✓ · Reachable ✗ (PC-01 in-horizon) · Executed ✓ (conditional on
bearing) · Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓ (across
years only).

**Evidence class:** source-verified for mechanics; the in-horizon impossibility
is source-derived arithmetic, not a runtime probe.

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| Grade thresholds and factors | `harvestBlock` lines 1017–1024: `qualityFactor >= 0.85 → 'US No. 1'` (1), `>= 0.7 → 'US No. 2'` (0.85), else `'sample'` (0.65) | source-verified | pass |
| Lot minted with deterministic id | `lotId = FRUIT-<fieldId>-<yearIndex>`; lot carries `productId`, `quantity`, `unit: 'lb'`, `valueCents`, `grade`, `fruitSaleBasis` | source-verified | pass |
| Age gate respected | `NOT_BEARING` for age < 5; cherry cannot be harvested in a 365-day run (PC-01) | source-verified | pass / unreachable in-horizon |
| No double harvest per year | field-level `lastPerennialHarvestYearIndex === clock.yearIndex` → `ALREADY_HARVESTED`; real yield-history row for the year also blocks; `DUPLICATE_LOT` check on lot id | source-verified | pass |
| Score/advisory bounded to 4 | `#recordBlockYield` clamps score to ≤1, marks advisory, `.slice(-MAX_BLOCK_YIELD_HISTORY)` (4); `invariants-extra.ts:539-543` | source-verified | pass |
| No lot or cash on failure | every rejection returns no replacement state; lot is appended only on the success path | source-verified | pass |

## Complete trace

- **Public tool / exact schema:** `harvest_perennial_block`, domain
  `field_work`, phase `M/A/E`, closed schema `fieldId`/`field_id`, `dry_run`,
  required field-id alternative; `REQUIRED_TOOL_ARGS.harvest_perennial_block`.
- **Registration and availability:** single entry at order 150.5 in
  `#perennialBlockToolEntries`, no placeholder, no state prerequisite; the
  `NOT_BEARING` gate is an engine rejection, not a hidden availability filter.
- **Handler:** invoke applies the owner-hour capacity gate, calls
  `harvestBlock(state, fieldId, state.clock, context.seed)`, charges owner hours
  on success, and forwards rejection codes; `DUPLICATE_LOT` →
  `PRECONDITION_FAILED` with `reason`.
- **Engine mutation:** on success, `qualityFactor =
  perennialBlockFactor(field, clock, seed)`, training `yieldFactor`,
  `quantityLb = max(1, round(acres × 10,000 × qualityFactor × yieldFactor))`,
  grade/gradeFactor, `unhaircutValueCents = round(quantityLb × 90 × gradeFactor)`;
  for cherry (non-provisional) `valueCents = unhaircutValueCents`. Records a
  real yield observation, backfills skipped bearing years, stamps the field's
  last-harvest year, and appends the lot.
- **Scheduler / Night caller:** no work order; the harvest is a synchronous
  tool action. The bearing age is computed from the Night-advanced clock.
- **Persisted state and invariants:** `state.inventory` lot,
  `block.yieldHistory` (≤4), `field.lastPerennialHarvestYearIndex`; invariants
  validate block history bounds and lot identity/uniqueness.
- **Observation / alert:** harvest result reports `lotId`, `quantityLb`,
  `grade`, `qualityFactor`, `saleRedirect: ['sell_perennial_fruit']` and the
  instant-sale basis; `perennialBlockAlerts` emits a harvest alert for a
  bearing block with no real record after the thin window.
- **Ledger / NAV settlement:** harvesting itself posts no cash — the lot carries
  book value until stage 8's sale; NAV sees the lot through the inventory
  bucket and the block structure through `structures` (stage 9).
- **Exact source symbols:** `perennial-blocks.ts#harvestBlock`,
  `#perennialBlockFactor`, `#recordBlockYield`, `#backfillSkippedYears`,
  `#FRUIT_INSTANT_SALE_BASIS`, `#MAX_BLOCK_YIELD_HISTORY`;
  `tools/registry/perennial-blocks.ts` harvest invoke.

## Notes

For a hypothetical multi-year cherry harvest at bearing age with timely care,
`qualityFactor ≈ 0.25 + 5/(5×1.5) = 0.917` times noise 0.97–1.0 → 0.889–0.917,
so grade US No. 1 is reachable; this is a source-derived expectation, not a
simulated outcome. No cherry lot is claimed to have been created in this audit.
