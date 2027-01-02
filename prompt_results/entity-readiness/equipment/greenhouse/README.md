# Greenhouse entity audit (FarmBench)

Audit of the `greenhouse` protected-cultivation seam for
`prompts/plan-prompt/equipment-38-greenhouse.md`, re-derived from the current
source tree on 2026-12-29.

## Overall verdict

**Implemented and verified (all 13 findings closed).**

- **Technical support: functional.** The field seam (`field.greenhouseClimate`),
  the single `manage_greenhouse` surface, nightly climate/humidity drift and
  mode-scaled energy all run live. The previously dead or partial paths are now
  enforced: zoned settlement applies the greenhouse disease penalty and the
  protected yield lift (F-01), scouting pressure tracks humidity/degree-hour
  pest pressure (F-02), a heater fault removes the cover's frost buffer (F-04),
  the climate tool advertisement is closed (F-11), the first scout after enable
  works and the three-day cadence remains (F-09), IPM actions consume owner
  hours and under-cover releases price covered acres (F-06), transplant bench
  capacity scales with covered acres (F-07), nightly energy cost is observable
  (F-08), and protected structures repair directly without a loader construct
  order (F-03/F-13).
- **Economic result: not established, and source-derived arithmetic points
  negative on the standard 40-acre opening field.** A greenhouse costs
  6,000,000 c for 1 covered acre, earns only `1 + 0.35 × (1/40) = 1.00875`
  yield on the opening field, and a heating night costs 2,400 c scaled 1–2×.
  A 20,000-cell transplant batch reaches only ~14 % of a 40-acre stand on the
  3,500 seeds/ac crops (pumpkin, dry bean); the bench ceiling now scales with
  covered acres (100,000 cells/covered acre).

## Evidence classes used

- `source-verified` — read from the current `src/` and `lat.md/` tree in this
  pass.
- `committed-artifact` — a committed unit test in
  `tests/unit/entity-readiness/equipment-greenhouse.test.ts`.
- `runtime-probed` — **none**. No fixed-seed dispatcher probe was run (the
  operator did not authorize one; `bun test` and the full check chain were not
  run).
- `historical` — no prior-report claims were relied on.

Fixed seed/ruleset/scenario/horizon for any probe that is later run:
`seed = "equipment-greenhouse"`, default ruleset, standard opening scenario
(`F-001`, 40 ac), 365-day horizon (the seed used by the committed greenhouse
test file).

## Stage results at a glance

| # | Stage | Outcome |
|---|---|---|
| 1 | Identity, catalog and acquisition | Functional |
| 2 | Capability and compatibility | Functional with gaps |
| 3 | Best and worst conditions | Partially functional |
| 4 | Settings and calibration | Partially functional |
| 5 | Operation and capacity | Partially functional |
| 6 | Wear, service and breakdown | Partially functional |
| 7 | Repair and parts | Degraded (recovery friction) |
| 8 | Winter, cold and storm exposure | Partially functional |
| 9 | Interaction with crops and storage | Partially functional |
| 10 | Resale, auction and NAV | Functional (no auction path) |
| 11 | Failure modes and recovery | Functional with gaps |
| 12 | Profit, invariants and repeatability | Technically repeatable; economics negative |

## Files

- [verification.md](verification.md) — method, symbol inventory, evidence log
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes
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

## Scope

In scope: `field.greenhouseClimate`, `manage_greenhouse` and
`greenhouseToolEntries`, `enableGreenhouseClimate` / `setGreenhouseClimate` /
`advanceGreenhouseNight` / `greenhouseDiseaseFactor`, `scoutGreenhouse` /
`releaseGreenhouseBeneficials` / `serviceGreenhouseClimate`, transplants,
`PROTECTED_STRUCTURES`, storm/flood exposure, `repair_structure`,
`sell_structure`, and the observation/ledger/NAV/invariant seams they touch.
Out of scope: field-crop genetics, livestock nutrition, elevator logistics and
the rest of the farm.
