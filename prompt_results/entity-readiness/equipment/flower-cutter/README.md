# Entity readiness — `flower_cutter`
**Overall verdict: Partially functional.** Technical support: the flower enterprise and no-combine fallback are source-verified present, but the advertised `cut_flowers` work-order operation and the prompt's worker-skill/calibration-grade seams are not implemented. Economic viability: not evidenced by a per-entity fixed-seed path.
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.
## Scope guardrails

Only the flower cutter and systems it directly depends on (tractor, cutting crew, work order, flower field, cooler, florist buyer) are in scope. Grain combines, headers, livestock, bees, orchard, greenhouse and processing are out of scope except as refused substitutes.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| FC-01 | High | `cut_flowers` is not a schedulable work-order operation or specialty |
| FC-02 | Medium | Prompt premise stale: catalog entry exists; names and rates differ |
| FC-03 | Medium | Crew/per-cut labour is booked custom crew, not worker-skill wage |
| FC-04 | Medium | No flower-specific cut-height/blade calibration with a live grade consequence |
| FC-05 | Low | No on-board fuel tank; diesel belongs to the tractor |
| FC-06 | Medium | Entity economics not evidenced |

## Now-fixed items

The prompt's "no catalog entry / Critical absence" premise is stale and the no-combine fallback is verified present; see `findings-and-fixes.md`.

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Identity, catalog and discovery](stage-1-identity-catalog.md) | Partially functional | FC-02 |
| 2 | [Acquisition: cash, lease, lead time and used condition](stage-2-acquisition.md) | Functionally supported in source | none |
| 3 | [Crop scope and the no-combine-fallback rule](stage-3-crop-scope-no-combine-fallback.md) | Partially functional | FC-01 |
| 4 | [Crew operability, qualification and per-cut labour](stage-4-crew-and-per-cut-labour.md) | Partially functional | FC-03 |
| 5 | [Best and worst field conditions](stage-5-field-conditions.md) | Functionally supported in source | none |
| 6 | [Settings and calibration](stage-6-settings-calibration.md) | Partially functional | FC-04 |
| 7 | [Operation, capacity, buffers and refuel](stage-7-operation-capacity-refuel.md) | Partially functional | FC-05 |
| 8 | [Wear, service and breakdown](stage-8-wear-service-breakdown.md) | Functionally supported in source | none |
| 9 | [Repair and parts](stage-9-repair-parts.md) | Functionally supported in source | none |
| 10 | [Winter lay-up and cold start](stage-10-layup-cold-start.md) | Functionally supported in source | none |
| 11 | [Interaction with the crop and enterprise served](stage-11-crop-enterprise-interaction.md) | Functionally supported in source | none |
| 12 | [Resale, auction and NAV](stage-12-resale-auction-nav.md) | Functionally supported in source | none |
| 13 | [Failure modes and recovery](stage-13-failure-recovery.md) | Functionally supported in source | none |
| 14 | [Profit, invariants and repeatability](stage-14-profit-invariants-repeatability.md) | Partially functional | FC-06 |

## Artifacts

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
