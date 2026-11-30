# Stage 2 — Discovery and interaction

## Claim under audit

Can the agent discover `landlord-hansen` and initiate the documented lease interaction via a public tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts:1468` (`renegotiate_lease`) | source-verified | resolves `landlordReputationKey(state, leaseId)` |
| `tools/registry/land-auctions.ts:630` | source-verified | resolves named key |
| `tools/registry/advanced-systems.ts:383-388` (`open_negotiation`) | source-verified | uses generic key (LH-01) |
| `get_lease`/status tools | source-verified | disclose lease + landlordId |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Reachable | `renegotiate_lease` | named lease id standing key | standing/rent update | n/a | reputation + lease | terms | NAV priced | `community.ts:1468` | source-verified |
| Gap | `open_negotiation` | generic landlord key | score from wrong key | n/a | — | `relationshipScore` generic | wrong terms | `advanced-systems.ts:383-388` | source-verified (gap) |

## Verdict

**Mostly functional.** Lease interaction is live with the named key; negotiation opening uses the generic key (**LH-01**). Runtime not re-probed.

## Regression scenarios

Positive: after named standing rises, `renegotiate_lease` prices from it. Negative: `open_negotiation` must report the named key's score after LH-01.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LH-01`. No runtime provider or full suite was run.
