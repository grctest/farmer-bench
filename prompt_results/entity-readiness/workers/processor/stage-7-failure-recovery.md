# Stage 7: Failure modes and recovery

**Verdict: PASS.** Processor delivery rejections are specific and non-destructive, and standing failure paths fail safely.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Failure mode | Observed behaviour | Evidence | Class |
|---|---|---|---|
| Missing counterparty key | resolver falls back to base `processor` (neutral default) | `src/farmbench/engine/reputation.ts:326-335` | source-verified |
| Out-of-range standing | clamped 0..100 | `:494-500` | source-verified |
| Blocked sale on low standing | `BUYER_SUSPENDED` at `blacklisted` band | `src/farmbench/engine/buyer-standing.ts:148-155`; `src/farmbench/tools/registry/markets.ts:1315-1322` | source-verified |
| Unknown herd | `UNKNOWN_HERD` | `src/farmbench/tools/registry/markets.ts:1355-1374` | source-verified |
| Delivery rejected | `DELIVERY_REJECTED` with reasons and welfare score | `:1649-1662`, `:1698-1711` | source-verified |
| Caller-forged grade/weight/band | ignored or rejected | `:1612-1622`; no band input | source-verified |
| Recovery | feed/weigh/certify/clear quarantine, then retry; standing recovers through welfare | `lat.md/community-welfare.md:39-47` | source-verified |

## Trace

- Public tool: `send_to_processing`.
- Handler: `send_to_processing` invoke (`src/farmbench/tools/registry/markets.ts:1310-1830`).
- Engine mutation: only after gates.
- Persisted state: herd, scheduled receivable, slot ledger.
- Observation / alert: buyer terms.
