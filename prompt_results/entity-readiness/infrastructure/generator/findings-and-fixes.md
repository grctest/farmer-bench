# Findings and fixes — generator

Ranked Critical / High / Medium / Low. All are `source-verified`. No Critical finding was established from source alone.

## G-01 (High) — Two registration routes install the same generator capacity at 28× different prices, and they stack

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:178-185`; `src/farmbench/engine/automation-assets.ts:227-238`; `src/farmbench/engine/automation-profiles.ts:148-152`; `src/farmbench/engine/power-system.ts:98-99,456-500`.
- **Why it matters:** registering a `generator` infrastructure asset costs 100,000c and calls `installGenerator(…, 20 kW, 100 L)`. Buying the `generator_auto_transfer` automation asset costs 2,800,000c and calls `installGenerator(…, 20 kW, 200 L)`. `installGenerator` is additive, so doing both yields 40 kW / 300 L. An agent can obtain essentially the automation generator's capacity for 1/28 of the price, and stack capacity up to 100 assets. This is economically exploitable and makes the two "distinct" entities numerically entangled.
- **Fix:** make the infrastructure generator a *passive* asset that does not call `installGenerator` (capacity/fuel owned only by the automation asset), or price the registration from the same published generator basis and make `installGenerator` idempotent per physical unit (replace, not add). Publish one capacity authority.
- **Positive regression:** registering the infrastructure generator alone does not create 20 kW of backup; buying the automation generator creates exactly 20 kW/200 L once.
- **Negative regression:** a repair of an existing generator does not change kW/fuel; a second automation purchase adds its own profile once.

## G-02 (High) — `infrastructureOverdueDays` over-counts one full year per year

- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/engine/infrastructure-service.ts:103-115`.
- **Why it matters:** with `dueDay = 100`, inspecting on year 0 day 100 yields 365 overdue days on year 1 day 100, so Night risk for a full-condition generator is `min(0.9, 365*0.002)=0.73`. The annual clock is effectively meaningless and spuriously fails maintained generators.
- **Fix:** compute elapsed days since the last inspection/registration and subtract the annual interval (see pump P-03).
- **Positive regression:** inspect day 100 year 0 → overdue 0 at day 100 year 1.
- **Negative regression:** never inspected → overdue grows monotonically and risk caps at 0.9.

## G-03 (Medium) — One failed generator disables all backup capacity

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/power-system.ts:120-131`.
- **Why it matters:** `generatorInfrastructureFactor` returns 0 if *any* generator asset is failed or below 20, so a farm with two units loses backup entirely when one fails. The function models a single unit's availability, not a fleet's.
- **Fix:** sum capacity over healthy units and compare to installed load, or return the fraction of healthy registered capacity.
- **Positive regression:** two generators, one failed → `powerAvailable` still true when the healthy kW covers load.
- **Negative regression:** the only generator failed → `powerAvailable` false during outage.

## G-04 (Medium) — No ordinary condition wear for infrastructure generators

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts:15-53`.
- **Why it matters:** condition changes only on Night failure, storm or flood. A generator that never draws a failure stays at 100 and the 100-day inspection has nothing to detect.
- **Fix:** wear infrastructure assets monthly alongside structures/manure facilities.
- **Positive regression:** a year of runtime leaves condition below 100.
- **Negative regression:** repair restores 100 without double wear in the same night.

## G-05 (Medium) — Inspection-detected failure skips the −15 condition penalty

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:3108` vs `:3129`; inspection at `:902-913`.
- **Why it matters:** the tool sets `failed`, then Night skips it, so only Night-initiated failures lose 15 condition.
- **Fix:** apply the loss in the inspection path when it sets `failed`, or restructure so the loss is applied once regardless of origin.
- **Positive regression:** inspect → defect → exactly one 15-point loss.
- **Negative regression:** Night failure → exactly one 15-point loss.

## G-06 (Medium) — Infrastructure status and observation do not disclose generator fuel

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:373-398`; `src/farmbench/engine/observe-views.ts:1873-1881`.
- **Why it matters:** the prompt's stage 1 requires `get_infrastructure_status` to expose fuel, but fuel is only in `PowerState`, visible via `get_power_status`. The tick observation asset view also omits overdue days and enabling tools. An agent watching only the infrastructure surface cannot see the reserve that determines whether backup works.
- **Fix:** include `generatorFuelL`, `generatorKw`, `outageDaysRemaining` and `lowReserve` for generator kind in the infrastructure status/observation, sourced from `extendedSystems.power`; add `overdueDays`/`enablingTool` to the observation assets.
- **Positive regression:** a generator at 80 L with 20 kW reports `lowReserve:false`; at 1 L reports the reserve alert alongside.
- **Negative regression:** absent power seam → generator row still reports condition/due day without throwing.

## G-07 (Low) — Power-continuity NAV bucket is opt-in and must not be credited by default

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/power-system.ts:198-211`; `src/farmbench/engine/run-config.ts:306-316`.
- **Why it matters:** the prompt warns that `extendedSystems.power.availabilityFactor` is documented as having no producer. A producer (`applyPowerAvailabilityBucket`) now exists, but only when `runConfig.enablePowerAvailabilityBucket === true`. In a standard run the bucket is absent and neutral, so it must not be counted as a generator benefit.
- **Fix:** document the opt-in explicitly in the generator/scoring docs; if the bucket should be live by default, enable it and add invariant coverage.
- **Positive regression:** with the flag on, an outage with usable backup yields a factor between 0 and 1 and moves NAV once.
- **Negative regression:** with the flag off, NAV is byte-identical with or without the power seam.

## G-08 (Low) — Storm/flood caps are module-private

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:122,125`.
- **Why it matters:** `MAX_STORM_STRUCTURE_DAMAGE_PCT`/`MAX_FLOOD_EXPOSURE_DAMAGE_PCT` are named authorities in docs but are not exported, so tests and consumers cannot import them.
- **Fix:** export both constants.
- **Positive regression:** imported values are 40 and 15.
- **Negative regression:** severity 0 remains a strict no-op.

## G-09 (Low) — Failed-generator notices repeat every night

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:3162-3225`.
- **Why it matters:** failure notices are not suppressed (unlike due notices), so a failed generator emits generic + kind notices nightly.
- **Fix:** suppress per asset per year or until failure state changes.
- **Positive regression:** one failed generator yields at most one generic + one kind notice per year.
- **Negative regression:** a newly failed unit still notifies immediately.
