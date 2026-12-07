# Stage 2 — Tool exposure

Is the subscribe action registered, routed and callable from a fixed-seed run?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Tool defined | Yes | `src/farmbench/tools/registry/info-economy.ts:451-545` |
| Routed | Yes | merged at `src/farmbench/tools/registry.ts:141` |
| Duplicate blocked | Yes | `info-economy.ts:484-496` |
| Limit enforced | Yes | `info-economy.ts:497-503` |
| Cash limit | Yes | `info-economy.ts:504-513` |
| Setup hours charged | Yes | `info-economy.ts:514-517` |
| Persisted | Yes | `info-economy.ts:527-535` |

## Trace

- Tool/schema: `subscribe` with `subscriptionId`/`subscription`/`subscription_id` (`info-economy.ts:459-464`).
- Handler: `createActiveSubscription` (`info-economy.ts:518-521`, `src/farmbench/engine/info-subscriptions.ts:103`).
- Engine mutation: cash, owner hours, `subscriptionRecords`.
- Evidence class: source-verified.

Verdict: Stage functional.
