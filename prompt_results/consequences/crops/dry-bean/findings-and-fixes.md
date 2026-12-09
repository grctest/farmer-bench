# Findings and fixes — dry bean

## Resolved since prior audit

No prior `prompt_results/` for dry bean were found; nothing to reconcile.

## Findings

### D1 — Pod-shatter loss ignores field acres (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/crop-quality.ts:2104`–`2114`; `input.acres` is used only as a
  positive guard at line 2111, and `raw = Math.min(DRY_BEAN_SHATTER_MAX_LB, past * 12)` at line 2112.
- Why it matters: every field loses at most 400 lb per day-rate curve regardless of size, so a
  10-acre field and a 1,000-acre field settle the same absolute shatter pounds. On large fields the
  loss is economically negligible; on small fields it is disproportionate. The parameter name
  `acres` and the unit `lb` imply a per-acre rate.
- Fix: scale by acres, e.g. `Math.min(DRY_BEAN_SHATTER_MAX_LB * acres, past * 12 * acres)`, or
  rename the constant to a per-field cap and document it.
- Positive regression: two fields of 10 and 100 acres left 5 days past the deadline settle shatter
  in proportion to acres.
- Negative regression: a field harvested on day 234 settles zero shatter.

Re-verified: `crop-quality.ts:2093-2114` (source-verified) - `input.acres` is only a positive guard
at `:2111` and the curve is `Math.min(DRY_BEAN_SHATTER_MAX_LB, past * 12)` at `:2112`. Scope note:
the live call sites are the whole-field harvest (`crop-completion-harvest.ts:1128`) and the alert
(`observe-alerts.ts:1347`); the zoned harvest path (`harvestZone`) never calls it (NEW-01), so in
standard zoned runs this magnitude defect currently has no settlement effect.

### D2 — Pound lots flow through bushel-named settlement parameters (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/elevator.ts:916`, `:1034`.
- Why it matters: dry bean is priced per lb at 35¢; the parameters are `quantityBu`/
  `priceCentsPerBu`. The product is correct, but the naming invites a future bushel conversion
  using the 60 lb/bu test weight.
- Fix: rename to unit-neutral names or add a unit discriminant.
- Positive regression: settle a 2,000 lb lot at 35¢/lb and assert the pound product.
- Negative regression: assert no test-weight multiplication on the path.

Re-verified: `elevator.ts:916-1015`, `:1034-1072` (source-verified). The ticket is unit-agnostic
arithmetic (`quantityBu x priceCentsPerBu`), and `settlementTicketForLot` applies the bushel
moisture fail-closed rule only when `lot.unit` is `bu` or undefined (`:1049-1055`), so a lb lot is
not converted by a test weight today - the risk is purely the parameter naming.

## New findings (enhancement pass)

### NEW-01 - Zoned harvest bypasses the dry-bean settlement surface and the dated window (High)

- **Evidence class:** source-verified.
- **Location:** `registry-work-order-harvest.ts:263-265` (zoned early return), `:326-370` (dated
  window, whole-field only); `zone-fanout.ts:276-351` (`planHarvestFanout` gates only stand,
  failed status, maturity and PHI); `crop-zone-commit.ts:433-579` (zone harvest commit);
  `crop-zones.ts:991-1159` (`harvestZone`).
- **Why it matters:** every field in standard mode carries opening zones (`lat.md/crops.md:7`), so
  `createZonedHarvestWorkOrder` handles all harvests and the whole-field path is legacy. The zoned
  path never calls `dryBeanPodShatterLb`, `sclerotiniaTimingGrade`, moisture/delay-loss settlement,
  the continuous-corn ceiling, harvest nutrient export, or the Sep 20-Oct 20 window. `harvestZone`
  prices at a reference price with a fixed 0.97 efficiency, `daysDelayed` default 0, and
  `moisturePct` from input (not supplied by the commit), so a wet, late, Sclerotinia-damaged lot can
  settle like a clean one. This is the same root cause the synthesis records for
  winter-wheat/soybean/canola/sunflower (`WW-C02`/`SBA-01`/`CAN-01`/`SUF-01`), where it is graded
  Critical; here it is graded High because the dry-bean outlets still dock persisted lot moisture
  after the lot exists.
- **Exact fix:** make `harvestZone` consume the same settlement inputs as `applyHarvestCompletion`
  (shared helper: moisture, delay days, shatter, Sclerotinia grade, rotation context, nutrient
  export), and apply the dated window in `planHarvestFanout` or the zoned booking path. Do not add
  four per-crop edits; fix the shared zone-harvest helper with the flower overlay as a branch
  (same resolution rule as the synthesis).
- **Positive regression:** zoned dry-bean field, harvest on day 250 at 20% moisture after a
  sunflower year → lot carries moisture, shatter pounds, and no better than US No. 2; cash is below
  the current zoned settlement for the same stand.
- **Negative regression:** clean, timely zoned harvest inside the window → settlement equals the
  whole-field path for the same stand within integer rounding.

### NEW-02 - Unharvested-history marker is never written, so the dry-bean carryover and alert are unreachable (High)

- **Evidence class:** source-verified.
- **Location:** `field-history.ts:669-685` (`withPlantingHistoryQuality`, no production caller),
  `:694-698` (`UNHARVESTED_HISTORY_MARKERS` includes `dry_bean`), `:711-722`
  (`hasUnharvestedHistoryMarker`), `:750-782` (`unharvestedCarryoverFitnessFactor`);
  `crop-completion-harvest.ts:150-170` (the only grain history writer always passes a yield);
  `crop-completion.ts:821-833` (carryover read); `observe-alerts.ts:1062-1077` (alert read).
- **Why it matters:** the marker requires a history row with `yieldPerAcre === undefined`, but every
  writer of a dry-bean year passes a number (harvest yield, cover N credit, flower cut). The
  planting-row helper that would create a yield-less row has no caller, so a dry-bean stand left
  unharvested leaves no row at all: the 6% carryover haircut and the "unharvested_dry_bean" alert
  can never fire. This is the same root cause as corn C-01.
- **Exact fix:** seed the planting row (`withPlantingHistoryQuality` or a dedicated
  `recordPlantingForCarryover`) in `applyPlantCompletion` for every crop, and generalize the alert
  mapping in `observe-alerts.ts:1064` (see corn NEW-01).
- **Positive regression:** plant dry beans, never harvest, cross day 365, plant dry beans again →
  next planting fitness ≤ 0.94 and the alert names `unharvested_dry_bean`.
- **Negative regression:** harvested dry-bean season → no marker, fitness 1 from this path.

### NEW-03 - Zone harvest lot id is not year-unique (Medium)

- **Evidence class:** source-verified.
- **Location:** `crop-zones.ts:1131` (`lotId = L-<field>-<zone>-<crop>[-cutN]`), consumed by
  `crop-zone-commit.ts:537-556`; uniqueness is asserted in `invariants.ts:1270-1273`.
- **Why it matters:** a second dry-bean harvest of the same zone in a later year reuses the lot id while the old lot may still be in inventory (dry beans are `storage_sensitive` and can be carried). Duplicate inventory ids then trip `state contains duplicate inventory lot IDs` and fail the tick. The three-year rotation interval keeps the collision outside a 365-day horizon, hence Medium; the same defect is Critical for `soybean` (`SBA-02`).
- **Exact fix:** include `yearIndex` (or a persisted harvest sequence) in the zone lot id, e.g.
  `L-<field>-<zone>-<crop>-Y<year>`.
- **Positive regression:** harvest the same zone-crop in two years with the first lot still held →
  two distinct ids and the invariant passes.
- **Negative regression:** a single harvest still yields the documented `L-<field>-<zone>-<crop>`
  shape for flowers' cut suffix.

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| D1 | Confirmed (magnitude defect; zoned path bypasses it) | `crop-quality.ts:2093-2114`; `crop-completion-harvest.ts:1128` |
| D2 | Confirmed (naming only; no test-weight multiply today) | `elevator.ts:916-1015`, `:1034-1072` |
| NEW-01 | Added (High) | `registry-work-order-harvest.ts:263-265`, `:326-370`; `crop-zone-commit.ts:433-579`; `crop-zones.ts:991-1159` |
| NEW-02 | Added (High) | `field-history.ts:669-685`, `:694-698`, `:750-782`; `crop-completion-harvest.ts:150-170` |
| NEW-03 | Added (Medium) | `crop-zones.ts:1131`; `invariants.ts:1270-1273` |

Counts: 2 confirmed / 0 corrected / 0 invalidated / 3 new. No runtime probe was run; all
dispositions are source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONE-LOTID` - Zone harvest lot ids are year-scoped. Source: `engine/crop-zones.ts`. Test: `tests/unit/engine/enh-zone-lot-id.test.ts`.
- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
