# Findings and fixes - flood waterlogging

Ranked Critical / High / Medium / Low. Every finding is source-verified at file:line.
No runtime probe was authorized, so no finding is runtime-probed.

Counts: Critical 0, High 0, Medium 3, Low 5.

## FLO-01 - Tile drainage is applied at full daily capacity every quarter-day tick

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/agronomy-field-weather.ts:317`-`320`
  (`tileDrainageForSoilWater` without `hours`), `src/farmbench/engine/tile-drainage.ts:206`-`217`
  (default `hours = 24`), `agronomy-field-weather.ts:321`-`329` (`updateSoilWithFlux` with
  `hours: 6`, four phases/day).
- Why: the tile removes up to one full design day of water on each of four daily phases while
  excess water exists, i.e. up to 4x the design coefficient per day. Waterlogging duration and
  trafficability reopening are therefore faster than calibrated, and the drainage benefit is
  overstated.
- Exact fix: pass `hours: 6` (or the phase window) at `agronomy-field-weather.ts:317`, matching
  the soil flux interval.
- Regression, positive: over one day a design tile removes at most one design day of excess.
- Regression, negative: the Night `DRAINAGE_NIGHT` notice and drainage/post-drain WFPS readouts
  keep their shape; no RNG draw changes.

## FLO-02 - The calibrated major-flood band is not wired to settlement

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/calibrated-weather.ts:333`-`341` (`major_flood`:
  `lowlandYieldLoss [1,1]`, `zeroTrafficabilityDays [14,21]`), `:473`-`482`,
  `src/farmbench/engine/events.ts:370`-`373`,
  `src/farmbench/catalog/data/events/events.json:50`-`57` (`duration_ticks: 12`).
- Why: `majorFloodDurationTicks` is used only when a flood event is armed through
  `armCatalogEvent`; natural flood rolls use the catalog's 12 ticks (3 days), and the
  lowland yield loss band is never read anywhere. The calibrated severity therefore does not
  govern the flood the agent actually experiences.
- Exact fix: resolve flood duration through `majorFloodDurationTicks(PHASES_PER_DAY)` for every
  flood event (roll and arm), and price `lowlandYieldLoss` in `applyFloodAssetExposure` or a
  stand-loss term.
- Regression, positive: a natural flood lasts the calibrated 14-21 days (midpoint 17.5) and
  lowland yield loss is priced.
- Regression, negative: other event durations and the compound campaign scheduling are
  unchanged.

## FLO-03 - A blown-out tile can reopen a field

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/tile-drainage.ts:407`-`412` (fast path returns true before
  blowout/outlet checks), `:416`-`427` (effective coefficient only used above the threshold).
- Why: for soil water between the 0.85 wet gate and the 0.95 threshold, `tileReopensField`
  returns true whenever a tile record exists - even if `tileBlowout` is set or the outlet is
  blocked. Agronomy ORs it with `isTrafficable` (`src/farmbench/engine/agronomy.ts:1433`), so a
  broken tile bypasses the traffic gate exactly in the wet band.
- Exact fix: return `false` before the fast path when `field.tileBlowout === true` or
  `field.outletBlocked === true`.
- Regression, positive: broken drainage cannot reopen wet ground; repair becomes necessary.
- Regression, negative: a healthy tile's behavior and the seeded blowout roll are unchanged.

## FLO-04 - The flood playbook `pump` action is a notice-only no-op

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/emergency-response.ts:51`-`64` (pump priced 3,000c),
  `:254`-`276` (`applyPlaybookAssetEffect` has no `pump` branch and returns state).
- Why: the agent pays 3,000c for an action that changes no state; only the containment count
  (and thus the missed-deadline loss) benefits.
- Exact fix: add a `pump` branch that lowers `field.drainage.pondDepthMm` (or adds a bounded
  drainage credit) for the flood's fields, behind the existing once key.
- Regression, positive: every paid action has a settlement-visible effect.
- Regression, negative: the once-key ledger and other playbooks are unchanged.

## FLO-05 - `applyReplantFieldCompletion` has no production caller

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/water-operations.ts:813`-`846`.
- Why: its wrapper `replantFieldWorkOrderAlias` is uncalled and not registered; the equivalent
  effect is live through `applyPlaybookAssetEffect` (`emergency-response.ts:216`-`250`), so the
  symbol implies a second replant authority that does not exist.
- Exact fix: delete both functions, or register the alias as a water-operations action that
  delegates to the playbook effect.
- Regression, positive: one replant authority.
- Regression, negative: `replant_squeeze` playbook hashes are unchanged.

## FLO-06 - Pond depth is not a trafficability input

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/soil.ts:464`-`474`, `:677`; persisted at
  `src/farmbench/engine/agronomy-field-weather.ts:391`.
- Why: the agent sees `pondedMm`, but `isTrafficable` decides from soil water/WFPS only. In
  most ponded states the soil is also saturated, so this is a gap rather than a bypass, but the
  reason text does not reflect the visible water.

## FLO-07 - `get_drainage_risk` uses regional rain for blowout probability

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/observability.ts:2467`-`2474` versus
  `src/farmbench/engine/agronomy-field-weather.ts:177`-`181`.
- Why: the readout computes `blowoutProbabilityForField` from `weatherForRead` (regional)
  while settlement rolls from field-local weather, so the forecast probability can differ from
  the draw actually used.
- Exact fix: resolve weather with `weatherForField` and the field's profile in the readout.

## FLO-08 - No committed evidence that drainage/flood response pays

- Severity: Low
- Evidence class: source-verified
- Where: `README.md:3` (all published seeds unprofitable); no paired drainage lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts`.
- Why: the persona's profit claim is unmeasured, and a proxy lens would not test it.
- Exact fix: after FLO-01/FLO-02, add a paired drained-versus-undrained, prompt-versus-late
  response counterfactual and publish its NAV delta.

Positive regression: the drainage/response edge is evidenced on a fixed seed.

Negative regression: existing reference attempts and hashes are unchanged.
