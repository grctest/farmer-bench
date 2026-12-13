# Hay-windrow-weather farmer - environmental readiness audit

Fresh source-only audit of FarmBench through one narrow lens: rain, humidity and heat during
cutting and curing drive windrow drying, bale moisture, storage spoilage and wet-bale
combustion.

- Prompt: `prompts/environmental-prompts/56-hay-windrow-weather-farmer.md`
- Target: `prompt_results/agent-environmental-readiness-v2/hay-windrow-weather-farmer/`
- Persona: an AI agent playing one 365-day season on a fixed seed through public tool calls.
- Evidence class: source-verified. No run, dispatcher probe or live provider was executed
  (`_rerun/RULES.md`); runtime behavior is **not re-probed**.

## Verdict

**Conditional.** The core weather-to-moisture loop is real and wired: a mowed stand becomes a
curing windrow, the Night pass dries it from seeded weather (rain re-wets and cuts quality),
baling refuses severe-moisture hay, gates on storage capacity, mints a provenance lot plus an
ordinary `hay` inventory lot, and caps combustion loss at 20%. Stored lots spoil and lab tests
resolve. But the seam is undermined by: (1) a crash in the orientation reads on the last two
days of the season (`dailyWeather(seed, day + offset)` throws past day 365), (2) cut moisture,
curing and the cut window reading raw `dailyWeather` instead of the regime-aware weather
authority, so climate regime and field microclimate never reach the lens, (3) flat hardcoded
storage capacity with no structure basis or expansion path, (4) integer-floored spoilage that
never fires for ordinary lots, and (5) fall-only forage crops whose catalog harvest windows
mostly fall outside a 365-day run. The loop works, the economics and edge days do not.

Severity counts (this audit): Critical 0, High 2, Medium 9, Low 6 (17 findings).

## Deliverables

| File | Stage (prompt section 3) | Coverage |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation | status tool, windrow moisture, lots, capacity, feed budget |
| [stage-2-cut-window.md](stage-2-cut-window.md) | 2 Cut window | weather-derived cut moisture, cut-window advice, eligibility |
| [stage-3-night-cure.md](stage-3-night-cure.md) | 3 Night cure | `advanceForageNight`, windrow drying, spoilage, tests |
| [stage-4-baling-gate.md](stage-4-baling-gate.md) | 4 Baling gate | wet-hay refusal, storage capacity, provenance + `hay` lot, combustion cap |
| [stage-5-outcome.md](stage-5-outcome.md) | 5 Outcome | feed/cash/loss delta, forged moisture labels, 365-day payoff |
| [findings-and-fixes.md](findings-and-fixes.md) | - | severity-ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | - | source spot-checks and what was not re-probed |

## Method

Read the non-test `lat.md` docs and root `README.md`, then traced each stage from the public
tool entry (`manage_forage`, `manage_pasture`, `sell_forage`, `get_observation`,
`get_storage_status`) through the dispatcher work-order path to the engine helpers
(`src/farmbench/engine/forage.ts`, `forage-constants.ts`) and the Night pass in
`labor-system.ts`, separating **exposed**, **reachable** and **functional**. Advisory-only
helpers and parallel paths are reported as such.

## Caveats

- No profit figure is claimed; the 365-day outcome is reasoned from source-visible prices,
  windows and gates only.
- Line numbers can drift; findings name symbols.
