# 12 — Profit, invariants and repeatability

## Scope verdict

**Technical support: source-verified for the complete loop (with F-01 open).**
**Economic viability: negative standalone in a 365-day run.** Runtime not
re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Fixed-seed 365-day year exists | Pass | source-verified | `runTick` + `createSchedulerSystem`; `DAYS_PER_CROP_YEAR = 365` |
| 2,800,000¢ capital | Pass | source-verified | profile / purchase ledger |
| 160,000¢/yr maintenance | Pass | source-verified | `chargeAutomationAnnualMaintenance` (pro-rated in install year) |
| Recurring labour | Pass | source-verified | 0.1 h/day × 1,800¢/h = 180¢/day (`DIRECT_LABOUR_CENTS_PER_HOUR`) |
| Fuel cost | Pass | source-verified | 1 L/night × 135¢/L on carried outage nights |
| 0 h/day labour saved | Pass | source-verified | profile `hoursSavedPerDay: 0`; net savings 0 |
| Own rule effect | Notice-only | source-verified | `AUTOMATION_ASSET_EFFECTS.generator_auto_transfer = 'notice_only'` |
| Second season persists condition/rule | Pass | source-verified | persisted state has no year-boundary clearing |
| Invariants on tick/snapshot | Pass | source-verified | `assertStateInvariants` / `assertLeverageState` |
| Runtime 365-day run | Not probed | — | not authorized in this pass |

## Source-derived 365-day arithmetic (seed `farmbench`, horizon 365)

| Line | Annual cost / effect | Basis |
|---|---:|---|
| Capital (one-time) | 2,800,000¢ | profile `capitalCents` |
| Annual maintenance (day-1 install) | 160,000¢ | `annualMaintenanceCents`; stamp once per year |
| Paid residual labour | 65,700¢ | `0.1 h/day × 1,800¢/h × 365` |
| Fuel (expected) | ~0–405¢ | 1 L/night × 135¢/L; background outage roll 0.25/yr × 3 nights, plus storm/power-outage events |
| Service (per outage wear) | up to 160,000¢ | `automationRepairCostCents`; with F-01 the accrual is 2× per outage night when the `security` rule is bound |
| Direct revenue | 0¢ | no ledger credit path for the asset |
| Indirect value | only while other powered assets exist | `powerAvailable` prevents their Night pause during an outage |

Fixed recurring cost (excluding fuel/service) is **225,700¢/yr**. Even
before service, the asset must prevent far more than that in lost output to
pay back. With one `auto_feeder` the avoided labour value of a carried night is
`(1.5 − 0.5) h × 1,800¢ = 1,800¢/night`; even at an optimistic 3-night outage
every year that is 5,400¢/yr. A robotic milker (`(4 − 1.5) h × 1,800 =
4,500¢/night`) would need roughly 50 outage nights per year to break even. On a
farm with no other powered assets, the generator is pure cost.

A standing `security` rule is not a return stream: its Night effect is
explicitly `notice_only`, and the switch is armed by the purchase, not by the
rule.

## Repeatability and invariants

- **State persistence:** `extendedSystems.automationAssets.assets`,
  `extendedSystems.power`, and `state.automation.rules` are plain persisted
  state. Nothing in the year boundary clears them. `conditionPct`,
  `installedYearIndex`, `installedDay` and `lastMaintenanceYearIndex` survive
  into year 1; the next annual maintenance charges again because the stamp
  differs from `clock.yearIndex`.
- **Invariants:** `assertLeverageState` is part of `assertStateInvariants`
  (`invariants.ts` line 156), which runs post-tick (`tick.ts` line 122) and at
  scheduler/tick boundaries. It bounds the asset count (20), kind, condition
  0..100, dates, maintenance stamp and power-seam fields.
- **Settlement once:** annual maintenance uses `lastMaintenanceYearIndex`;
  labour upkeep uses the per-day ledger once key; purchase/service/resale are
  synchronous tool calls; `sellAutomationAsset` and `buyAutomationAsset` each
  post one balanced entry.
- **Repeatable cycle:** a second season can re-run the same path; the asset
  can be serviced and the rule re-used. The loop does not mint or reset state
  on the year boundary.
- **Not probed:** a fixed-seed 365-day dispatcher run would be required to
  turn this source-verified reconciliation into a runtime result; it was not
  authorized here.

## Technical vs economic result

- **Technical support:** the end-to-end loop is present and source-verified,
  with Medium defect F-01 (double wear) and Low findings F-02–F-06.
- **Economic viability:** negative standalone; positive only as optional
  insurance for a portfolio of powered automation assets whose avoided
  opportunity cost exceeds 225,700¢/yr plus fuel and service.

**Post-implementation (2026-12-30):** F-01–F-06 are implemented and verified
with the focused regression suite. The technical support result is now fully
functional; the standalone economic result is unchanged. See
`findings-and-fixes.md#Implementation status`.
