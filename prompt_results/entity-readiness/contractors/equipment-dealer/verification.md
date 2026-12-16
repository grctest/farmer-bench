# Verification - `equipment_dealer`

- Seed `farmbench-audit-equipment-dealer-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Advice source profile: 0.65 accuracy, 0.20 bias, 0c fee, 0-day lag, 0.25 owner-hours, `sellsRecommendation: true` (`src/farmbench/engine/info-network.ts:95-103`) | Used machine state: `USED_MACHINE_CONDITION = 58` (`src/farmbench/engine/machinery.ts:632`) | Standing-neutral relationship: `COUNTERPARTY` has no dealer key; recommendation/quote helpers read catalog state (`lat.md/machinery-labor.md`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
