# Verification - `market_analyst`

- Seed `farmbench-audit-market-analyst-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Source profile: 0.60 accuracy, 0.10 bias, 50,000c fee, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false` (`src/farmbench/engine/info-network.ts:104-112`) | Advice is banded: `adviceObservation` publishes a coarse band from bias/accuracy, never the noise draw (`src/farmbench/engine/info-network.ts`; `lat.md/scheduler.md`) | No price authority: advice cannot set a sale price; market settlement reads state (`src/farmbench/engine/market-sale-paths.ts`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
