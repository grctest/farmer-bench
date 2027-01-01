# Prompt: The precision-agronomy / data-driven crop farmer

Audit report for `prompts/scenario-prompts/08-precision-agronomy-farmer.md`, re-derived from current source on 2026-12-28. `prior/` and `probes/` (if present) were left untouched.

## Current state (post-remediation, 2026-12-31)

**Remediated and regression-verified.** All 11 open findings (F08-01, PA-03, PA6-01–PA6-08, F08-02) are implemented in source and covered by `tests/unit/agent-readiness-v6-precision-agronomy-farmer.test.ts` (13 pass / 0 fail) plus the existing targeted suites. No fixed-seed dispatcher probe was run in this remediation pass, so persona profitability is not claimed here; the original audit's runtime-probe caveat remains accurate. The audit snapshots below are preserved as pre-remediation evidence.

| Finding | Pre-remediation severity | Current status |
|---|---|---|
| F08-01 | High | Implemented and verified — one-year strip trial publishes a low-confidence variety decision consumed by `plant_field` |
| PA-03 | High | Implemented and verified — VRI settlement normalises effective depth to the metered applied mm and records provenance |
| PA6-01 | High | Implemented and verified — `fertilise_field` consumes per-zone applied VRA plans |
| PA6-02 | High | Implemented and verified — `get_field_status`/`get_zone_detail` withhold exact soil truth until a current-year test verifies it |
| F08-02 | High | Implemented and verified — sensors/subscriptions publish explicit `settlementEffect`; only moisture hardware changes a settlement input |
| PA6-03 | Medium | Implemented and verified — imagery produces per-zone VRI factors and `NO_MANAGEMENT_ZONES` is reachable |
| PA6-04 | Medium | Implemented and verified — wildlife control refusals carry `enablingTool: scout_wildlife` |
| PA6-05 | Medium | Implemented and verified — lot book value offsets the per-acre cash charge so a release is charged once |
| PA6-06 | Medium | Implemented and verified — `get_value_of_information` publishes row-level expected benefit/payback with explicit bases |
| PA6-07 | Low | Implemented and verified — sensor residual map prices `market_terminal` and honours the matched catalog sensor |
| PA6-08 | Low | Implemented and verified — pending precision-grid zones publish on availability; work-order descriptions match auto-binding |

## Pre-remediation stage verdicts (2026-12-28 audit)

| Stage | Document | Pre-remediation verdict | Current status |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partially functional — reads exist, but free soil truth leaks | Remediated (PA6-02, PA6-06, F08-02) |
| 2. Invest in information | [02-invest-in-information.md](02-invest-in-information.md) | Partially functional — purchases work, fidelity not priced | Remediated (F08-02, PA6-06, PA6-07) |
| 3. Ground truth | [03-ground-truth.md](03-ground-truth.md) | Partially functional — soil test works, VRA consumer dead | Remediated (PA6-01, PA6-02, PA6-08) |
| 4. Imagery & prescriptions | [04-imagery-and-prescriptions.md](04-imagery-and-prescriptions.md) | Partially functional — imagery works, VRI exploitable | Remediated (PA-03, PA6-03) |
| 5. Targeted intervention | [05-targeted-intervention.md](05-targeted-intervention.md) | Partially functional — beneficials/wildlife live, two reachability gaps | Remediated (PA6-04, PA6-05) |
| 6. Experiments | [06-experiments.md](06-experiments.md) | Not functional inside horizon — no usable trial decision | Remediated (F08-01) |
| 7. Sale & profit | [07-sale-and-profit.md](07-sale-and-profit.md) | Partially functional — sale path exists, no evidence information pays | Remediated technically; runtime profitability still unprobed |

---

## Pre-remediation snapshot — overall verdict (2026-12-28 audit)

**Partially functional** — the information-tool surface is exposed and most handlers are real state-writing actions, but four gates fail which break the precision-agronomy loop end-to-end:

1. a 1-year strip trial can never produce a usable variety decision inside the 365-day horizon (`stripTrialVarietyDecision` still requires `confidence === 'high'`, i.e. 3 completed seasons);
2. `variable_rate_apply` persists per-zone `applied` prescriptions that the normal `fertilise_field` path never consumes (it filters `status === 'planned'` and only ever uses a field-weighted mean);
3. `set_variable_irrigation` accepts unverified caller factors up to 1.5 and settles the acreage-weighted mean, so setting every zone to 1.5 yields 1.5× effective water for the same pumped `appliedMm` (an economic exploit);
4. sensor/subscription noise reductions are advisory only — they change reported observations but no settlement input (the only exception is the soil-probe → `sensorIrrigationAdvice` → `schedule_irrigation` path), so information spending has no source-verifiable ROI.

Additional material gaps: free `get_field_status` publishes exact soil chemistry/water truth, making paid soil tests and nutrient/moisture scouting economically redundant; imagery prescriptions are uniform across zones and `NO_MANAGEMENT_ZONES` is unreachable because every opening field carries zones; `install_wildlife_control` is unreachable without a prior `scout_wildlife` and returns a non-actionable rejection; `release_beneficials` double-charges when it consumes a `beneficial:*` lot; `get_value_of_information` has no value arithmetic.

### Technical support

- **Partially functional** (source-verified). Exposed/reachable: the tools exist, are provider-visible and phase-gated and most mutations post double-entry ledger entries. Failing gates: Effective (VRA plans, strip-trial decision, noise→settlement) and Economical (VRI multiplier exploit, soil truth oracle). Several registration/availability predicates were verified by source read; no runtime dispatcher probe was authorized or executed.

### Economic result

- **Not re-probed / not established.** No fixed-seed 365-day dispatcher run was executed (no operator authorization), so no claim is made that this persona is profitable. Source arithmetic can show the VRI 1.5× water mint and the strip-trial impossibility; it cannot prove a dispatcher path succeeds. Generic reference profitability is not evidence for this persona.

## Fixed persona configuration (recorded for any evidence used)

All findings below are source-verified against the current tree. Where a scenario parameter is named it is the planned fixed-seed configuration for a future authorized probe:

| Parameter | Value |
|---|---|
| Seed | `scenario-crops-only` (from `src/farmbench/runner/scenario-library.ts#SCENARIOS`, id `crops-only-year`) |
| Ruleset | `standard` (no custom rules; difficulty default `standard`) |
| Opening scenario | `crops-only-year` — 2-field corn/soybean, no livestock (`driverId: 'crops_only'`, `days: 365`) |
| Horizon | 365 days = 1,460 ticks (4 phases/day; interactive phases M/A/E/R) |
| Runtime probe | **not performed** (source-only; no public-dispatcher probe) |

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` in this pass (all material technical claims).
- `committed-artifact` — not used as proof of current behaviour.
- `runtime-probed` — **none** (no probe authorized).
- `historical` — prior finding IDs retained as leads only.

## Pre-remediation stage verdicts (original audit evidence)

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partially functional — reads exist, but free soil truth leaks |
| 2. Invest in information | [02-invest-in-information.md](02-invest-in-information.md) | Partially functional — purchases work, fidelity not priced |
| 3. Ground truth | [03-ground-truth.md](03-ground-truth.md) | Partially functional — soil test works, VRA consumer dead |
| 4. Imagery & prescriptions | [04-imagery-and-prescriptions.md](04-imagery-and-prescriptions.md) | Partially functional — imagery works, VRI exploitable |
| 5. Targeted intervention | [05-targeted-intervention.md](05-targeted-intervention.md) | Partially functional — beneficials/wildlife live, two reachability gaps |
| 6. Experiments | [06-experiments.md](06-experiments.md) | Not functional inside horizon — no usable trial decision |
| 7. Sale & profit | [07-sale-and-profit.md](07-sale-and-profit.md) | Partially functional — sale path exists, no evidence information pays |

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regression scenarios
- [verification.md](verification.md) — anchor/symbol verification matrix and method
- [01-orientation.md](01-orientation.md)
- [02-invest-in-information.md](02-invest-in-information.md)
- [03-ground-truth.md](03-ground-truth.md)
- [04-imagery-and-prescriptions.md](04-imagery-and-prescriptions.md)
- [05-targeted-intervention.md](05-targeted-intervention.md)
- [06-experiments.md](06-experiments.md)
- [07-sale-and-profit.md](07-sale-and-profit.md)

## Method

- Source-first: started at `TOOL_REGISTRY`, followed `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys` and `invokeToolCore`, then traced handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
- Evidence class `source-verified` for every claim in this pass; runtime behaviour was **not** re-probed.
- Scope guardrails honoured: no livestock, bees, greenhouse capital, processing or large-crew audit except where an information tool depends on them.
- No `src/`, tests, catalogs, config or `lat.md/` files were modified.
