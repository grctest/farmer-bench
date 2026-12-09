# Findings and fixes — controlled-drainage-retention farmer

Counts: Critical 0, High 0, Medium 2, Low 2 (original Medium 1 plus NEW-01).

## FB-CD-01 [Medium] — Retention models controlled drainage, not a blocked outlet

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/water-operations.ts:703-716`
  (`controlledDrainageRetention`) and `src/farmbench/engine/tile-drainage.ts:185-203`
  (`effectiveDrainageCoefficientMmPerDay`).
- **Why:** Retention grows with `currentDay - outletSetDay` for
  `outletControl === 'controlled'` and saturates at 0.6. A *blocked* outlet is a
  different flag and gets a fixed `0.25` derate (`tile-drainage.ts:192`) that
  never grows with days blocked. The lens ("blocked outlet retains a growing
  share") is therefore only satisfied for controlled mode, and the two knobs
  can disagree (e.g. controlled + blocked multiplies 0.6-retained flow by 0.25).
- **Exact fix:** Unify the semantics: either have `outletBlocked` also accrue a
  retention share from a persisted `blockedSinceDay`, or rename the lens
  behavior to controlled drainage and document that blocking is a fixed
  derate. Add a `blockedSinceDay` field set by the block action.
- **Positive regression:** block outlet on day 1, unblock on day 20 → retention
  higher on day 20 than day 2.
- **Negative regression:** free outlet → retention exactly 0; unblocked →
  no retention from blocking.
- **Re-verified:** `controlledDrainageRetention` returns `min(0.6, 0.35 + min(age,30)/100)` for controlled
  mode only (`water-operations.ts:712-715`), blocked multiplies by `0.25` (`tile-drainage.ts:192`)
  (source-verified). Fix is a product decision and valid as written; see NEW-01 for the current-day bug in
  the effective-coefficient consumer.

## FB-CD-02 [Low] — No fixed-seed open-vs-retained counterfactual

- **Evidence class:** source-verified (absence); economics not re-probed.
- **File/symbol:** repo-wide; path via `src/farmbench/engine/scoring.ts#computeNav`.
- **Why:** The work-window/yield cost claim cannot be checked without paired
  seeded runs, which were not authorized.
- **Exact fix:** Add a scripted pair (same seed; outlet free vs controlled) that
  reports trafficable days, yield and NAV.
- **Positive regression:** wet seed → free outlet has more workable days.
- **Negative regression:** dry seed → identical outcomes.
- **Re-verified:** no such paired lens exists in `COUNTERFACTUAL_LENSES`/`COLD_START_LENSES` or the scripted
  scenarios (grep `outletBlocked|outletControl` finds no counterfactual); path to NAV is indirect
  (source-verified).

## FB-CD-03 [Low] — Ponding observation ignores outlet management

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/tile-drainage.ts:346-354`
  (`wetSpotPondingDays`).
- **Why:** It reads `field.tile.drainageCoefficientMmPerDay` (design), not
  `effectiveDrainageCoefficientMmPerDay(field)`, so a blocked or controlled
  outlet does not change the published ponding estimate even though it changes
  real drainage.
- **Exact fix:** Use `effectiveDrainageCoefficientMmPerDay(field)` in the
  `drainedShare` term.
- **Positive regression:** same field, blocked outlet → ponding estimate rises.
- **Negative regression:** as-new free outlet → unchanged from today.
- **Re-verified:** `wetSpotPondingDays` uses the design coefficient at `:348` (source-verified).
- **Improved fix:** fix NEW-01 first or pass the clock day in; otherwise switching to the effective
  coefficient bakes in a frozen 35% retention and still does not reflect the growing share. Then the
  positive regression holds for both blocked and controlled outlets.

## New findings (enhancement pass)

### NEW-01 [Medium] — Effective drainage coefficient freezes controlled-outlet retention at 35%

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/tile-drainage.ts:8-18` (`outletControlFactor`), `:185-203`
  (`effectiveDrainageCoefficientMmPerDay`), `:491-496` (`tileBlowoutProbability`).
- **Why:** `effectiveDrainageCoefficientMmPerDay(field)` calls `outletControlFactor(field)` with no
  `currentDay`, so `controlledDrainageRetention` receives `field.outletSetDay ?? 0` as "today" and always
  computes age 0 → retention 0.35. The advertised growth to 0.6 with days since setting is therefore
  invisible to every consumer of the effective coefficient (night drainage capacity, ponding,
  blowout probability), while the per-field weather tick passes the real `clock.day`
  (`agronomy-field-weather.ts:308-311`) and applies the growing value. Two different retention numbers
  for the same field on the same day.
- **Exact fix:** thread the current day (or the `SimClock`) through `effectiveDrainageCoefficientMmPerDay`
  and `tileBlowoutProbability` to `outletControlFactor`, with one default only for pure callers. Add a test
  that effective flow falls as a controlled outlet ages.
- **Positive regression:** controlled outlet at day 20 yields a lower effective coefficient than at day 2.
- **Negative regression:** a free outlet and an unset `outletSetDay` behave exactly as today.

## Enhancement pass summary

| Finding | Disposition | Note |
|---|---|---|
| FB-CD-01 | Confirmed | Controlled grows; blocked is a fixed 0.25 derate. |
| FB-CD-02 | Confirmed | No paired seeded counterfactual. |
| FB-CD-03 | Confirmed | Design coefficient at `tile-drainage.ts:348`; improved fix depends on NEW-01. |
| NEW-01 | New (Medium) | `effectiveDrainageCoefficientMmPerDay` never sees the current day, so retention is frozen at 0.35. |

Counts: confirmed 3, corrected 0, invalidated 0, new 1. Runtime not re-probed.

Fix assessments: FB-CD-01 valid (product decision between unified semantics and renamed lens). FB-CD-02 valid.
FB-CD-03 needs improvement - it depends on NEW-01, otherwise it bakes a frozen 35% into the ponding estimate.
NEW-01 valid.

Collisions: FB-CD-03 and NEW-01 both touch the effective-coefficient reader; land NEW-01 first. FB-CD-01's
semantics change also affects `tileBlowoutProbability`, which reads the same retention helper.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB-CD-01 | Medium | OPEN | Controlled outlet retention grows `min(0.6, 0.35 + min(age,30)/100)` (`water-operations.ts:703-716`) while `outletBlocked` is a fixed 0.25 derate (`tile-drainage.ts:192`); the lens asks whether retention grows with days blocked (prompt §3.2, caveat at line 52). No register fix. |
| FB-CD-02 | Low | OPEN | No paired open-vs-retained lens exists in `COUNTERFACTUAL_LENSES`/`COLD_START_LENSES` or the scripted scenarios (grep of `src/farmbench/runner` for outlet/drainage finds no counterfactual); add a scripted pair reporting workable days, yield and NAV. |
| FB-CD-03 | Low | DUPLICATE | `prompt_results/agent-readiness-v6/tile-drainage-farmer/findings-and-fixes.md#IC-63-2` - `wetSpotPondingDays` reads the design coefficient at `tile-drainage.ts:346-349`. |
| NEW-01 | Medium | DUPLICATE | `prompt_results/entity-readiness/infra/controlled-drainage-outlet/findings-and-fixes.md#FD-01` - `effectiveDrainageCoefficientMmPerDay` calls `outletControlFactor(field)` with no day (`tile-drainage.ts:193`), and the blowout helpers pass `outletSetDay` as "now" (`:492-495`). |
<!-- closure-pass:end -->
