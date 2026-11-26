# Stage 3 — Best time to engage (freshness and early ordering)

**Verdict: Not functional.** Early engagement is cheap and fast, but the advertised freshness window is display-only: `expiresAt` is never persisted or checked by any consumer, so nothing enforces that the advice is current when acted on.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_advice` publishes `lagDays`, `publishedLagDays`, `observedAt`, `expiresAt`, `freshnessDays`. |
| Reachable | Pass | 0¢ fee and 0-day lag; no subscription required for the dealer source. |
| Executed | Partial | The read runs; the freshness contract does not (ED-03). |
| Effective | Partial | The number is fresher than lagged sources, but no consumer discounts a stale read. |
| Observable + recoverable | Fail | `expiresAt` is returned but never resurfaced on later reads or in observation. |
| Settled + durable | Pass | No monetary posting for the 0¢ source. |
| Repeatable + economical | Pass | Free repeat calls; only the 16 h owner-hours cap applies. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `get_advice {source, topic}`; `freshnessDays` in output only | `src/farmbench/tools/registry/info-advice.ts:48-53, 254-271` | source-verified |
| Registration / availability | Phase `*`, no prerequisite; reachable in all interactive phases | `src/farmbench/tools/registry.ts:452-517` | source-verified |
| Handler | `lagDays = advisedLagDays(source.lagDays, subscriptions, current)` → 0 for dealer; `observedAt = offsetInfoDays(current, -lagDays)`; `expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS)` | `info-advice.ts:157-161, 263-265`; `src/farmbench/engine/info-subscriptions.ts` (`advisedLagDays`) | source-verified |
| Engine mutation | `adviceVisits += 1`, owner-hours += 0.25; **no** persisted expiry record | `info-advice.ts:225-251` | source-verified |
| Scheduler / Night caller | None; lead-time delivery notice runs at Night independently (`applyDeliveryNotices`) | `src/farmbench/engine/machinery-system.ts:843-860`; `machinery-system.ts:313` | source-verified |
| Persisted state + invariants | Only `adviceVisits`; no expiry field in `InfoEconomyExtension` | `src/farmbench/engine/state/types.ts:225-235`; `src/farmbench/engine/state/invariants.ts:89` | source-verified |
| Observation / alert | No alert warns that a prior read is past its window; `get_info_network` shows `adviceVisits` but not expiry | `src/farmbench/tools/registry/info-economy.ts:129-144`; `src/farmbench/engine/observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | None | `info-advice.ts:205-224` | source-verified |
| Freshness constant ownership | `ADVICE_FRESHNESS_DAYS = 3` declared in the tool file; repository-wide search finds only two uses, both constructing output fields | `src/farmbench/tools/registry/info-advice.ts:40-41, 97-98, 264-265` | source-verified |

## Full trace

The persona's timing rule is visible in source: the dealer is 0-day lag / 0¢, whereas new machinery carries a catalog lead time (`src/farmbench/engine/machinery.ts:348-365`) and `buy_machine` stamps `availableYearIndex`/`availableDay` from `dayOrdinal + leadTimeDays` (`src/farmbench/tools/registry/machinery.ts:355, 425-461`). `machineDelivered` gates binding to work (`machinery.ts:390-398`; `src/farmbench/engine/scheduler/machine-capability.ts:93`), so ordering early enough matters. Tier lead times are discoverable to an agent that calls `get_advice`/`get_info_network`? No: lead times live on catalog equipment records (`catalog/data/equipment.json`) and are surfaced by `get_machinery_status` only for machines already owned, not by a pre-purchase quote tool. The agent can see the lead time in `buy_machine` output *after* ordering, not before committing — a separate discovery limitation.

Freshness: `ADVICE_FRESHNESS_DAYS` is computed into `expiresAt` on both the free and paid branches (`info-advice.ts:97-98, 264-265`) and incremented into nothing else. `infoNotExpired` exists (`src/farmbench/engine/info-state.ts:213`) and is used by sensors, subscriptions, imagery and letters, but **not** by the advice path. No state field stores a per-read expiry, and no consumer discounts an aged read. **Finding ED-03.**
