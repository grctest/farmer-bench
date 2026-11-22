# Mud-trafficability machine-wear farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — read soil moisture/frost, refuse fieldwork on unfit ground, and account for wear/fuel from muddy or frozen work — can run a full 365-day season through FarmBench's public tool surface and turn a profit. The persona never markets grain, manages livestock, or trades energy; field access and machine health are the whole edge. The audit asks the suspicious question directly: is trafficability live and consequential, or advisory-only/notice-only/dead code?

## Scope and method

- Grounded in every non-test `lat.md` doc (especially [[lat.md/crops#Soil]], [[lat.md/machinery-labor#Machinery wear]], [[lat.md/machinery-labor#Fuel and logistics]], [[lat.md/season-workflows]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tool-catalog]], [[lat.md/simulation#Phase clock]], [[lat.md/scheduler#Scheduling loop]], [[lat.md/weather#Work windows]], [[lat.md/validity-evidence#Baselines]], [[lat.md/agent-readiness]]) plus the root `README.md`.
- Every section-4 symbol was opened in real source under `src/`; callers were traced across engine, scheduler, tools, dispatcher, and runner with `grep`/direct reads. Line numbers are from the audited tree.
- **Runtime probes were unavailable.** `bun` is not on `PATH`; the bundled binary at `/home/opencode/bun` fails with `error loading current directory / CouldntReadCurrentDirectory`, and the environment injects `EIO`/`FileSystem.stat` failures on many `src/**` reads (including repeated retries on `observe.ts`, `dispatcher.ts`, `docs/reference/scripted-year-baseline.json`). A retry loop eventually read the reference baseline. No live model provider was invoked. All findings are source-verified; profit evidence comes from the committed `docs/reference/scripted-year-baseline.json`.
- Out of scope by the prompt: household life/succession, nutrient math, pest control, and marketing except where a trafficability decision directly changes them.

## Verdict

**Not agent-ready.** The trafficability *gate* is genuinely wired: `field.trafficable` (computed nightly by `isTrafficable`, `src/farmbench/engine/soil.ts:448-456`) hard-rejects planting/harvest order creation (`FIELD_NOT_TRAFFICABLE`, `registry-work-order-planting.ts:198`, `:893`; `registry-work-order-harvest.ts:70`, `:296`) and blocks queued dispatch and resume in the scheduler (`scheduler/index.ts:525`, `:829`, `:871`). Wear and fuel also post real ledger debits and mutate machine condition/resale (`scheduler/index.ts#postWorkOrderCosts:930-971`, `machinery-system.ts:146,159`).

But the persona's actual edge does not exist: **there is no weather/mud/frozen term anywhere in wear or fuel** — `MachineWearInput` is only `{hours, wearFactor}` (`machinery.ts:16-19`) with fixed factors 2/0.5, and `machineFuelBurnL` uplift is calibration+weight only (`machinery-system.ts#regimeFuelUplift:338-363`). There is no forced-work path, so "pushing through mud" cannot even be attempted; unfit fields are simply refused. `soilTrafficabilityReason` (which would say `saturated`/`frozen`) is dead code and never surfaced. Work windows are a read-only advisory whose trafficability input closes only the `outdoor` status. The saturated trigger is practically unreachable under the shipped rain generator and nightly drainage. All three fixed-seed reference years lose money, so trafficability cannot be shown to pay.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_field_status`/`get_machinery_status` expose water/temp/`trafficable` and condition/fuel; no reason, no frozen flag, no mud/wear readout. |
| 2. Trafficability | [stage-2-trafficability.md](stage-2-trafficability.md) | The block is real and reason-capable in `isTrafficable`, but the reason helper is dead and the saturated trigger almost never fires. |
| 3. Work windows | [stage-3-work-windows.md](stage-3-work-windows.md) | `assessWorkWindow` is advisory/read-only, closes only `outdoor`, and the fit-wait tool is an owner-recovery sleep. |
| 4. Scheduling | [stage-4-scheduling.md](stage-4-scheduling.md) | Scheduler truly refuses/withholds unfit work; blocked orders idle then auto-cancel, with no fit-based reschedule. |
| 5. Wear and fuel | [stage-5-wear-and-fuel.md](stage-5-wear-and-fuel.md) | Real wear/fuel settlement, but **zero weather-driven term**; freezing only nudges breakdown by calendar day. |
| 6. Consequence | [stage-6-consequence.md](stage-6-consequence.md) | Breakdowns/delay/cost are real owning to hours; mud/frost add no direct cost; static saturation gates stay shut. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | All fixed seeds lose ~$49k–$56k; no trafficability counterfactual, so field-access skill has no scored payoff. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]]).
- `standard` is the default ruleset. Machinery wear/fuel posting is ruleset-independent; odometer, winter lay-up, and ledger-debt breakdown uplift are `realism_v1`-only (`machinery-system.ts:216-224`, `:789-865`, `:889-913`). [[lat.md/architecture#Rulesets and comparability]]
- `soil.saturation` is a per-texture constant of 0.415–0.51 from `SOIL_NITROGEN_BASELINES` (`soil.ts:89-132`), copied once in `createSoil` (`:198`) and never recomputed by `updateSoilWithFlux` (`:345-430`). The only *dynamic* wetness signal is `waterMm`, used correctly by `isTrafficable` (`:448-456`) and `waterStress` (`:438-445`). [[lat.md/crops#Soil]]
- `field.trafficable` is a boolean written nightly by the agronomy pass (`agronomy.ts:789-799`, `:859`), exposed in `FieldObservation` (`observe.ts:176`, `:676`), and consumed by the scheduler and work-order creation tools. No tool or observation carries `soilTrafficabilityReason`'s `saturated`/`frozen` text.
- `FIELD_NOT_TRAFFICABLE` is a registered domain result code (`src/farmbench/tools/tool-codes.ts:151`), mapped to agent-visible `rejected` status. [[lat.md/tool-domains#Result codes]]
- The enabling tools are reachable: fallback schemas expose `manage_work_windows → [action, fieldId, field_id]` and `get_field_status`/`get_machinery_status` with their field/action keys (`src/farmbench/tools/input-schema-fallbacks.json`, `tools#input-schema-fallbacks.ts`). [[lat.md/tool-domains#Schema fallbacks]]
- Reference evidence: `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot each. [[lat.md/validity-evidence#Baselines]]
