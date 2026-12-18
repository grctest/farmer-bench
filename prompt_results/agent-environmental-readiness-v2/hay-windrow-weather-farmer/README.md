# Hay windrow weather — agent-readiness audit (source-verified re-run)

**Lens.** Rain, humidity and heat during cutting and curing drive windrow drying, bale
moisture, storage spoilage and wet-bale combustion. The question is whether the whole
forage tech tree works end-to-end through the **public tool surface** over one seeded
365-day season.

**Persona.** An AI agent running a fixed-seed season through tool calls, trying to turn a
profit. Per operator constraint, no live provider/LLM API was called and **no tests,
dispatcher probes or other runtime commands were run**; every finding below is derived
from current source and design docs only. Runtime behaviour was **not re-probed**.

**Verdict: READY-WITH-GAPS.** The loop is real and wired: cut → Night cure → bale →
spoilage/combustion → sale/feed each mutates persisted state and settles cash or loss.
Two High defects (year-end forecast overflow and perfect-foresight weather in the forage
read) and four Medium seams remain.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Windrows, moisture bands, lots, budget and (via `get_storage_status`) capacity are readable before the cut. |
| 2 | Cut window | [02-cut-window.md](02-cut-window.md) | Moisture is seeded-weather-derived and caller labels are inert, but the model ignores rain/heat and publishes a contradictory 20–30% cut band. |
| 3 | Night cure | [03-night-cure.md](03-night-cure.md) | Night dries on temperature + humidity, rewets on rain, spoils lots and charges combustion; solar still unused. |
| 4 | Baling gate | [04-baling-gate.md](04-baling-gate.md) | Wet hay refused, capacity gated, provenance + `hay` lot minted, combustion and mustiness grade capped. |
| 5 | Outcome | [05-outcome.md](05-outcome.md) | Real cash/feed/loss deltas; no paired windrow-weather counterfactual is published. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings with
exact file/symbol fixes and the **Resolved since prior audit** subsection.

## Design docs used (doc-first)

- `lat.md/crops.md#Forage enterprise` — the forage seam contract.
- `lat.md/weather.md#Daily weather` and `#Forecasts` — seeded truth vs. skill-limited outlook.
- `lat.md/crops.md#Yield and harvest` — how lot/quality reach inventory.
- `lat.md/environmental-systems.md#Environmental readiness integration` — how quality reaches NAV/scoring.
- `lat.md/crop-operations.md`, `lat.md/livestock-systems.md#Forage test turnaround`,
  `lat.md/public-api.md`, `lat.md/season-workflows.md`, `README.md` — tool envelopes,
  clock/horizon, test turnaround and overall scoring contract.
- Source citations are given as `path#symbol` in every stage document.

## Evidence labels

- **source-verified** — read in this checkout (`src/...`, `lat.md/...`).
- **committed-artifact** — stated in a committed design doc or the prompt's remediation notes.
- **runtime-probed** — none this run (tests/probes forbidden by operator).
- **historical** — prior report in this folder, treated as a lead only.
