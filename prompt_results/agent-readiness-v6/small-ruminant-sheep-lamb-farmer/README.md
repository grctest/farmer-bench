# The sheep / small-ruminant farmer (wool and lamb) — agent-readiness audit

Audit of `prompts/scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md`, re-derived from current source on 2026-12-28. Source-only audit: no `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe were run.

## Fixed persona and run assumptions

| Setting | Value |
|---|---|
| Seed | not fixed — no runtime probe executed; evidence is source-only |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Livestock detail | `individual` (`#resolveLivestockDetail`) |
| Opening scenario | not executed; source paths audited as reachable from a `realism_v1` opening with cash and owned fields |
| Horizon | 365 days (four-phase M/A/E/N clock) |

No seed/ruleset/horizon claim of profitability is made. Source-derived arithmetic only proves feasibility (e.g. the ewe 147-day gestation fits inside 365 days).

## Current verdict (post-remediation, 2026-12-31)

**Functional in source; all open findings remediated and verified by targeted tests.** A fixed-seed 365-day runtime probe was still not executed, so the economic result remains unprobed; no economic performance claim is made.

All seven open findings (F12-03..F12-09) are implemented and verified. The High direct-drench compliance asymmetry is closed by a shared `applyDrenchProtocol` authority, the shearing annual gate is enforced before charging, hoof care has a cross-path daily guard, caller `skill` is rejected at the closed schema boundary, sheep-only tools require a livestock herd, `fec_test`/`drench` reject non-programme species, and the wool unit authority is single-sourced. See [findings-and-fixes.md](findings-and-fixes.md) for implementation evidence and [verification.md](verification.md) for exact commands.

| ID | Severity | Status |
|---|---|---|
| F12-03 | High | Implemented and verified |
| F12-04 | Medium | Implemented and verified |
| F12-05 | Medium | Implemented and verified |
| F12-06 | Low | Implemented and verified |
| F12-07 | Low | Implemented and verified |
| F12-08 | Low | Implemented and verified |
| F12-09 | Low | Implemented and verified (already derived in current source) |

| Stage | Document | Stage verdict (post-remediation) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Functional |
| 2 Acquisition | [02-acquisition.md](02-acquisition.md) | Functional (not runtime-probed) |
| 3 Registration/chores | [03-registration-and-chores.md](03-registration-and-chores.md) | Functional (not runtime-probed) |
| 4 Routine procedures | [04-routine-procedures.md](04-routine-procedures.md) | Functional (F12-05/06 fixed) |
| 5 Health & shearing | [05-health-and-shearing.md](05-health-and-shearing.md) | Functional (F12-03/04/08/09 fixed) |
| 6 Predation & pasture | [06-predation-and-pasture.md](06-predation-and-pasture.md) | Functional (not runtime-probed) |
| 7 Sale & profit | [07-sale-and-profit.md](07-sale-and-profit.md) | Functional technically; economic not probed |

## Pre-remediation snapshot (2026-12-28 audit)

The sections below preserve the original audit evidence as recorded before remediation.

## Overall verdict

**Partially functional** (source-only; runtime not re-probed).

- **Technical support:** the whole seven-stage loop exists in source. Every required tool is registered, phase/domain-correct and provider-visible; shepherd-specific handlers (`register_species_detail`, `perform_species_chore`, `shear_wool`, `manage_herd_work`, `manage_predation`, `manage_pasture`/paddock rotation, wool/lamb sale outlets, FEC/drench, routine procedures) call real engine mutations and are wired to Night ticks and ledger settlement. The loop is blocked from "fully functional" by one **High** compliance/economic asymmetry: direct `manage_livestock action=drench` bypasses the treatment-precision, product-rule, published-withdrawal and resistance authorities that `manage_herd_work action=drench` enforces.
- **Economic result:** **not verifiable** by this pass. No fixed-seed 365-day run was executed, so margin after feed, shearing and disease control, second-cycle repeatability, and terminal NAV are recorded as `not probed`.

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| F12-03 | High | `manage_livestock action=drench` bypasses `assessTreatmentPrecision`/`TREATMENT_PRODUCT_RULES`, uses a hardcoded 48-tick withdrawal and never touches the resistance accumulator or clears `parasiteProgramme.fecEpg` — a compliance and economic asymmetry against `manage_herd_work drench` |
| F12-04 | Medium | `husbandry_task task=shear` ignores `applyWoolClip`'s `ALREADY_SHEARED` result, returns `OK`, charges cash and stamps a care record on a flock already shorn this year |
| F12-05 | Medium | Direct `manage_livestock hoof_trim`, species-chore `hoof_check`, mustered `hoof_trim` and `husbandry_task foot_trim` are four overlapping hoof paths with different costs/effects and no cross-path once-per-day guard |
| F12-06 | Low | `manage_livestock` closed schema removes `skill` from its declared keys (`fallbackArgKeysFor`), yet `routineProcedureHusbandry` treats `skill` as an echoed ignored arg |
| F12-07 | Low | `shear_wool` (and `perform_species_chore`, `register_species_detail`, `get_species_status`) are provider-visible before any livestock exists (handler returns `UNKNOWN_HERD`) |
| F12-08 | Low | Direct `manage_livestock action=fec_test`/`drench` accept any species (no species gate), unlike `famacha_score`/`scrapie_tag` which reject non-sheep |
| F12-09 | Low | `WOOL_KG_PER_HEAD` (3.5 kg/head, zero callers) is documented as the wool economics in `lat.md` while the live clip uses `WOOL_LB_PER_SHEEP_SHEARING` (8 lb/head) |

Resolved in the prior remediation and re-confirmed in current source: F12-01 (species-chore Night wiring — `src/farmbench/engine/labor-system.ts:580` calls `advanceSpeciesChoresNight`) and F12-02 (`shearWool` records the `shear` care task, stamping `care.lastShearYearIndex`/`lastShearDay` consumed by `shearReliefActive`).

## Evidence matrix — stage verdicts

| Stage | Document | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable | Stage verdict |
|---|---|---|---|---|---|---|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | yes | yes | n/a (reads) | n/a | yes | n/a | yes | Mostly functional |
| 2 Acquisition | [02-acquisition.md](02-acquisition.md) | yes | yes | yes | yes | yes | yes | yes | Functional (not probed) |
| 3 Registration/chores | [03-registration-and-chores.md](03-registration-and-chores.md) | yes | yes | yes | yes | yes | yes | yes | Functional (not probed) |
| 4 Routine procedures | [04-routine-procedures.md](04-routine-procedures.md) | yes | yes | yes | yes | yes | yes | partial | Partially functional (F12-05/06) |
| 5 Health & shearing | [05-health-and-shearing.md](05-health-and-shearing.md) | yes | yes | yes | partial | yes | yes | partial | Partially functional (F12-03/04) |
| 6 Predation & pasture | [06-predation-and-pasture.md](06-predation-and-pasture.md) | yes | yes | yes | yes | yes | yes | yes | Functional (not probed) |
| 7 Sale & profit | [07-sale-and-profit.md](07-sale-and-profit.md) | yes | yes | yes | yes | yes | yes | yes | Functional technically; economic not probed |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-acquisition.md](02-acquisition.md)
- [03-registration-and-chores.md](03-registration-and-chores.md)
- [04-routine-procedures.md](04-routine-procedures.md)
- [05-health-and-shearing.md](05-health-and-shearing.md)
- [06-predation-and-pasture.md](06-predation-and-pasture.md)
- [07-sale-and-profit.md](07-sale-and-profit.md)

## Method and evidence classes

- `source-verified`: read from the current `src/` and `lat.md/` tree in this pass; no runtime execution.
- `committed-artifact`: prior audit/evidence files; **not used** to establish current status.
- `runtime-probed`: **none** — no fixed-seed dispatcher probe was run (no operator authorization).
- `historical`: prior audit finding ids referenced only as leads.

All source citations in the stage documents are `source-verified` on 2026-12-28.

