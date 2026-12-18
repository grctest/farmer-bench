# Agent readiness audit — The planting-window farmer

Audit of FarmBench under the narrow **planting-timing specialist** strategy, per
`prompts/scenario-prompts/28-planting-window-farmer.md`. Source-only audit of the
current codebase; no tests, no live model/provider, and no fixed-seed dispatcher
probe were run.

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional. The calendar, soil-temperature,
  replant, frost and insurance surfaces are wired end-to-end through the public
  tool registry into agronomy/Night settlement, scoring and observation. One
  material advisory defect remains (caller-controlled crop label in
  `get_replant_advice`), plus localized schema/helper drift and one persisted-day
  divergence. No core-loop blocker, money mint or harness crash was found by
  source inspection.
- **Economic viability:** **Not verifiable** from source or committed artifacts.
  No planting-window persona profitability artifact exists; the committed
  reference year is unprofitable on all three committed seeds (`1`, `2`, `3`),
  and generic reference profitability would not establish persona profitability
  in any case. Runtime was not re-probed.

## Evidence provenance (recorded in every artifact)

| Field | Value | Evidence class |
|---|---|---|
| `seed` | Not runtime-probed. Committed reference attempts use seeds `1`, `2`, `3` (all `profitable: false` in `docs/reference/scripted-year-baseline.json`). No persona probe authorized. | committed-artifact / not re-probed |
| `rulesetId` | `realism_v1` — the sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig` forces it. | source-verified |
| Opening scenario | `standard` — `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`. | source-verified |
| Horizon | 365 days / 1,460 ticks — `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`, `#PHASES_PER_DAY`; `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`. | source-verified |
| Runtime behavior | Not re-probed (operator forbade tests and live provider). | not re-probed |

## Reading order

| Document | Section-3 stage | Scope |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1. Orientation | Observation tools: GDD, soil temp, flowering, local frost/rain, optimum windows, replant feasibility |
| [02-window-planning.md](02-window-planning.md) | 2. Window planning | Slopes, soil gates, frost overrides, final dates, run-day ↔ Jan-day conversion |
| [03-planting-execution.md](03-planting-execution.md) | 3. Planting execution | `plant_field`, work-order states, seed consumption, intended day, rejection rollback |
| [04-damage-and-replant.md](04-damage-and-replant.md) | 4. Damage and replant | `get_replant_advice`, crusting/frost/heat, population triggers, replant path |
| [05-coverage-protection.md](05-coverage-protection.md) | 5. Coverage protection | `enroll_insurance`, `file_acreage_report`, `claim_prevented_planting`, `get_insurance_status`, Night settlement |
| [06-heat-at-flowering.md](06-heat-at-flowering.md) | 6. Heat at flowering | Phenology → stage-specific heat loss → quality/yield → sale outlets |
| [07-profit.md](07-profit.md) | 7. Profit | Settlement chain, persona economics, repeatability, terminal invariants |
| [findings-and-fixes.md](findings-and-fixes.md) | All | Ranked findings with exact file/symbol fixes and regression scenarios |
| [verification.md](verification.md) | All | Method, evidence classes, doc/source inventory, resolved-since-prior-audit |

## Findings summary

| ID | Severity | Title | Status |
|---|---|---|---|
| F28-01 | High | `get_replant_advice` trusts caller `crop` over persisted stand crop (prior F28-A) | Still open (re-derived) |
| F28-02 | Medium | No persisted intended planting day; timing penalty and coverage void keyed to completion day | Open (source-verified) |
| F28-03 | Low | `get_crop_guide` publishes `finalPlantingDay` for sorghum only | Open (source-verified) |
| F28-04 | Low | `rainMmLast48h` echoed by `get_replant_advice` but absent from the schema fallback inventory | Open (source-verified) |
| F28-05 | Low | Residual `finalPlantingOverride` override path survives in settlement/type/invariant after public rejection | Open (defense-in-depth drift) |

## Resolved since prior audit

See [verification.md#Resolved since prior audit](verification.md#resolved-since-prior-audit):
prior **V28-01** (`finalPlantingOverride` accepted/stored) and **V28-02**
(`get_replant_advice` trusted caller `plantingDay`/`rainMmLast48h`) are both
**fixed in current source** and were re-derived, not assumed. Prior **F28-A**
remains open and is recorded as F28-01 above.
