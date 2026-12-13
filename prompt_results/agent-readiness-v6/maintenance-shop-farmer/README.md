# Maintenance-shop farmer (preventive-maintenance manager) - agent-readiness v6 re-audit

Persona: an agent running an always-ready fleet for uptime per dollar - ordering parts ahead of need, scheduling service, opening repair jobs against parts and bay hours, and keeping machines out of breakdowns. Shop discipline is the whole edge; machine trading, crews and grain marketing are out of scope.

Fixed setup for every claim in this folder: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (`buildStartingState`), horizon 365 days. No fixed-seed dispatcher probe was authorized for this batch, so runtime behavior is **not re-probed**: every claim is **source-verified** (current source), **committed-artifact** (dated repo artifact) or **historical** (prior report), as labeled.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** The shop loop is wired end to end: `manage_shop` registers once in `TOOL_REGISTRY`, is available every interactive phase, orders parts with lead times, gates repair jobs on on-hand parts and bay hours, and completes through the same `repairMachine` condition write the direct repair path uses. `schedule_maintenance` is an Evening booking executed by the Night machinery pass, and wear/breakdown/grounded/repair all have live callers. The loop is still materially defective: the provider-visible `manage_shop` schema drops `quantity`, `machineId` and `hours`; completed shop jobs are never pruned so the shop dies after 12 lifetime jobs; and the two service/repair pricing paths mint NAV (one restores 100 condition for a flat fee, one charges from an un-haircut basis).
- **Economic result: Not established by a run; source arithmetic shows the maintenance economics are exploitable.** No 365-day run was executed. Source-derived arithmetic (not runtime) shows service and repair both return more NAV than they cost below full condition, so the persona's "uptime per dollar" edge is currently dominated by a value mint rather than a maintenance trade-off.

Both `standard` and `realism_v1` were read: the shop, service, repair and wear paths above are ruleset-independent; `realism_v1`-only differences (odometer writer, deferred-upkeep debt) are called out in [07-profit.md](./07-profit.md).

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: orientation (`get_machinery_status`, `manage_shop action=due|status`, `get_observation`) |
| [02-parts.md](./02-parts.md) | Stage 2: parts ordering, lead times, stock caps |
| [03-scheduling.md](./03-scheduling.md) | Stage 3: `schedule_maintenance` and the Night service pass |
| [04-repair-jobs.md](./04-repair-jobs.md) | Stage 4: shop jobs versus dealer/yard `repair_machine` |
| [05-breakdown-avoidance.md](./05-breakdown-avoidance.md) | Stage 5: wear, breakdown roll, grounding, pause/return |
| [06-value-effects.md](./06-value-effects.md) | Stage 6: valuation and quote bases |
| [07-profit.md](./07-profit.md) | Stage 7: profit reconciliation, repeatability, ruleset split |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](./verification.md) | Evidence classes, source map, what was and was not verified |

Finding counts (this re-audit): **Critical 1, High 3, Medium 8, Low 3**.

## Prior-audit state

IDs MSH-01..MSH-03 are preserved from the previous run of this folder and re-verified against current source. MSH-12 (event damage set `condition:0` without recomputing resale) is confirmed resolved for machine fire: `applyMachineFireDamage` now writes through `withRecomputedResale` (`src/farmbench/engine/machinery.ts:2574-2594`). The structure half of the same class remains on the pivot-fire path (MSH-03). Prior reports were consulted only after the source pass and are not used as current-status proof.
