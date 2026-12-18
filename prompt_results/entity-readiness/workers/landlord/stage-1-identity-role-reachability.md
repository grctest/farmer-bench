# Stage 1 — Identity, role and reachability

**Verdict: Pass with Low caveat (LL-11, LL-12).** The abstract `COUNTERPARTY.landlord` key, the named lessor `landlord-hansen`, the classification and the negotiation/rent tools are all live and provider-reachable; no caller must forge a counterparty id to reach the standard landlord path.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | One registry entry per tool; `get_reputation` (`community.ts:423`), `get_negotiation_status`/`open_negotiation`/`make_negotiation_offer`/`withdraw_negotiation`/`settle_negotiated_sale` (`advanced-systems.ts#advancedSystemsToolEntries:3077`), lease tools (`leases.ts:376`), `TOOL_BY_NAME` uniqueness assertion (`registry.ts:908-914`). No placeholder/shadow registration; `negotiationToolEntries` (`:3104`) is a named filter, not a second registration. |
| Reachable | Pass | `availableToolsForState` (`registry.ts:1054-1088`) applies no domain prerequisite or hidden state to `negotiation`/`leases`/`community`; opening state already has one active lease with `landlordId:'landlord-hansen'` (`scenario.ts:573`). |
| Executed | Pass | `invokeTool` → handler → engine helpers listed in the trace below; no caller-forged id needed for the default path. |
| Effective | Pass | `counterpartyKind` returns `'landlord'` for both ids (`negotiation.ts:52-57`); standing key resolved to the named lessor for negotiation and NAV. |
| Observable and recoverable | Pass | `get_reputation` with `counterpartyId:'landlord'` returns the resolved named-lessor record (`reputation.ts:140-147`, `community.ts:466-475`). |
| Settled and durable | Pass | Reputation record persisted in `state.reputation.counterparties`, bounded 0..100 (`invariants-community.ts:200-232`). |
| Repeatable and economical | Pass with caveat | Identity is stable across ticks; caveats are LL-11 (no seeded-record invariant) and LL-12 (unvalidated caller id on `open_negotiation`). |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `COUNTERPARTY.landlord` exists and is exposed | `reputation.ts:27`; `createReputationState` seeds all `Object.values(COUNTERPARTY)` (`reputation.ts:517-526`); `get_reputation` tool (`community.ts:423-485`) | source-verified |
| Named lessor loaded by `loadCommunityCatalog` | `catalog/community.ts:10-24` reads `data/community/landlords.json`; row `landlord-hansen` / Hansen Family Farm Lessor / 40 acres | source-verified |
| Default lessor in `create_lease` | `leases.ts:431-440` uses `namedLandlords[0]?.id ?? NAMED_LANDLORD_ID` and rejects unknown ids with `UNKNOWN_LANDLORD` | source-verified |
| `landlordReputationKey` resolution | `reputation.ts:161-177` resolves the first active lease's `landlordId`, or `COUNTERPARTY.landlord` when no lease | source-verified |
| `counterpartyKind` classification | `negotiation.ts:32-67` returns `'landlord'` for `COUNTERPARTY.landlord` and `NAMED_LANDLORD_ID` | source-verified |
| Negotiation tools provider-visible | `providerVisibleTools` (`registry.ts:968`), `exportToolSchemas` (`:1157`), no `available`/`prerequisite` on negotiation entries | source-verified |
| Seeded named-lessor score | `scenario.ts:811-815` passes `NAMED_LANDLORD_ID` to `createReputationState` | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_reputation` keys `counterpartyId`/`counterparty_id`/`id` (`input-schema-fallbacks.ts:74, 190`); `get_negotiation_status` accepts `sessionId`; `create_lease` accepts `parcelId`/`landlordId`/`leaseId`/`acres` in its generated schema; `open_negotiation` accepts `profileId`, `counterpartyKind`, `subjectKind`, `subjectId`, `sessionId`.
- **Registration/availability predicate:** see gate table; all phase `'*'` or `M/A/E`, no `placeholder: true`.
- **Handler:** `get_reputation` → `getCounterpartyReputation`; `open_negotiation` → `createNegotiationSession`; `create_lease` → `createLeaseAgreement` +
  land/field materialization.
- **Engine mutation:** `state.reputation.counterparties`, `state.negotiation.sessions`, `state.leases.agreements`, `state.land.parcels`, `state.fields`.
- **Scheduler/Night caller:** none required for identity; NAV read at any tick.
- **Persisted state and invariants:** `assertReputation` bounds scores; `assertLeaseRentObligations` validates non-empty `landlordId` (`invariants.ts:1453-1461`).
- **Observation/alert:** `get_reputation`, `get_negotiation_status`, `get_lease_status`.
- **Ledger/NAV settlement:** `environmentalQualityBreakdown.landlordStandingCents` (`scoring.ts:655-660`).
- **Exact source symbols:** `COUNTERPARTY`, `landlordReputationKey`, `NAMED_LANDLORD_ID`, `loadCommunityCatalog`, `counterpartyKind`, `get_reputation`, `negotiationToolEntries`, `providerVisibleTools`.

## Open findings

LL-11 (Low) — invariant does not require the lessor's reputation record to exist. LL-12 (Low) — `open_negotiation` accepts an unvalidated landlord `counterpartyId`. Both are cosmetic/durable-identity hardening, not core-loop blockers.

Runtime behavior was not re-probed; all evidence is source-verified.
