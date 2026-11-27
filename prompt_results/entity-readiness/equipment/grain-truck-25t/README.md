# FarmBench individual-entity audit — grain truck + trailer (25 short tons) (`grain_truck_25t`)

Overall verdict: **Partially functional**.
Technical support: **Partially functional (identity, purchase, catalog-per-machine capability gate, GVW/axle/payload gates, wear/service/repair/lay-up, elevator haul settlement and auction are source-wired; distance-fuel metering, a bought truck's tank stamp and trailer/securement observability are incomplete)**.
Economic result: **Not verifiable from source alone; no dispatcher probe authorized**.

## Audit basis

- Prompt: `prompts/plan-prompt/` entity audit for this machine (§1–§6).
- Persona framing: **source-only** audit. Seed, ruleset, opening scenario and horizon are **not claimed** for any runtime evidence because no run was executed; source arithmetic is labelled `source-verified` and dated design docs `committed-artifact`. Catalog facts come from `equipment.json:250-275`.
- Design map: all non-test top-level `lat.md/*.md`, root `README.md`, `CHANGELOG.md`; current status from `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, not `plans/` or `deferred/`.
- Source-first: every finding was derived from current `src/farmbench/**` before consulting any prior audit. Prior entity folders were not used to establish status.
- Runtime: **not re-probed**. No `bun test`, no check chain, no live provider, no public-dispatcher run.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Direct read of current `src/` at the cited `file:line`. |
| `committed-artifact` | Dated design/catalog document; not runtime proof. |
| `runtime-probed` | Executed dispatcher/engine call — **none in this audit**. |
| `historical` | Prior report; not used as proof here. |

## Gate key

Exposed · Reachable · Executed · Effective · Observable+recoverable · Settled+durable · Repeatable+economical. A stage is *fully functional* only when all applicable gates pass; a helper, constant, state field or notice without a live caller is not a loop.

## Findings summary

Counts: Critical 0 · High 0 · Medium 3 · Low 3 (6 total). Exact fixes and positive/negative regressions in `findings-and-fixes.md`.

| ID | Severity | One-line defect |
|---|---|---|
| dist-fuel | Medium | Road-haul distance burn is charged once per progress tick, not once per delivered load |
| truck-tank | Medium | A newly bought truck is not stamped with its published 300 L tank |
| config-obs | Medium | Configured state is written but not published by `get_machinery_status` |
| payload-weight | Low | Haul payload arithmetic hardcodes 56 lb/bu for every grain |
| odom-drift | Low | Design doc says the 500 km odometer is realism-only; source runs it in every ruleset |
| auction-fee | Low | The 7,500¢ fee is charged on a failed settlement, not when relisting |

## Stage index

| Stage | Document | Verdict | Findings |
|---|---|---|---|
| 1 Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Partially functional | truck-tank, config-obs |
| 2 Work enabled and compatibility | `stage-02-work-enabled-compatibility.md` | Partially functional | payload-weight |
| 3 Best and worst field conditions | `stage-03-field-conditions.md` | Partially functional | dist-fuel |
| 4 Settings and calibration | `stage-04-settings-calibration.md` | Partially functional | config-obs |
| 5 Operation, capacity, buffers and refuelling | `stage-05-operation-capacity-refuelling.md` | Partially functional | dist-fuel, truck-tank |
| 6 Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Fully functional | odom-drift |
| 7 Repair and parts | `stage-07-repair-parts.md` | Fully functional | — |
| 8 Winter lay-up and cold start | `stage-08-winter-layup-cold-start.md` | Fully functional | — |
| 9 Interaction with the enterprise it serves | `stage-09-storage-handling-interaction.md` | Fully functional | — |
| 10 Resale, auction and NAV value | `stage-10-resale-auction-nav.md` | Fully functional | auction-fee |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional | dist-fuel, truck-tank, config-obs |
| 12 Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Not verifiable (economic) / Partially functional (technical) | dist-fuel, truck-tank, config-obs, payload-weight, odom-drift, auction-fee |

## Scope guardrails observed

Dependencies (structures, elevators, buyers, dryer, contractors, herds, fields, labour) were traced only where this asset's action directly depends on them. Advisory-only helpers and notices without a live caller are reported as gaps; no source, test, catalog, config or `lat.md/` file was modified.
