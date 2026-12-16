# Verification - `neighbour_coffee`

- Seed `farmbench-audit-neighbour-coffee-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Source profile: 0.55 accuracy, 0.08 bias, 0c fee, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false` (`src/farmbench/engine/info-network.ts:53-61`) | Rumour reliability banded: `RUMOUR_RELIABILITY` per tag (`info-network.ts:150-170`) | Owner hours are charged: `market-advice.ts` adds advice hours to `extendedSystems.wellbeing.workedHoursToday` (`src/farmbench/engine/market-advice.ts:166-187`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
