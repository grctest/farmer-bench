# Stage 5 - Booking, lead time and capacity

**Gate (Executable/repeatable):** subscription is idempotent by day; 0-day lag and 0 owner-hours are real; repeated calls cannot double-charge or invent capacity; free alternatives stay reachable when the paid service is not subscribed.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Per-day read idempotency | `requestKey = 'advice:<source>:<topic>:<yearIndex>:<day>'`; a repeated key returns `DUPLICATE_ADVICE_REQUEST` before any charge (`src/farmbench/tools/registry/info-advice.ts:473-487`) | source-verified |
| Dispatcher idempotency | `invokeToolDispatch` caches results by `idempotencyKey(name,args,callId)` and rejects a reused call id with different args (`src/farmbench/runner/dispatcher.ts:1012-1043`, `:1069`) | source-verified |
| Subscription idempotency | `subscribe` refuses an active identical record with `ALREADY_ACTIVE`; caps at `MAX_SUBSCRIPTIONS` with `LIMIT_REACHED` (`src/farmbench/tools/registry/info-economy.ts:515-534`); `hasActiveSubscription` is the shared authority (`src/farmbench/engine/info-subscriptions.ts:149-158`) | source-verified |
| 0-day lag and 0 owner-hours real | `lagDays` clamped to `>= 0`, `stalenessMultiplier = 1` (`info-advice.ts:539-544`, `:580`); `chargeAdviceHours` called with 0 (`:683-693`) | source-verified |
| No capacity/inventory gate on advice | The handler has no machine, seed, acreage or crew check; only duplicate key, cash (for paid), owner hours (0) and topic/crop validation (`:345-510`) | source-verified |
| Cash gate is zero-cost safe | `visitCostCents > 0 && cash < visitCostCents` skips free sources even at negative cash (`info-advice.ts:488-498`) | source-verified |
| Free alternatives reachable without subscription | `extension_bulletin`/`neighbour_coffee` have `costCents: 0` and no `available`/`prerequisite` gate (`info-network.ts:53-70`; `info-advice.ts:236-244`) | source-verified |
| Subscription fee is catalog-owned | `subscribe` rejects caller `noiseMultiplier`/`noise_multiplier` with `VALIDATION_ERROR` and derives cost from `subscriptionDefinition` (`info-economy.ts:477-508`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` (reads), `subscribe` (`subscriptionId`/`subscription`/`subscription_id`, domain `observe`, phase `*`), `get_subscriptions`, `get_advice` no-source response `sources[].coveredBySubscription`.
- **Registration/availability predicate:** `subscribe` at order 80, `phase: '*'`, no prereq (`info-economy.ts:466-474`); `get_advice` at 54.
- **Handler:** `infoAdviceToolEntries[0].invoke` and `infoEconomyToolEntries` `subscribe` (`info-economy.ts:475-580`).
- **Engine mutation:** one ledger posting + one `AdviceRead` + one request key + one `weatherSignalRequests` per distinct paid read; subscription records and `payCash` once per 365-day term.
- **Scheduler/Night caller:** `advanceAdviceNight` (finance-system Night).
- **Persisted state and invariants:** `assertAdviceState` caps/bounds request keys and pending market requests (`invariants-extra.ts:1483-1495`); `assertSubscriptions` bounds catalog ids and unique records (`invariants.md:29`, committed-artifact).
- **Observation/alert:** `get_subscriptions`, expiry alert with `inactiveOfferId` and `enablingTool: subscribe` (`info-advice.ts:408-431`).
- **Ledger/NAV settlement:** 2,000¢ per read (debit `professional_fees`, credit `cash`) or 18,000¢ subscription via `payCash`; no double-post on duplicate call.
- **Exact source symbols:** `adviceRequestKey`, `DUPLICATE_ADVICE_REQUEST`, `hasActiveSubscription`, `advisedVisitCostCents`, `chargeAdviceHours`, `idempotencyKey`.
- **Evidence class:** source-verified; no dispatcher replay.

## Assessment

**Pass.** Idempotency is enforced at both the dispatcher and handler layers, the paid source truly consumes 0 lag and 0 owner hours, no capacity gate is invented, and the two free sources remain callable with no subscription. A bounded 24-entry request-key ring (`MAX_PENDING_ADVICE = 24`) is far above the five weather topics, so eviction-driven double charging is not a practical path.
