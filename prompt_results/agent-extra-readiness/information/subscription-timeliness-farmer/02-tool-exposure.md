# Stage 2 — Tool exposure

`subscribe` is registered, routed and callable from a fixed-seed run. **Works.** [source-verified]

- Tool `subscribe` (order 80, domain `observe`, phase `*`) validates id, duplicate active record, cap, cash and setup hours (`src/farmbench/tools/registry/info-economy.ts:405-469`); registered through `infoEconomyToolEntries` (`registry.ts:136`).
- `createActiveSubscription` stamps startedAt and expiry via `addInfoDays` (`src/farmbench/engine/info-subscriptions.ts:102-120`), deterministic in seed-independent clock state.
