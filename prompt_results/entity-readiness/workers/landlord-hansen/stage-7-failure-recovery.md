# Stage 7: Failure modes and recovery

**Verdict: PASS.** Rejections are specific and non-destructive, and expired or missed items have a published recovery path.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Failure mode | Observed behaviour | Evidence | Class |
|---|---|---|---|
| Missing counterparty key | neutral default record, not an error | `src/farmbench/engine/reputation.ts:143-155` | source-verified |
| Out-of-range standing | clamped 0..100 | `:494-500` | source-verified |
| Unknown lease | `UNKNOWN_LEASE` | `src/farmbench/tools/registry/community.ts:1652-1654` | source-verified |
| Terminated lease | `LEASE_TERMINATED` | `:1655-1661` | source-verified |
| No authority | `UNAUTHORIZED_BINDING` with `enablingTool` | `:1634-1647` | source-verified |
| Expired request | `EXPIRED` via sweep and decision path | `src/farmbench/engine/lease-engine.ts:1710-1721` | source-verified |
| Unacceptable offer | `NOT_ACCEPTABLE` with offer | `:1738-1740` | source-verified |
| Missed notice | auto-renew rolls the term forward | `src/farmbench/engine/lease-shared.ts:24-30`; `src/farmbench/engine/lease-engine.ts:1391-1444` | source-verified |
| Caller-forged band/score | no score/band input; state read only | `src/farmbench/tools/registry/community.ts:1663-1664` | source-verified |
| Recovery | `decide_rent_renegotiation` or the Night expiry sweep | `src/farmbench/engine/lease-engine.ts:1710-1770` | source-verified |

## Trace

- Public tools: `negotiate_lease`, `decide_rent_renegotiation`, `give_lease_notice`.
- Handler: as matrix.
- Engine mutation: only on success.
- Persisted state: pending requests carry a decision deadline.
- Observation / alert: lease alerts.
