# Stage 12 — Profit, invariants and repeatability

## Fixed-seed setup

| Item | Value |
|---|---|
| Seed | `'farmbench'` |
| Ruleset | `realism_v1` |
| Opening | canonical opening farm (`buildStartingState`) |
| Horizon | 365 days × 4 phases (1,460 ticks) |
| Runtime probe | **not run** — arithmetic below is source-derived |

## Technical support vs economic viability

**Technical support: supported end to end in source, with the Medium
inconsistency SC-M1 and the Medium cost-framing issue SC-M2.** The asset can
be bought (400,000¢), bound with a `security` rule, executed at Night with
power, worn 1 point per executed Night, serviced back to 100, and read by the
live `theftNight` posting via `theftDeterrenceFactor`. The camera's own Night
effect is honestly notice-only; the real effect is the 0.25 theft-deterrence
share. No caller can forge the factor, and no failed path mints cash or
inventory.

**Economic viability: not viable in one 365-day season at current pricing.**

Source-derived reconciliation (camera only; no other controls or patrols):

| Line | Cents / year | Basis |
|---|---|---|
| Capital | −400,000 (one-off) | `AUTOMATION_ASSET_PROFILES.security_camera.capitalCents` |
| Annual maintenance | −30,000 | `chargeAutomationAnnualMaintenance` (pro-rated in install year) |
| Wear-driven repairs (bound all year) | −90,000 in year 1 (3 × 30,000 restores at condition 0); ≈−109,500/yr steady state | 1 condition/Night, `useAutomationAsset`; `automationRepairCostCents` |
| Theft deterrence | +1,875 | one low-severity theft (2,500¢ base) × (1 − 0.25) |
| Still-required labour | 0 | `labourHoursStillRequiredPerDay: 0`; `chargeAutomationLabourNight` posts nothing |
| 0.1 h/day capacity credit | +65,700 shadow (not cash) | 0.1 × 1,800¢/h × 365, via `overheadReserveHoursForState` |

- Payback on theft alone: 400,000 ÷ 1,875 ≈ **213 years**.
- Payback even if the 0.1 h/day capacity were fully priced at 1,800¢/h and
  annual maintenance were the only cost: 400,000 ÷ (67,575 − 30,000) ≈
  **10.6 years**, and the released capacity is not cash.
- The cheapest way to get any benefit is to leave the camera unbound (SC-M1):
  it still supplies the 0.25 share and never wears, so no repair cost is
  incurred; the only recurring cost is the 30,000¢/yr annual maintenance.
- Because the camera hits 0% after 100 executed Nights, a bound camera is
  **not deterring** after day ~100 unless serviced; a theft event after that
  point yields zero saving.
- The `theft` catalog event's `annual_probability: 0.05` is effectively one
  event per year on a seeded day with fixed severity `low` (`events.ts:784-801`),
  so the 1,875¢ saving is the realistic upper bound without another theft
  source.

## Invariants and repeatability

- `assertLeverageState` (`state/invariants-extra.ts:393`) checks the asset cap
  (20), `conditionPct ∈ [0, 100]`, `installedYearIndex ≤ current year`,
  `installedDay ∈ [1, 365]`, `lastMaintenanceYearIndex ≤ current year`, and
  the power seam bounds. `assertAdvancedSystemsState` checks the rule list.
  Both run from `assertStateInvariants` (`state/invariants.ts:256`) and the
  per-tick summary tier.
- The asset record, the rule list and the sequence high-water
  (`programsState.funds.automation_asset_seq`) are persisted state.
- In a second season the same record persists: condition continues from where
  it stopped (no reset), `installedYearIndex < clock.yearIndex` makes
  `chargeAutomationAnnualMaintenance` charge the full 30,000¢ again on the
  first Night, the rule binding is still present (and the camera can still be
  serviced or replaced), and the duplicate-purchase guard still refuses a
  second camera.
- The 0.1 h/day capacity credit is counted for any installed asset without
  checking condition, so a worn-out camera still releases the 0.1 h/day into
  the overhead reserve (SC-M9).

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| Capital / maintenance / power / labour values | `automation-profiles.ts:58-165` | source-verified |
| Wear/repaired cost math | `automation-assets.ts:268-295`, `:549-600`, `automation-profiles.ts:170` | source-verified |
| Theft base and deterrence share | `transfers-night.ts:220-228`, `farm-security.ts:63,508` | source-verified |
| Theft event cadence | `events.ts:784-801`, `events.json:68` | source-verified |
| Capacity credit derivation | `automation-assets.ts:437-470`, `scheduler/capacity.ts:551` | source-verified |
| Invariants and persistence | `invariants-extra.ts:393`, `invariants-advanced-systems.ts:167`, `invariants.ts:256` | source-verified |

## Outcome

**Partially functional** — technically supported in source; economically
non-viable; no runtime success claimed.

