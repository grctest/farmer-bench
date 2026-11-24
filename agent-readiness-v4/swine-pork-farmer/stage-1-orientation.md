# Stage 1 — Orientation (v4)

**Works.** `get_herd_status`, `manage_markets` with `weightClassAdvice` (`src/farmbench/engine/market-rhythm.ts:150-154`), `get_processor_queue` (`src/farmbench/tools/registry/markets.ts:1237`) and observation alerts are registered. Light probe: `get_processor_queue: true`.

**Broken.** `get_market_status` is still not a registered tool (probe: `false`), although `prompts/13-swine-pork-farmer.md:24` names it (SP-16). Observation still hides `stage`, `readyForMarket` and processor slots even though `cohortHealthReport` computes them (SP-8). Source-verified, runtime not re-probed.

**Fix.** Register a `get_market_status` alias or correct the prompt; project stage/readiness/processor slots into `buildObservation`.
