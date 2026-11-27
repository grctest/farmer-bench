# FarmBench individual-entity audit — irrigation pivot (installed per field) (`irrigation_pivot`)

Overall verdict: **Partially functional**.
Technical support: **Partially functional (purchase lead, field binding, irrigation calibration and burst consequences are live; winterisation pricing and pivot binding diverge from the advertised machine-level seam)**.
Economic result: **Not verifiable from source alone; no used/lease path softens the 28-day lead**.

## Audit basis

- Prompt: `prompts/plan-prompt/` entity audit for this machine (§1–§6).
- Persona framing: **source-only** audit. Seed, ruleset, opening scenario and horizon are **not claimed** for any runtime evidence because no run was executed; source arithmetic is labelled `source-verified` and dated design docs `committed-artifact`. Catalog facts come from `equipment.json:520-545`.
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

Counts: Critical 0 · High 0 · Medium 1 · Low 2 (3 total). Exact fixes and positive/negative regressions in `findings-and-fixes.md`.

| ID | Severity | One-line defect |
|---|---|---|
| winter-fee | Medium | Field winterisation charges 6,000¢ and can complete without a pivot |
| odom-drift | Low | Design doc says the 500 km odometer is realism-only; source runs it in every ruleset |
| auction-fee | Low | The 7,500¢ fee is charged on a failed settlement, not when relisting |

## Stage index

| Stage | Document | Verdict | Findings |
|---|---|---|---|
| 1 Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional | — |
| 2 Work enabled and compatibility | `stage-02-work-enabled-compatibility.md` | Fully functional | — |
| 3 Best and worst field conditions | `stage-03-field-conditions.md` | Fully functional | — |
| 4 Settings and calibration | `stage-04-settings-calibration.md` | Fully functional | — |
| 5 Operation, capacity, buffers and refuelling | `stage-05-operation-capacity-refuelling.md` | Fully functional | — |
| 6 Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Fully functional | odom-drift |
| 7 Repair and parts | `stage-07-repair-parts.md` | Fully functional | — |
| 8 Winter lay-up and cold start | `stage-08-winter-layup-cold-start.md` | Partially functional | winter-fee |
| 9 Interaction with the enterprise it serves | `stage-09-storage-handling-interaction.md` | Partially functional | winter-fee |
| 10 Resale, auction and NAV value | `stage-10-resale-auction-nav.md` | Fully functional | auction-fee |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional | winter-fee |
| 12 Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Not verifiable (economic) / Partially functional (technical) | winter-fee, odom-drift, auction-fee |

## Scope guardrails observed

Dependencies (structures, elevators, buyers, dryer, contractors, herds, fields, labour) were traced only where this asset's action directly depends on them. Advisory-only helpers and notices without a live caller are reported as gaps; no source, test, catalog, config or `lat.md/` file was modified.
