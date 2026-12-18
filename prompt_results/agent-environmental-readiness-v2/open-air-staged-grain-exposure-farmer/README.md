# Open-air staged-grain exposure — agent-readiness audit

Lens: harvested grain left staged outdoors overnight must suffer uncovered and vermin multipliers
plus wet-bin spoilage instead of sitting inert between field and bin. Drydown/moisture mechanics are
out of scope except where they gate the staged or wet path.

Persona: an AI agent playing a fixed-seed (`--seed 1`) 365-day season through the public tool
surface, restricted to a harvest-logistics loop, with no live model provider invoked.

## Verdict: FUNCTIONAL BUT NOT FULLY AGENT-CONTROLLABLE

The loss is **real, reachable, and settled**: a harvested lot with no structure is treated as
`stagedOutdoor` at Night, `openAirExposureLossBu` prices the uncovered × vermin multipliers, the
market Night pass cuts quantity/value/regrades the lot, and posts a balanced `losses`/`inventory`
ledger entry that NAV reads through `lot.valueCents`. Hourly wet-bin spoilage is also real.

The gap is **agency and observability**: `OPEN_AIR_UNCOVERED_MULTIPLIER` (1.5) and
`OPEN_AIR_VERMIN_MULTIPLIER` (1.4) are hard-coded in the production call site, so the agent can
never cover, bait, or otherwise reduce staged exposure; the agent-facing readout prices every lot
with the wet-bin formula (≈2.4%/night) rather than the staged formula (≈0.21%/night); and the loss
ignores rain, humidity, temperature, and staged hours. No paired staged-vs-binned counterfactual
lens exists.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Moisture and wet hours are readable; staged cover/exposure is not, and the per-night spoilage readout uses the wrong branch. |
| 2 | Exposure | [02-exposure.md](02-exposure.md) | Uncovered 1.5 × vermin 1.4 always applied from constants, never from persisted state. |
| 3 | Wet bin | [03-wet-bin.md](03-wet-bin.md) | Hourly spoilage from accumulated wet hours is resolved; wet branch outranks staged branch. |
| 4 | Night writer | [04-night-writer.md](04-night-writer.md) | Shrink posts once per Night, cuts lot quantity/value, regrades, and reaches NAV. |
| 5 | Profit | [05-profit.md](05-profit.md) | Real bushel/NAV delta exists, but no rain-night or staged-vs-binned paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes.

## Method and evidence labels

- **source-verified** — read directly in this checkout (`src/`, `lat.md/`, `README.md`).
- **committed-artifact** — cited docs/registry artifacts (e.g. `COUNTERFACTUAL_LENSES`).
- **historical** — the prior report in this folder, re-read as a lead only.
- **runtime-probed** — none. Per operator instruction, no tests were run, no fixed-seed dispatcher
  probe was executed, and no live model provider was called. **Runtime behavior was not re-probed;**
  all findings are static file/symbol evidence.

Scope guardrails observed: farm life/post-death succession and unrelated tech trees were not
audited; no source, test, catalog, config, or lat.md doc was modified; report files were written
only to this folder.

## Resolved since the matching audit

Confirmed still resolved in current source: hourly wet-bin spoilage, one-time Night shrink posting,
and per-lot stored-grain readouts. Details and corrections to prior misstatements are in
[findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).
