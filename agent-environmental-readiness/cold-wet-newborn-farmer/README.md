# Cold-wet-newborn farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — read cold-and-wet days, keep bedding dry, deploy brooders and creep zones around newborn cohorts, and track neonatal mortality against protection — can run a full 365-day season through FarmBench's public tool surface. The persona does not run breeding/genetics programmes, health campaigns, marketing, or adult heat/winter-ration strategy: young-stock protection is the whole edge.

## Scope and method

- Grounded in all non-test `lat.md` docs, prioritising [[lat.md/livestock#Herds]], [[lat.md/livestock-systems#Nutrition and growth]], [[lat.md/livestock-systems#Welfare and husbandry]], [[lat.md/nutrient-herd-detail#Body condition and hazards]], [[lat.md/nutrient-herd-detail#Reserves and mortality]], [[lat.md/weather#Daily weather]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tool-catalog#Field and animals]], [[lat.md/tools#Observations]], [[lat.md/simulation#Phase clock]], [[lat.md/validity-evidence#Baselines]], [[lat.md/agent-readiness]] and the root `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations; traced its callers, the dispatcher/tool registration, work-order/Night settlement, and the climate/weather inputs.
- Intended fixed-seed (`--seed 1`) probes could **not** run: this environment injects `Input/output error` / `CouldntReadCurrentDirectory` failures on `src/**` and on every available `bun` binary (`node_modules/.bin/bun`, `/workspace/.tools/bun`, `/home/opencode/bun`). No live model provider was invoked. Findings are therefore source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); runtime unreproducibility is recorded in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Not agent-ready as a perceivable, rewarded strategy — but the engine mechanics are genuinely live.** Unlike the rain-crusting tree in the sibling audit, the three section-4 assessments are **not dead code**: `assessColdWetNewborn` (`src/farmbench/engine/livestock-ration.ts:930-985`) is called with real seeded weather (`tMinC`, `precipMm`), real shelter state (`herd.shelterKind`), real bedding recency, and a real newborn flag inside `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:289-325`); its head loss, health penalty, mortality, gain and yield multipliers are settled into herd state by `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:353-368,803-819,889-917`). The microclimate, shelter and bedding tools exist and mutate real state.

The loop breaks at the **agent surface and incentives**: cold-wet assessment is only evaluated when the agent has already declared `shelterKind`, so an unmanaged herd with newborns suffers **zero** cold-wet losses (neglect is safer than declaring exposure); `HerdObservation` exposes no shelter/brooder/creep/newborn/exposure fields and no pre-loss cold-wet alert exists, so the agent cannot see exposure versus protection; the creep helper is called with hardcoded `(false, 10)` so its "warm" branch is unreachable and the loss is a constant 3 head; the brooder is a declared constant compared against a hidden age curve with no physical drift; and `newbornLossShare` is applied to **total herd head** rather than newborn head. No fixed-seed 365-day year is profitable (seed 1: −$56,345.94) and no cold-wet scenario, driver or protection-vs-neglect counterfactual exists, so the strategy cannot be shown to move NAV.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Weather/forecast reads work; herd view hides shelter, brooder, creep, newborn and exposure state. |
| 2. Cold-wet assessment | [stage-2-cold-wet-assessment.md](stage-2-cold-wet-assessment.md) | Live risk curve on real weather, but gated on `shelterKind !== undefined` and never surfaced before losses. |
| 3. Bedding and dry zones | [stage-3-bedding-and-dry-zones.md](stage-3-bedding-and-dry-zones.md) | `husbandry_task task=bedding` sets real care stamps that flip `beddingDry`; no dry-zone spatial state. |
| 4. Brooders | [stage-4-brooders.md](stage-4-brooders.md) | `assessBrooder` is wired and settles mortality, but temp is a declared constant vs a hidden age curve. |
| 5. Creep zones | [stage-5-creep-zones.md](stage-5-creep-zones.md) | Reachable and settles head loss, but helper called with hardcoded `(false, 10)`; CREEP_OK unreachable. |
| 6. Mortality settlement | [stage-6-mortality-settlement.md](stage-6-mortality-settlement.md) | Real head loss/health/mortality/gain/yield settlement; loss share applied to whole-herd head. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | All fixed seeds lose ~$49k–$56k; no cold-wet driver or counterfactual; protection cannot be shown to pay. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]]). Newborn loss/health/mortality from `herdDiscipline` apply only on the `night` phase (`src/farmbench/engine/livestock-tick.ts:364-368`).
- The standard/ruleset split matters: all section-4 assessments are in the **whole-herd standard path** and run identically with or without realism detail; no per-cohort/individual newborn state drives them ([[lat.md/architecture#Rulesets and comparability]], [[lat.md/livestock#Detail levels]]).
- `herdDiscipline` begins with `if (!herdUnderManagement(herd)) return quiet;` (`src/farmbench/engine/livestock-husbandry.ts:121`), and `herdUnderManagement` (`:37-59`) keys on the presence of management seams (`shelterKind`, `brooderTempC`, `creepZoneWarmed`, `care`, `feedLot`, …). The cold-wet block is additionally gated on `herd.shelterKind !== undefined` (`:292`). An unset seam means no assessment and no loss — the central perverse incentive (F-01).
- The three helpers are used **only** by `herdDiscipline` in production; no other `src/` caller exists. `bodyConditionScore` (`src/farmbench/engine/livestock-depth.ts:9-16`) is live via `livestock-tick.ts:717`, not dead.
- State mutations behind the persona are reachable through one tool, `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts:8-22`), which routes `action=microclimate` to `microclimateLivestock` (`registry-livestock-husbandry.ts:1090-1188,1434`), `action=shelter` to `shelterFollowup` (`registry-livestock-followups.ts:783-848,1061`), and `action=parturition` (`:1427`, sets `daysSinceBirth:0` at `:1389`); bedding uses `husbandry_task task=bedding` (`registry/animal-care.ts:195-252`).
- Provider-facing fallback schemas omit the microclimate/shelter arguments (`src/farmbench/tools/registry.ts:234-247`; `src/farmbench/tools/input-schema-fallbacks.ts:115-247`) even though dispatch validation is permissive and `ALL_TOOL_ARG_KEYS` contains them (`registry.ts:214-231,295-297`) — an agent must guess argument names; [[lat.md/tool-domains#Schema fallbacks]].
- Reference evidence: `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot; [[lat.md/validity-evidence#Baselines]].
