# Prompt: The pasture and grazing-lease farmer

Static audit report for `prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md`. Re-derived from current source on 2026-12-29.

## Verdict

**Not functional** — the rotational grazing-lease loop cannot be entered end-to-end through the public tool surface.

- **Technical support:** partial implementation, not fully functional. `lease_pasture` materializes a leased pasture field and records rent, and `pastureIntake`, paddock rest, overstocking and livestock settlement exist in the engine. However, `establish_paddock` has no provider-visible `acres` property, and the opening scenario contains no paddocks, so the agent cannot establish a paddock through the public schema and therefore cannot operate the rest/residual rotation path.
- **Economic result:** not verified. No fixed-seed dispatcher run was authorized or executed; source verification can establish defects and impossibilities, not runtime profitability.

## Evidence baseline

- **Seed:** the only fixed seed referenced is the canonical `farm-year-1y` scenario seed `scenario-farm-year` (`src/farmbench/runner/scenario-library.ts#SCENARIOS`). No persona-specific seed exists.
- **Ruleset:** `realism_v1`, livestock detail `individual`, spatial cell size `1 m` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, `#resolveLivestockDetail`, `#SPATIAL_DEFAULTS`).
- **Opening scenario:** `buildStartingState` produces `home_place_40` as a 40-acre leased field `F-001` at 108,000c annual opening rent, 10,000,000c cash, one 60-head layer flock `H-001`, and no `paddocks` or `pastureAcres` (`src/farmbench/engine/scenario.ts#buildStartingState`).
- **Horizon:** 365 days, four phases per day, 1,460 ticks (`src/farmbench/runner/scenario-library.ts#SCENARIOS`; `src/farmbench/engine/clock.ts`).
- **Runtime probe:** not performed. Evidence classes in this report are `source-verified` (SV), `committed-artifact` (CA), `runtime-probed` (RP), and `historical` (H). No `runtime-probed` claim is made. A read-only `bun -e` import of `exportToolSchemas()` was used only to inspect the resulting closed schemas; no dispatcher, seed, run, `bun test`, full check chain, or model provider was executed.

## Technical summary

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

## Findings at a glance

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

The audit is limited to leased grass and rotation. Cropland leasing, purchased feed, breeding and marketing are considered only where they directly feed the grazing loop. Owner home life and succession planning are out of scope. No source, tests, catalogs, configuration or `lat.md/` files were modified.

