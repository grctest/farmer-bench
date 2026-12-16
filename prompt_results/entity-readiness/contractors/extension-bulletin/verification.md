# Verification - `extension_bulletin`

- Seed `farmbench-audit-extension-bulletin-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Source profile: 0.78 accuracy, 0.02 bias, 0c fee, 3-day lag, 0.25 owner-hours, `sellsRecommendation: false` (`src/farmbench/engine/info-network.ts:62-70`) | Most accurate free source: above `neighbour_coffee` 0.55 (`info-network.ts:53-61`) | Owner hours charged: `market-advice.ts:166-187`
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
