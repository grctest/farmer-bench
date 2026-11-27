# Stage 7: Catalog and tool wiring

Status: **Florist channel and bunch grade wiring exist; prompt absence claim stale.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/catalog/data/markets/markets.json` contains `florist_direct` (bunch, grades florist_a/b/c, 18% premium, 2 min/bunch) — the prompt claim of no florist channel is **stale**.
- `marketChannelsToolEntries` (`src/farmbench/tools/registry/market-channels.ts:137`) is spread into the registry at `src/farmbench/tools/registry.ts:164`; `sell_direct` is order 78 (`:333`). Closest owner for any future extension is `direct_local`, not a fabricated symbol. Verdict: **works**.
