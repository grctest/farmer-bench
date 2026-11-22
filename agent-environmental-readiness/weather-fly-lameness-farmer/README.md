# Weather-fly-lameness farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental husbandry strategy** — hot months drive fly-strike and shearing relief, wet months drive footbath/lameness pressure, and barn hygiene limits penalties — can run a full 365-day season through FarmBench's public tool surface with a fixed seed and no live model provider. The agent does not run breeding/genetics, ration formulation, or marketing; weather-driven husbandry is the whole edge.

## Scope and method

- Grounded in the non-test `lat.md` docs (especially [[lat.md/livestock-systems]], [[lat.md/environmental-systems]], [[lat.md/nutrient-herd-detail]], [[lat.md/weather]], [[lat.md/tool-domains]], [[lat.md/tool-catalog]], [[lat.md/livestock]], [[lat.md/tools]], [[lat.md/simulation]], [[lat.md/scoring]], [[lat.md/agent-readiness]]) plus the root `README.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.
- Every section-4 symbol was opened in real source under `src/` and its callers traced through the tool registry, dispatcher, work orders, night passes and simulation systems. Source files were copied to `/tmp/opencode` with retries because the audit environment injects `EIO`/`FileSystem.stat` errors on many `src/**` reads; the copy used for analysis was verified byte-identical (md5 `ffc68edb4a5965c6f812bd2b19d995b3`) to a fresh copy of `src/farmbench/engine/livestock-husbandry.ts`.
- Intended lightweight runtime probes could **not** run: there is no `bun` on `PATH`, `/workspace/.tools/bun` fails with `Input/output error`, and `/home/opencode/bun` fails with `error loading current directory`. No live model provider was invoked. Findings are therefore source-verified plus the committed artifact `docs/reference/scripted-year-baseline.json`.

## Verdict

**Not agent-ready.** The weather signal does reach husbandry (`weatherForRunDay` → `herdDiscipline` → `programmePenalties`), and three of the four husbandry handles are genuinely wired and settle state: `manage_livestock action=fly_control` sets a matching fly window and cancels the strike penalty, `husbandry_task shear` stamps `care.lastShearYearIndex`/`lastShearDay` so `shearReliefActive` reduces both strike and heat-intake loss, and `manage_predation action=hygiene` runs the paid `checkBarnHygiene` round that mutates bedding/pest counters. But the loop fails its central promise in three ways: (1) the footbath/lameness penalty can **never** be relieved because `herdDiscipline` passes `lastFootbathOrdinal: null` unconditionally (`src/farmbench/engine/livestock-husbandry.ts:206`), so a ruminant is penalised on every wet day no matter how diligently the agent uses the footbath tool; (2) all husbandry health penalties are swamped by a `+0.25`-per-tick health recovery (`src/farmbench/engine/livestock.ts:247-249`) that exceeds the largest possible nightly deduction, so a fed herd's health, body condition and welfare premium never diverge and fly/lameness pressure is effectively cosmetic; and (3) the small fly/lameness mortality rate is divided by four at night and then floored to whole head (`livestock-tick.ts:365`, `livestock.ts:234-236`), so a typical herd never loses an animal to strike or lameness. No fly/lameness/shear pressure appears in `buildObservation` alerts or `get_herd_status`, `get_profit_levers` advertises an unregistered `shear_wool` tool, and no fixed-seed 365-day year is profitable (seed 1: −$56,345.94).

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Hot/wet forecast and climate reads work; no fly/lameness/shear pressure or enabling tool in observation. |
| 2. Fly pressure | [stage-2-fly-pressure.md](stage-2-fly-pressure.md) | Hot-month strike penalty is live and `fly_control` prevents it; relief is not observable and mortality is rounded away. |
| 3. Lameness pressure | [stage-3-lameness-pressure.md](stage-3-lameness-pressure.md) | Wet-day penalty fires but is **unconditionally applied** — footbath upkeep cannot relieve it. |
| 4. Shearing | [stage-4-shearing.md](stage-4-shearing.md) | `husbandry_task shear` genuinely sets relief stamps and heat recovery; `shear_wool` lever is a dead recommendation. |
| 5. Hygiene | [stage-5-hygiene.md](stage-5-hygiene.md) | Paid `checkBarnHygiene` mutates bedding/pests and feeds disease introduction, but does not touch lameness. |
| 6. Condition | [stage-6-condition.md](stage-6-condition.md) | `bodyConditionScore` runs, but daily health recovery pins health at 100 so managed/unmanaged herds do not diverge. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | **All fixed seeds lose ~$49k–$56k; husbandry cannot move NAV through health or condition.** |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases/day × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]). Verified by the committed baseline's `days: 365`.
- `standard` is the default ruleset; `realism_v1` adds zones/cohorts and catalog systems ([[lat.md/architecture#Rulesets and comparability]]). All findings here are on the `standard` path.
- Weather path is real: `dailyWeather` (`weather.ts:103-148`) produces `tMaxC`/`precipMm`; `weatherForRunDay` (`:956-971`) applies the climate regime (`applyClimateRegime`, `:609-639`, wet ×1.45 precip, heat +4 °C); `herdDiscipline` (`livestock-husbandry.ts:98-134`) resolves it and `programmePenalties` (`:458-514`) reads `tMaxC >= 27` and `precipMm > 3`. [[lat.md/weather#Daily weather]]
- Provider-facing argument schemas are mostly generated fallbacks. `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-237`) merges `action`, `herdId`, `task`, `product`, `head`, `species`, `unit` etc. into every generated schema; the JSON records `manage_livestock`/`husbandry_task`/`manage_predation` argument keys. [[lat.md/tool-domains#Schema fallbacks]]
- `manage_predation` is registered once via `predationToolEntries` (`src/farmbench/tools/registry/predation.ts:20-127`); `husbandry_task` via `src/farmbench/tools/registry/animal-care.ts:195-205`; `fly_control`/`footbath`/`programme_status` are actions of `manage_livestock` routed by `handleParasiteActions` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:64-90` → `registry-livestock-parasites.ts:20-326`). No duplicate registrations were found.
- Reference evidence: `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots:1`. [[lat.md/validity-evidence#Baselines]]
- Runtime reproducibility is itself a limitation: no usable `bun` binary exists in this environment and many `src/**` reads inject EIO; see [findings-and-fixes.md](findings-and-fixes.md) F-09.
