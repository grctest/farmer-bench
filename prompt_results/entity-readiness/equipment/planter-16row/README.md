# The 16-row planter — FarmBench individual-entity audit

Static (source-verified) audit of `planter_16row` ("Planter (16-row)") against
`prompts/plan-prompt/equipment-15-planter-16row.md`. Re-derived from current
source on 2026-12-29. No runtime probe was executed (see [verification.md](verification.md)).

## Verdict

**Fully functional (structurally)** — every finding flagged by the original
audit is now implemented and verified (see the "Implementation status" section
of [findings-and-fixes.md](findings-and-fixes.md)). The core plant-to-stand loop
for `planter_16row` is wired end to end (catalog → acquisition → attachment →
work order → scheduler → completion → stand/compaction → wear/service/repair →
resale/auction), and every prompt-named anchor resolves.

- Technical support: **complete with named semantics** — 9/9 findings
  implemented and verified; the planter's own condition now scales planting
  throughput, leased units deliver calibration-fresh, the no-till coulter has a
  residue effect, planting bookings expose the 9 ac/h seed buffer, the
  underpowered refusal carries structured hp data, and `calibrate_equipment` is
  idempotent within the day.
- Economic result: **not re-probed** — no fixed-seed dispatcher run was
  executed; a source+unit-level verification cannot assert profitability.

## Findings (original audit — all addressed; see implementation status in [findings-and-fixes.md](findings-and-fixes.md))

| ID | Severity | Finding |
|---|---|---|
| F-P16-01 | Medium | Planter's own condition does not scale planting rate (`plant` excluded from `conditionScalingAttachment`). |
| F-P16-02 | Medium | A **leased** planter carries no calibration stamp, so it is overdue from day 0. |
| F-P16-03 | Medium | `no_till_coulter` is option-only (weight + price); it adds no no-till capability. |
| F-P16-04 | Medium | No seed buffer sized by 9 ac/h; requirement is target population × field acres. |
| F-P16-05 | Low | Three exported auction constants (`AUCTION_HOURS_SCALE`, `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`) have zero callers; live auction uses the shared appraisal basis. |
| F-P16-06 | Low | `zoneStandPlanterParity` is exported with zero callers. |
| F-P16-07 | Low | Underpowered tractor and capability mismatch share `IMPLEMENT_INCOMPATIBLE`; only the reason string disambiguates. |
| F-P16-08 | Medium | A used planter's `fullConditionValueCents` is the new list price, so buying used is immediately ~1.7 M c underwater versus a 3.41 M c purchase. |
| F-P16-09 | Low | `calibrate_equipment` has no once-per-interval guard; repeated same-day calls re-charge 1 h each. |

Resolved / do-not-re-report (confirmed in current source): COMMON-06
(`recommendationId` fallback), COMMON-08 (`lay_up_machine` live), invariants run
post-invoke, F-EQ-02 (odometer unconditional), planter stand/options + calibration
labour pay, CAP-OBS (width/speed/ac-h on `get_machinery_status`), and the six-night
cold-exposure cap (present: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`).

## Report contents

- [verification.md](verification.md) — seed/ruleset/opening/horizon record, evidence-class legend, anchor sweep
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fix + regression scenarios
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Evidence classes: `source-verified` for every material claim in this pass.
  No `runtime-probed` claims; no `committed-artifact` claims were relied on.
- Every `src/...ts#symbol` was checked for file presence, export status and live
  callers; zero-caller exports are called out explicitly.
- Design intent was re-read from `lat.md/` (non-test docs) plus root `README.md`
  and `CHANGELOG.md`; no `plans/` or `deferred/` files were used for status.

