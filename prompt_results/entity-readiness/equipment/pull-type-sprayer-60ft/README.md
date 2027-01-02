# Pull-type sprayer (60 ft) — FarmBench individual-entity audit

Audit of the `sprayer_pull_60ft` machine ("Pull-type sprayer (60 ft)") against
`prompts/plan-prompt/equipment-16-pull-type-sprayer-60ft.md`. Re-derived from the
current source tree on 2026-12-29. Evidence class **source-verified** throughout;
no dispatcher probe was run (see `verification.md`).

## Verdict

**Functional — all flagged findings implemented and verified (2026-12-29 audit, implementation completed 2027-01-02)**

> Implementation update: every finding previously reported as a gap is now enforced in the engine, with regression coverage in `tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts`. A bare tractor cannot bind a spray order (`SPRAYER_REQUIRED`), a spray on bare ground returns `NO_CROP`, the short-tank path returns `INVENTORY_SHORT` with `missingL`, over-application is charged once (inventory) and overlap once (cash, RTK-keyed), the sprayer's own condition scales its work rate, and each winter charges its own lay-up. See `findings-and-fixes.md` → "Implementation status" for the per-finding evidence. The original audit text below is retained verbatim.

The implement is catalogued once, purchasable/leasable with a 7-day lead, binds
to a 75 hp tractor when the agent configures it, is charged through the tractor's
fuel, wears/breaks/repairs/lays up, carries the 180-day sprayer calibration and
its over-application/overlap waste, is consumed by `spray_field` →
`applySprayWorkOrder` → agronomy/harvest settlement, and is valued/auctioned and
counted in NAV. However, several gates the prompt treats as core-loop are
bypassable or missing: a bare tractor can execute a spray order without the
sprayer attached (which also bypasses the 75 hp gate, sprayer wear and the
calibration-waste cash posting), a spray can book on bare ground with no crop,
there is no chemical/water tank buffer (and the inventory shortfall does not
persist a queued order), the over-application penalty is double-charged, overlap
waste is keyed to calibration rather than guidance, the sprayer's own condition
never slows spray work, and the pollinator gate is global and free.

### Technical support (source-verified)

- Catalog, acquisition, lead time, attachment, tractor fuel, wear, breakdown,
  service, repair, lay-up, cold exposure, calibration, spray-to-crop completion,
  resale, auction, ledger and NAV wiring all resolve to live callers.
- Open technical defects: PTS-60-01, -02, -03, -04, -05, -06, -07 (Medium within
  the list), plus the Low items below.

### Economic result

Not established. No fixed-seed season was executed (a dispatcher probe was not
authorised). Source arithmetic shows the cost paths exist (chemical value,
over-application cash waste, calibration worker-hours, fuel on the tractor,
repair quote, lay-up 8,500¢) but profitability of a 365-day sprayer cycle is
unproven.

## Audited scenario

- seed: `'7'` (the seed the entity-readiness tests use)
- ruleset: `realism_v1` (default, `src/farmbench/engine/run-config.ts`)
- opening state: `buildStartingState(catalog)` — proving-farm 40-acre lease,
  starting fleet containing `sprayer_pull_60ft` at condition 60 and
  `utility_tractor_75` at condition 65
- horizon: 365 days (4 phases/day)

## Findings summary

| Id | Severity | One-line finding |
|---|---|---|
| PTS-60-01 | High | A bare tractor can run a spray order without the sprayer attached, bypassing the 75 hp gate, sprayer wear and calibration consequences |
| PTS-60-02 | High | `spray_field` does not require a crop stand; spraying a bare field bypasses stage gates and still books chemistry |
| PTS-60-03 | Medium | No chemical/water tank buffer on the sprayer; short inventory returns `QUEUED` without persisting a work order |
| PTS-60-04 | Medium | Overdue-sprayer over-application is charged twice (extra inventory at completion plus a cash waste debit) |
| PTS-60-05 | Medium | Overlap waste is keyed to calibration overdue, not to RTK/guidance lapse |
| PTS-60-06 | Medium | The pull-type sprayer's condition never scales its 7 ac/h work rate |
| PTS-60-07 | Medium | Pollinator gate is global, free and unvalidated; standard mode only records a violation |
| PTS-60-08 | Low | Calibration costs one unpriced owner-hour, has no cash charge and no once-per-interval guard |
| PTS-60-09 | Low | One lay-up charge protects two winters |
| PTS-60-10 | Low | Auction age-depreciation constants are dead; hammer capped at NAV + 10% (one-sided noise) |
| PTS-60-11 | Low | Sprayer identity is an `equipmentId.includes('sprayer')` substring, not catalog `kind` |
| PTS-60-12 | Low | Closed `spray_field` schema omits `attachmentId`; binding requires a separate `configure_machine` call |
| PTS-60-13 | Low | Opening sprayer NAV persists at 600,000¢ (25% haircut) while the anchor is 800,000¢; acceptance test asserts 800,000¢ |
| PTS-60-14 | Low | `duplicateEquipmentAcquisition` refuses a second unit of the same equipment id |

## Report contents

- [verification.md](verification.md) — what was checked, what could not be
- [findings-and-fixes.md](findings-and-fixes.md) — full findings with fixes and regressions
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

