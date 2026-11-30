# Stage 4 — Spatial and setback interaction

## Claim under audit

Does `landlordReputationKey` resolve a lease to `landlord-hansen` (not only the generic `landlord` key), and does the interaction use neighbour geometry where required?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#landlordReputationKey` | source-verified | resolves lease → named key across callers |
| `negotiation.ts#counterpartyKind` | source-verified | classifies named lessor as `landlord` |
| `community.ts#neighbourIsDriftExposed:550-568` | source-verified | sensitive/water/town unconditional before distance (NB-02) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | lease standing key | lease id | named key write | n/a | reputation | band | NAV priced | `community.ts:1468`, `scoring.ts:426` | source-verified |
| Gap | negotiation key | generic key | wrong score | n/a | — | — | — | `advanced-systems.ts:386-388` | source-verified (gap) |
| Gap | drift/setback | no per-kind distance gate | advisory only | n/a | — | — | — | `community.ts:554-562` | source-verified (gap) |

## Verdict

**Partially functional.** Lease-key resolution is correct; negotiation key (**LH-01**) and drift gating (**NB-02**) remain. Runtime not re-probed.

## Regression scenarios

Positive: a lease resolves to the named key in status. Negative: an exposed sensitive neighbour beyond the published buffer must not be hard-gated after NB-02.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LH-01`. No runtime provider or full suite was run.
