# Stage 2 — Tool exposure

**Question:** is the subscribe action registered, routed and callable from a fixed-seed `--seed 1` run?

**Source-verified — yes.** `src/farmbench/tools/registry/info-economy.ts#subscribe` (order 80, domain `observe`, phase `*`) resolves a catalog id through `subscriptionDefinition`, rejects `ALREADY_ACTIVE` via `hasActiveSubscription`, enforces `MAX_SUBSCRIPTIONS = 12`, checks cash and owner hours, debits with `payCash`, and persists `subscriptionRecords` plus the legacy `subscriptions` id list through `withInfo`. It returns the subscription, cost, owner hours and `expiresAt = addInfoDays(current, durationDays)`.

`infoEconomyToolEntries` is spread into `TOOL_REGISTRY` at `registry.ts:136`; the dispatcher resolves it by name at `runner/dispatcher.ts:971`. The tool's input aliases (`subscriptionId`/`subscription`/`subscription_id`) are handled by `stringArgAny`.

**Runtime status:** not probed (`bun` unavailable).

**Verdict:** functional. No finding.
