# Stage 5 — Multi-year maturation and the bearing gate

**Result: partially functional (PC-01). Gates:** Exposed ✓ · Reachable ✓ ·
Executed ✓ · Effective ✓ · Observable ✓ · Settled/durable partial (block state
persists across a tick/year boundary, but no cherry sale can settle inside one
run) · Repeatable partial (the second cycle is a multi-year path outside the
365-day attempt).

**Evidence class:** source-verified arithmetic; **no runtime probe**.

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| `NOT_BEARING` while age < bearing age | `perennial-blocks.ts#harvestBlock` lines 980–987: `age = clock.yearIndex − block.establishedYearIndex + 1`; `if (age < profile.bearingAgeYears) return NOT_BEARING`; cherry = 5 | source-verified | pass |
| Establishment-day guard | `#harvestBlock`: same year and `clock.day <= establishedDay` → `NOT_BEARING` | source-verified | pass |
| Scored horizon is one crop year | `#PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365) = 1`; `core/calendar.ts#DAYS_PER_CROP_YEAR = 365` | source-verified | pass |
| Cherry cannot bear inside one run | within a single 365-day run `clock.yearIndex − establishedYearIndex + 1 ≤ 1 < 5`; source-derived impossibility, not a runtime claim | source-verified | pass (impossibility) |
| Horizon honesty is published | `get_perennial_profiles` marks cherry `noMonetizationPath: true`, `inHorizonSaleOutlet: null`; `perennialBlockView.bearsWithinHorizon = yearsToBearing <= horizonYears` (4 ≤ 1 → false); `observe-alerts.ts#perennialPaybackAlerts` | source-verified | pass |
| Block state persists across tick/year boundary | care stamps and `yieldHistory` are fields on `field.perennialBlock`; `invariants-extra.ts:530-546` validates them on every validated tick | source-verified | pass statically |

## Complete trace

- **Public tool / exact schema:** `harvest_perennial_block` (order 150.5, phase
  `M/A/E`, `fieldId`/`field_id`, `dry_run`); `get_perennial_profiles` (order
  150.85, phase `'*'`, read-only). Required-argument alternatives for harvest:
  `[['fieldId','field_id']]`.
- **Registration and availability:** both single entries in
  `#perennialBlockToolEntries`, no `available`/`prerequisite`, no placeholder.
- **Handler:** harvest invoke applies `perennialCapacityGate(state,'harvest')`,
  passes `context.seed` (always supplied by `dispatcher.ts:1543`) to
  `harvestBlock`, and forwards engine codes (`NOT_BEARING`, `ALREADY_HARVESTED`,
  etc.) unchanged; `DUPLICATE_LOT` is normalized to `PRECONDITION_FAILED`.
- **Engine mutation:** on success `harvestBlock` records a real yield history
  row, backfills skipped bearing years, stamps
  `field.lastPerennialHarvestYearIndex`, and appends a fruit lot. On the
  juvenile gate it returns `{ ok: false, code: 'NOT_BEARING' }` and mutates
  nothing.
- **Scheduler / Night caller:** none for the harvest gate itself. Night passes
  advance the clock; the five-year gate is evaluated against the new
  `clock.yearIndex`, so a multi-year attempt would mature in year 4
  (0-based `establishedYearIndex + 4`).
- **Persisted state and invariants:** `block.establishedYearIndex`,
  `establishedDay`, `yieldHistory`, `field.lastPerennialHarvestYearIndex`;
  validated by `invariants-extra.ts#assertCropAnimalCareState` and the field/id
  checks in the hub.
- **Observation / alert:** `perennialBlockView` publishes `ageYears`,
  `yearsToBearing`, `horizonYears`, `bearsWithinHorizon`, `nextHarvestYearIndex`
  and a `nextTool` of `end_day` while juvenile; the payback alert states
  "horizon ends before bearing" for cherry.
- **Ledger / NAV settlement:** no harvest posting while `NOT_BEARING`; the
  block's NAV structure persists (stage 9).
- **Exact source symbols:** `perennial-blocks.ts#harvestBlock`,
  `#PERENNIAL_RUN_HORIZON_YEARS`, `#perennialBlockView`,
  `#PERENNIAL_PROFILES.cherry.bearingAgeYears`;
  `tools/registry/perennial-blocks.ts#get_perennial_profiles`;
  `observe-alerts.ts#perennialPaybackAlerts`.

## Finding PC-01 / CH-01 (High) — tracked product decision

The gate and its disclosure are correct and honest, but they make every cherry
harvest and sale unreachable in the only scored horizon. Report technical
support (gate works) separately from economic viability (no cherry revenue path
exists in a single run). `CHANGELOG.md` records this as an unresolved product
decision ("perennial bearing horizon"). Exact fix and regression scenarios in
[findings-and-fixes.md](findings-and-fixes.md). This conclusion is
**source-verified arithmetic**, not a runtime probe.
