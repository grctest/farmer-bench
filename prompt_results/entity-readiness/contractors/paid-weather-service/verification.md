# Verification - `paid_weather_service`

- Seed `farmbench-audit-paid-weather-service-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Source profile: 0.82 accuracy, 0.01 bias, 2,000c fee, 0-day lag, 0 owner-hours (`src/farmbench/engine/info-network.ts:123-131`) | Subscription coverage: `coveredSourceIds: ['paid_weather_service']` (`src/farmbench/engine/info-subscriptions.ts:54`) | Free alternatives: `extension_bulletin` 0.78 (`info-network.ts:62-70`) and `neighbour_coffee` 0.55 (`:53-61`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
