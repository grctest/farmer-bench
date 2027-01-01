# Prompt: The pasture and grazing-lease farmer

Static audit report for `prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md`. Re-derived from current source on 2026-12-29.

## Verdict

**Fully functional** — the rotational grazing-lease loop is reachable through the public tool surface. All open findings F1–F15 are implemented and covered by targeted dispatcher/engine regression tests. Economic viability was not runtime-probed in this remediation.

- **Technical support:** every stage of the loop now has a working public path: lease creation (per-acre and species-derived AUM), paddock establishment and release, pasture assignment, fence inspection/repair, rotation/rest, live paddock grazing, water heating, stocking density, field-status orientation and lease settlement/termination.
- **Economic result:** not runtime-probed. The fixed-seed season profitability column remains a runtime measurement, not a source claim.

## Current technical summary (post-remediation)

| Area | Result | Evidence |
|---|---|---|
| Leasing | Functional — per-acre and species-derived AUM leases, silent-override reporting, unknown-field refusal and termination cleanup | regression tests F2/F5/F10/F15 |
| Paddock enabling | Functional — `establish_paddock` exports `acres`/`residualCm`; `remove_paddock` provides cap recovery; opening paddocks can be created | regression tests F3/F4 |
| Rotation / rest | Functional — vacated paddock rest is Night-owned; occupying herd can continue grazing; re-entry still respects 21-day rest | regression tests F7/F12 |
| Growth / recovery | Functional — Night rest/regrowth/parasite decay unchanged; field intake is proportional across eligible fields | regression test F1 |
| Stocking | Functional — shared pasture/paddock denominator aggregates grazing herds; confined herds excluded | regression tests F14 |
| Reserves / condition | Functional — field pasture is bypassed for paddock herds; paddock heater feeds the live water authority | regression tests F8/F9 |
| Settlement / NAV | Functional — rent, termination cleanup and liability paths verified at source/regression level | existing lease/NAV tests + F5 test |
| Repeatability | Functional for the audited public loop — all blockers removed; full-year economic repeatability still requires a fixed-seed run | summary |

## Findings at a glance (post-remediation)

| Id | Severity | Status | Summary |
|---|---|---|---|
| F1 | Medium | Implemented and verified | Multi-field `pastureIntake` now debits every eligible field proportionally |
| F2 | Medium | Implemented and verified | `lease_pasture` reports overridden/clamped inputs in `ignoredArgs` |
| F3 | Medium | Implemented and verified | Public `remove_paddock` releases empty paddocks; cap has a recovery path |
| F4 | **Critical** | Implemented and verified | `establish_paddock` provider schema exposes `acres`/`residualCm`/`forageKgHa` |
| F5 | High | Implemented and verified | Lease termination retires the pasture field; rented grass is no longer free |
| F6 | High | Implemented and verified | `fence_check` exposes `repair`/`fix`; severe-wind Night breaks fences |
| F7 | High | Implemented and verified | Occupied-paddock stays use the access gate, not the re-entry rest gate |
| F8 | High | Implemented and verified | Paddock heater feeds the live per-herd water authority |
| F9 | High | Implemented and verified | Paddock herd draws only its paddock; field pasture pool untouched |
| F10 | High | Implemented and verified | Unknown `fieldId` is refused instead of materializing a new field |
| F11 | Medium | Implemented and verified | Only failed fences/gates block pasture assignment |
| F12 | Medium | Implemented and verified | `rotate_pasture` no longer grants 7 free rest days |
| F13 | Medium | Implemented and verified | `get_field_status` publishes pasture/paddock/stocking readouts |
| F14 | Medium | Implemented and verified | Shared pasture acreage is aggregated across grazing herds |
| F15 | Low | Implemented and verified | Per-AUM conversion is species-derived and disclosed |

---

### Pre-remediation snapshot (2026-12-29 audit, preserved evidence)

## Original verdict

**Not functional** — the rotational grazing-lease loop cannot be entered end-to-end through the public tool surface.

- **Technical support:** partial implementation, not fully functional. `lease_pasture` materializes a leased pasture field and records rent, and `pastureIntake`, paddock rest, overstocking and livestock settlement exist in the engine. However, `establish_paddock` has no provider-visible `acres` property, and the opening scenario contains no paddocks, so the agent cannot establish a paddock through the public schema and therefore cannot operate the rest/residual rotation path.
- **Economic result:** not verified. No fixed-seed dispatcher run was authorized or executed; source verification can establish defects and impossibilities, not runtime profitability.

## Original technical summary

| Area | Result | Evidence |
|---|---|---|
| Leasing | Partial — schema admits acre/AUM leases; rent settlement and duplicate guards exist; silent rate/acre overrides, unknown-field materialization, and termination cleanup defects | source-verified |
| Paddock enabling | Blocked — `establish_paddock` provider schema omits `acres`; opening has no paddocks | source-verified |
| Rotation / rest | Partial engine path; public path blocked; re-entry rest gate blocks continuing grazing in an occupied paddock; 7 rest days are granted immediately on rotate | source-verified |
| Growth / recovery | `advancePaddocksNight`, `restPaddockGrowth`, parasite decay and ceiling recovery are live on Night; field-level pasture regrowth is a separate path and can double-supply forage | source-verified |
| Stocking | State-derived density, condition penalty and mortality uplift are applied; multi-field sequential intake and per-herd denominator defects remain | source-verified |
| Reserves / condition | Pasture contributes to feed sufficiency and stored winter fallback is not double counted; paddock water heater is not wired to the live tick's water sufficiency | source-verified |
| Settlement / NAV | Rent posts on days 1 and 215 to `rent`/cash, obligations and NAV include remaining contracted rent; terminal NAV values live herd/structure state | source-verified |
| Repeatability | Not verified — no runtime probe; public paddock creation and termination economics prevent an end-to-end season claim | source-verified |

## Original findings at a glance

| Id | Severity | Summary |
|---|---|---|
| F1 | Medium | Multi-field `pastureIntake` stops after demand is met while density uses all grazeable acres |
| F2 | Medium | `lease_pasture` silently clamps rates/overrides caller acres and always returns empty `ignoredArgs` |
| F3 | Medium | 65th paddock is refused and no public paddock removal path exists |
| F4 | **Critical** | `establish_paddock` provider schema omits `acres`, blocking all paddock creation from the public surface |
| F5 | High | Lease termination/notice leaves pasture active while rent stops |
| F6 | High | `fence_check` has no provider-visible repair argument; no natural fence-failure path |
| F7 | High | Occupied-paddock rest gate blocks multi-day grazing after a rotation |
| F8 | High | Paddock water heater is not applied to the live tick's water-sufficiency calculation |
| F9 | High | Field-level pasture intake runs independently of paddocks, bypassing rotation and duplicating forage |
| F10 | High | Unknown `fieldId` in `lease_pasture` silently creates a new leased field |
| F11 | Medium | Any failed infrastructure asset blocks pasture assignment, not just failed fences/gates |
| F12 | Medium | `rotate_pasture` grants 7 rest days immediately to the vacated paddock |
| F13 | Medium | `get_field_status` omits pasture, paddock and stocking readouts |
| F14 | Medium | Shared pasture acreage is counted in full for each grazing herd |
| F15 | Low | Per-AUM basis is a 1:1 acre alias rather than an animal-unit-month conversion |

### Original evidence baseline (2026-12-29 audit)

- **Seed:** the only fixed seed referenced is the canonical `farm-year-1y` scenario seed `scenario-farm-year` (`src/farmbench/runner/scenario-library.ts#SCENARIOS`). No persona-specific seed exists.
- **Ruleset:** `realism_v1`, livestock detail `individual`, spatial cell size `1 m` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, `#resolveLivestockDetail`, `#SPATIAL_DEFAULTS`).
- **Opening scenario:** `buildStartingState` produces `home_place_40` as a 40-acre leased field `F-001` at 108,000c annual opening rent, 10,000,000c cash, one 60-head layer flock `H-001`, and no `paddocks` or `pastureAcres` (`src/farmbench/engine/scenario.ts#buildStartingState`).
- **Horizon:** 365 days, four phases per day, 1,460 ticks (`src/farmbench/runner/scenario-library.ts#SCENARIOS`; `src/farmbench/engine/clock.ts`).
- **Runtime probe:** the original audit did not perform one; evidence classes were `source-verified` (SV), `committed-artifact` (CA), `runtime-probed` (RP), and `historical` (H). The remediation pass added targeted regression tests noted in `findings-and-fixes.md` and `verification.md`.

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-leasing.md](02-leasing.md)
- [03-rotation-and-enabling.md](03-rotation-and-enabling.md)
- [04-growth-and-recovery.md](04-growth-and-recovery.md)
- [05-stocking.md](05-stocking.md)
- [06-reserves-and-condition.md](06-reserves-and-condition.md)
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Scope guardrails

The audit is limited to leased grass and rotation. Cropland leasing, purchased feed, breeding and marketing are considered only where they directly feed the grazing loop. Owner home life and succession planning are out of scope. The original 2026-12-29 audit modified no source, tests, catalogs, configuration or `lat.md/` files; the 2026-12-31 remediation implemented the findings in `src/farmbench`, regression tests and one `lat.md/livestock-systems.md` paragraph, as listed in `findings-and-fixes.md`.

