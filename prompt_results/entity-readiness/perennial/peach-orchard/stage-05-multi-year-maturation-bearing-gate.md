# Stage 5 — Multi-year maturation and the bearing gate

**Verdict: partially functional (horizon honesty preserved).** Evidence class:
`source-verified` plus source-derived arithmetic.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_perennial_block` registered once, schema requires field id (`tools/registry/perennial-blocks.ts:358–421`). |
| Reachable | Pass | Reachable in M/A/E; correctly returns `NOT_BEARING` while juvenile. |
| Executed | Pass | Age gate evaluated in `harvestBlock` before any lot mint. |
| Effective | Pass | Gate depends on persisted `establishedYearIndex` and profile `bearingAgeYears`. |
| Observable | Pass | `yearsToBearing`, `horizonYears`, `bearsWithinHorizon`, `nextHarvestYearIndex` in status and observation; `noMonetizationPath` in profiles. |
| Settled | Partial | No in-horizon harvest/sale exists for peach, so this stage cannot settle inside a scored run. |
| Repeatable | Partial | A multi-year attempt is required to reach bearing; not verifiable in this source-only audit. |

## Complete trace

- **Tool / schema:** `harvest_perennial_block` (order 150.5, domain `field_work`, phase
  `M/A/E`), handler passes `context.seed` (default `'farmbench'`) into `harvestBlock`.
- **Age arithmetic:** `age = clock.yearIndex - block.establishedYearIndex + 1`
  (`engine/perennial-blocks.ts:980`); `age < profile.bearingAgeYears` → `NOT_BEARING`
  (981). Peach `bearingAgeYears = 3` (153). A block established in year Y has age 1 in Y,
  2 in Y+1, 3 in Y+2.
- **Same-day guard:** `clock.yearIndex === establishedYearIndex && clock.day <=
  establishedDay` → `NOT_BEARING` (982–987), so a same-day strawberry block cannot mint
  a saleable crop.
- **Horizon honesty:**
  - `PERENNIAL_RUN_HORIZON_YEARS = ceil(DAYS_PER_CROP_YEAR / 365) = 1` (110).
  - `perennialBlockView` (1552–1600) publishes `ageYears`, `yearsToBearing`,
    `horizonYears`, `bearsWithinHorizon` and `nextHarvestYearIndex`. For a peach block
    established in year Y, `yearsToBearing = 2` and `bearsWithinHorizon = 2 <= 1 = false`.
  - `get_perennial_profiles` publishes `noMonetizationPath: bearingAgeYears > 1` and
    `inHorizonSaleOutlet: null` for peach (`tools/registry/perennial-blocks.ts:589–591`).
  - `get_perennial_status` publishes `paybackBeyondHorizon: true` with an explicit warning
    (669–689) and a top-level `horizonWarning` (699–701).
  - `perennialPaybackAlerts` adds a `perennial:<fieldId>:payback` alert
    (`observe-alerts.ts:1112–1136`) with enabling tool `get_perennial_profiles`
    (`observe-alerts.ts:4591`).
- **Settlement consequence:** because the horizon is one crop year, no peach lot can be
  minted in a single 365-day run. This is a source-derived impossibility, not a runtime
  observation. The block is honestly a capital/NAV play: NAV structure is credited at
  establishment and released at removal.
- **Finding:** PP-01 (High, intentional/horizon-bound) — see `findings-and-fixes.md`.
- **Evidence class:** source-verified for the gate and disclosures; source-derived for
  the one-year impossibility. No runtime probe performed.
