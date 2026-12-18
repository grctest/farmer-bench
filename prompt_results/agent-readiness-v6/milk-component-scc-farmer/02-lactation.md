# Stage 2 — Lactation

**Verdict: Partially functional.**

Daily milk is a live Wood curve evaluated on the Night tick and at collection, with a
1.15 factor for three milkings and a 15% per-missed-session debit. Dry-off at day 245
is enforced by the Night tick; the manual `dry_off` handler is the weak point (sets day
305 and deletes held milk with no dump notice or ledger loss).

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `manage_livestock action=collect|dry_off` (`livestockToolEntries` at `src/farmbench/tools/livestock/livestock.ts:88`; `MANAGE_LIVESTOCK_ACTIONS` at `registry-livestock.ts:3597`); `manage_dairy action=bind_tank|service_cooler` (`animal-care.ts:1922`) | source-verified |
| Reachable | Pass | collect requires a delivered, non-leased, in-service `milking_parlor` or a bound serviced robot (`registry-livestock.ts:1282-1325,1436-1477`); failures return `PREREQUISITE`/`PARLOR_OVER_CAPACITY`/`PARLOR_BUSY`/`MACHINE_OUT_OF_SERVICE` with enabling tools. `dry_off` is economy-gated at ≥200 days (`registry-livestock-husbandry.ts:132-175`) | source-verified |
| Executed | Pass | `collectLivestock` (`registry-livestock.ts:1194`); Night `advanceHerdForTick` (`livestock-tick.ts:1036-1105,1589-1612`); `productUnitsPerHead` (`livestock-tick-helpers.ts:497-564`); `dailyMilkKg` → `woodLactationYieldLbPerDay` (`dairy-operations.ts:153-165`, `calibrated-livestock.ts:363-377`) | source-verified |
| Effective | Pass (code) | Curve = Wood `a·t^b·e^(-ct)` with peak inside days 50-60, zero at day 0 and past day 305; 85-100 lb/day peak band; `missedMilkingFactor` 1 − 0.15×missed; TMR ×1.1; mastitis ×max(0.4,1−0.2×cases); parlor condition factor; SCC rises with missed sessions and bedding pressure. No second yield penalty from mastitis risk (`livestock-tick.ts:1072-1104`) | source-verified |
| Observable / recoverable | Partial | `get_herd_status` publishes `lactationDay`, `milkingsPerDay/ Today`, `missedMilkings`, `lastMilkDay`, `drum`/`DRY_OFF` notice; manual `dry_off` returns `milkForgoneKgPerDay`/`feedSavedCentsPerDay`. But `dryOffEconomics` is not used by the Night tick | source-verified |
| Settled / durable | Partial | Collected units book an inventory lot at catalog value (`registry-livestock.ts:1772-1799`); the Night accrual is `productUnits` on the herd. Manual dry-off sets `productUnits: 0` with no disposal posting (`registry-livestock-husbandry.ts:177-184`) | source-verified |
| Repeatable / economical | Not re-probed | 305-day curve not executed. Source arithmetic: 365-day horizon minus 283-day cow gestation leaves 82 days to calve for a full first lactation; buying a lactating cow is the reachable route | source-verified (arithmetic) / not re-probed |

## Full trace

1. **Acquire**: `buy_livestock species=dairy_cow` may seed lactation; restocking
   preserves shared lactation state (`lat.md/livestock.md#Dairy and processing`).
2. **Milking prerequisite**: `buy_machine milking_parlor` (28-day lead) or
   `buy_automation` robot; `manage_dairy action=bind_tank` binds the delivered
   `bulk_tank`; `manage_dairy action=service_cooler` sizes removal to ambient heat
   (`dairyBootstrapPath`, `dairy-operations.ts:68-121,266-293`).
3. **Collect**: `manage_livestock action=collect product=milk` → `collectLivestock` →
   parlor/robot gate → session/stalls/worker → condition/calibration → bound tank
   serviceability → occupancy → milk hold → withdrawal → per-cow `saleGateForHerd` →
   `milkAndBlock` (SCC/tank) → `deriveMilkComponents` + `milkComponentPricing` →
   lot at catalog value → parlor wear and milking wage
   (`registry-livestock.ts:1252-1835`).
4. **Night**: `advanceHerdForTick` increments `lactationDay`, decays SCC 25%/night
   when no mastitis, resolves missed sessions from `milkingsToday`, adds seeded
   mastitis from missed milkings and bedding staleness, and raises `DRY_OFF` at the
   245/246 boundary (`livestock-tick.ts:1036-1126`).
5. **Yield**: `productUnitsPerHead` calls `dailyMilkKg` with the genetics-adjusted
   `dairyPeakYieldKgForHerd`, applies `(1 − tankDumpShare)` and divides by 4
   (`livestock-tick-helpers.ts:536-564`; `livestock-tick.ts:1598-1604`).
6. **Dry-off**: `dairyDryOffDue(day)` = `day >= 305 − 60` (`calibrated-livestock.ts:447-456`);
   `shouldDryOff` defaults to the same 60-day dry period (`dairy-operations.ts:1109-1117`).
7. **Ledger/NAV**: collect posts `inventory` debit / `livestock_sales` credit;
   parlor wear and wages post their own entries; Night full dump posts `losses` when
   `tankDumpShare >= 1` (`livestock-tick.ts:627-650`).
8. **Invariants**: `herd.lactationDay` is a non-negative safe integer and `mastitis`
   a non-negative safe integer (`invariants-livestock.ts:115-119`).

## Findings and leads

- **Medium (MF-10)**: manual `dry_off` at day `d` sets `lactationDay: 305` rather than
  `DAIRY_DRY_OFF_LACTATION_DAY` (245) and zeroes `productUnits` without a dump notice
  or loss, so held milk disappears silently (`registry-livestock-husbandry.ts:177-184`).
  Fix: set the dry-off day from `dairyDryOffDue` and post `dumpedMilkLossCents` for the
  removed bucket.
- **Low**: collect prices the SCC block with `calibratedPeakYieldKg()` while the tick
  uses `dairyPeakYieldKgForHerd` (`registry-livestock.ts:1680` vs
  `livestock-tick.ts:1600`). The block decision ignores yield, so this is cosmetic.
- **Historical lead (not current)**: the prior note "dry-off alert at day 305
  (`dryPeriodDays = 0`)" no longer matches source; the default is now 60 → 245.

## Not verified

No 305-day lactation, parlor lead-time or manual dry-off was executed (`not re-probed`).
Whether a purchased lactating cow actually clears the 82-day first-lactation window
on seed 1 is arithmetic only.
