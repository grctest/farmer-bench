# FarmBench individual-entity audit — `planter_8row` ("Planter (8-row)")

This folder holds a **source-first** audit of the 8-row planter as one implement in a 365-day FarmBench run. It is scoped to the planter and the systems that make it work (a 75 hp tractor, seed, a field, an operator, compaction, cash/NAV), not to the whole crop farm, harvest, livestock, labour management, or the farmer's home life.

## Audit contract and evidence discipline

- **Design-doc basis**: all non-test `lat.md/*.md` (excluding `tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`; current map = `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. No status was taken from `plans/` or `deferred/`.
- **Source-first**: every finding below was formed from current `src/farmbench/**` before any prior audit was consulted. No prior audit file was read for status; no finding ID was inherited from one.
- **Persona record (declared, not executed)**: fixed seed = *not selected*; ruleset = `standard` (default); opening scenario = canonical standard opening (fleet includes the condition-65 `planter_8row`); horizon = 365 days / 1460 ticks. A fixed-seed dispatcher probe was **not authorized**, so no runtime evidence is claimed.
- **No live work performed**: no `bun test`, no full check chain, no provider calls, no dispatcher probes. Do not read any "OK"/success in a stage as runtime-probed.
- **Evidence classes**:
  - `source-verified` — read directly from current source at `file:line` in this pass.
  - `committed-artifact` — a dated published file (e.g. the reference baseline); proves the artifact's content, **not** that today's source behaves identically.
  - `runtime-probed` — a dispatcher probe with a fixed seed. **None in this audit.**
  - `historical` — a prior report; preserved IDs only, never status. **None used.**

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| **Technical support** | **Partially functional** — catalog identity, acquisition, cash posting, wear/service/repair, lay-up, auction and the plant-to-stand loop are live; the advertised calibration→stand consequence, the catalog capacity/width consumer, the tractor-power gate and the option-weight→compaction seam are dead or conditional. |
| **Economic viability** | **Not verifiable** — source-only. No entity-specific fixed-seed 365-day run was performed; the published whole-farm reference profitability (seed 3) does not establish this implement's profitability. |

## Finding counts

| Severity | Count | IDs |
|---|---:|---|
| Critical | 1 | F-01 |
| High | 4 | F-02, F-03, F-04, F-05 |
| Medium | 4 | F-06, F-07, F-08, F-09 |
| Low | 2 | F-10, F-11 |
| **Total** | **11** | |

## Stage index (one document per §3 stage)

| Stage | Subject | Stage verdict | Document |
|---:|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Work enabled and compatibility | Partially functional | [stage-02-work-compatibility.md](stage-02-work-compatibility.md) |
| 3 | Best and worst field conditions | Partially functional | [stage-03-field-conditions.md](stage-03-field-conditions.md) |
| 4 | Settings and calibration | Partially functional | [stage-04-calibration.md](stage-04-calibration.md) |
| 5 | Operation, capacity, buffers, refuel | Partially functional | [stage-05-capacity-buffers.md](stage-05-capacity-buffers.md) |
| 6 | Wear, service and breakdown | Fully functional | [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md) |
| 7 | Repair and parts | Partially functional | [stage-07-repair-parts.md](stage-07-repair-parts.md) |
| 8 | Winter lay-up and cold start | Partially functional | [stage-08-layup-coldstart.md](stage-08-layup-coldstart.md) |
| 9 | Interaction with the crop enterprise | Partially functional | [stage-09-crop-stand-options.md](stage-09-crop-stand-options.md) |
| 10 | Resale, auction and NAV | Fully functional | [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md) |
| 11 | Failure modes and recovery | Partially functional | [stage-11-failures-recovery.md](stage-11-failures-recovery.md) |
| 12 | Profit, invariants, repeatability | Not verifiable | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix sites, positive/negative regression scenarios.
- [verification.md](verification.md) — source symbols checked, gate-by-gate coverage, what was and was not probed.

## Top findings (short form)

1. **F-01 (Critical)** — an overdue planter posts `PLANTER_UNCALIBRATED` but never changes the stand; `planterSeedErrorPct`/`unevenEmergencePenaltyPct` have no live consumer in `applyPlantCompletion`.
2. **F-02 (High)** — the catalog's 5 ac/h and 6.1 m width do not govern work-order acres; capacity uses caller-controlled/default geometry.
3. **F-03 (High)** — the 75 hp floor is not enforced at work-order binding/scheduler; `machineCapabilityVerdict` never checks `required_power_hp` or attachment presence.
4. **F-04 (High)** — factory-option weight reaches compaction only if the bound machine carries it; a tractor-bound plant order drops the planter's stamped 250/40 kg.
5. **F-05 (High)** — `calibrate_equipment` without `kind` mints +1 condition and recomputed resale for free, repeatably.
