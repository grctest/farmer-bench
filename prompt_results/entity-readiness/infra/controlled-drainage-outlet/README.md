# Controlled drainage outlet (infrastructure asset entity) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The outlet mode and blocked flag live on one persisted field drainage record, are reachable through `manage_water_ops` (`outlet`/`block`/`unblock`), and the retention/coefficient/trafficability/leaching physics has live tick and Night callers. Two source defects temper this: the engine `setDrainageBlocked` returns state unchanged (only the tool layer persists the flag), and `effectiveDrainageCoefficientMmPerDay` freezes controlled retention at its 0.35 floor while observation and the agronomy soil-water flux use the current-day ramp (up to 0.60). |
| Economic viability | **Not verifiable** in this source-only audit. No fixed-seed controlled-vs-free paired run was executed (runtime re-probe skipped by operator instruction), so the retained-water benefit versus delayed access/leaching is not measured. This is the still-open F-D2 caveat. |

One asset: the controlled drainage outlet and its blocked state on a tile-drained field. No runtime probe, no `bun test`, no live model provider. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical** in the stage documents and [verification.md](verification.md).

## Persona and evidence boundary

- Fixed seed: `cdo-audit-20261218` (recorded for reproducibility; **not executed** — no dispatcher probe authorized).
- Ruleset: `standard` difficulty with `SPATIAL_DEFAULTS` (1 m cells, zones and grid enabled) — `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`.
- Opening scenario: an installed tile system (`install_tile` on a non-frozen field), a managed crop stand, a controlled outlet set before a wet night; tile-free and free-outlet arms used as counterfactuals only in static reasoning.
- Horizon: one 365-day / 1,460-tick crop year plus a year boundary for durability reasoning.
- Evidence class actually used: **source-verified** (current `src/` and the prescribed `lat.md/` docs); **historical** only where an earlier audit ID is discussed; **runtime-probed** never; committed artifacts only where a checked-in schema/constant is quoted.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and prerequisite](01-identity-prerequisite.md) | Fully functional |
| 2 | [Set outlet](02-set-outlet.md) | Fully functional |
| 3 | [Block](03-block.md) | Partially functional |
| 4 | [Physics](04-physics.md) | Partially functional |
| 5 | [Consequence](05-consequence.md) | Partially functional |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (Critical/High/Medium/Low), exact file/symbol fixes, paired positive/negative regression scenarios, and the *Resolved since prior audit* section.
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.

Back to top.
