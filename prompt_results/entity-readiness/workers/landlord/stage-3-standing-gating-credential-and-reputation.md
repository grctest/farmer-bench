# Stage 3 — Standing as the gating credential, and reputation

**Verdict: Partial (Medium LL-05).** Standing is bounded, persisted, read by the negotiation handler and priced in NAV; the public reputation writer, however, writes the abstract key while every read re-resolves it to the named lessor, so a direct write to the documented key is invisible.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_reputation` with `counterpartyId`, `get_negotiation_status` with `sessionId`; `COUNTERPARTY.landlord` seeded by `createReputationState` (`reputation.ts:517-526`). |
| Reachable | Pass | No forged standing needed; `open_negotiation` ignores caller `relationshipScore` and resolves the state-derived score (`advanced-systems.ts:461-473`). |
| Executed | Pass | `adjustReputation` clamps and stamps reason/day; writers pass resolved keys except the abstract-key split (LL-05). |
| Effective | Pass | `negotiationRelationshipFactor` `[0.5,1.5]`, `leaseRentMultiplier` `[0.95,1.05]`, renegotiation ±10%; `renewLeasesOnNoticeDay` refuses below 15. |
| Observable and recoverable | Pass | `get_reputation`; `regulatorStandingView` exists on observation path (`observe-views.ts:6055`); landlord standing visible via tool. |
| Settled and durable | Pass | `assertReputation` enforces integer 0..100 and valid reason/day (`invariants-community.ts:200-232`). |
| Repeatable and economical | Partial | Bounded and repeatable, but LL-05 allows caller-believed standing to diverge from priced standing. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `get_reputation` reports landlord standing | `community.ts:437-475` → `getCounterpartyReputation` → resolved named-lessor record | source-verified |
| Negotiation handler reads the resolved key | `advanced-systems.ts:453-463`: `resolvedReputationKey = landlordReputationKey(state, subjectId)`, then `getReputationScore` | source-verified |
| Standing bounded and persisted | `reputation.ts:76-79, 226-248, 529-535`; `invariants-community.ts:210-231` | source-verified |
| Terms change inside published band | `lease-engine.ts:694-724, 1019-1024`; `negotiation.ts:177-203` | source-verified |
| No arbitrary caller standing | `open_negotiation` echoes `relationshipScore`/`fairPriceCents`/`reserve` in `ignoredArgs` (`advanced-systems.ts:464-478`); `make_negotiation_offer` ignores caller fair price (`:548-554`) | source-verified |
| Standing reaches NAV | `scoring.ts:655-660` and `:733-754`; `scoreFarmRun` consumes `computeNav` | source-verified |
| **Abstract-key write/read split** | `adjustReputation` writes `[counterpartyId]` (`reputation.ts:240-248`) while `getCounterpartyReputation` resolves `'landlord'` (`:140-143`) | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_reputation` (`counterpartyId` aliases), `open_negotiation` (`counterpartyKind`, `profileId`, `relationshipScore` echoed), `get_nav_breakdown` for the standing bucket.
- **Registration/availability predicate:** `communityToolEntries` order 83, phase `'*'`; negotiation entries as in stage 1.
- **Handler:** `get_reputation` returns `{id, ...record, band}`; `adjustReputation` stamps `defaults`/`violations`/`lastReason` and clamps.
- **Engine mutation:** `state.reputation.counterparties[key]`.
- **Scheduler/Night caller:** `leaseRentNight` late hit (`obligations-night.ts:426-438`), `renewLeasesOnNoticeDay` standing delta (`lease-engine.ts:1637-1643`), `decideRentRenegotiationForState` (+1/-2) (`lease-engine.ts:1969-1978`).
- **Persisted state and invariants:** `assertReputation`; `assertStateInvariants` calls it (`invariants.ts:194`).
- **Observation/alert:** `get_reputation`, `publicNegotiationSessions.relationshipScore`, `get_lease_status` notice status.
- **Ledger/NAV settlement:** `landlordStandingCents = (score - 50) * 400` in holding NAV; forced basis gives standing haircut 0 by design.
- **Exact source symbols:** `getCounterpartyReputation`, `getReputationScore`, `adjustReputation`, `clampScore`, `landlordReputationKey`, `environmentalQualityBreakdown`.

## Open findings

LL-05 (Medium) — canonicalize the landlord key inside `adjustReputation`. LL-11 (Low, cross-ref) — no invariant that a lease's lessor has a seeded record.

Runtime behavior was not re-probed; all evidence is source-verified.
