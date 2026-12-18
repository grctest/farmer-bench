# Stage 1 — Session opening

**Stage verdict: Partially functional.** A buyer session and a landlord/lease session can be opened
through one registered tool, the reservation and run seed are hidden from every agent-facing shape,
and the fair-price base and relationship score are derived from engine state and the catalog rather
than caller input. The remaining defect is error specificity: a duplicate `sessionId` or an unknown
subject is only caught by the state-invariant hub and surfaces as an opaque `INVARIANT_VIOLATION`.

## Evidence basis

| Field | Value |
| --- | --- |
| seed | none executed (source-only); nominal framing seed `3` |
| rulesetId | `realism_v1` |
| opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| horizon | 365 days / 1,460 ticks |
| probe | none — runtime behavior not re-probed |

## Evidence matrix — `open_negotiation`, `get_negotiation_status`

| Trace element | Current reality | Evidence class |
| --- | --- | --- |
| Public tool / action | `open_negotiation`, `action: 'open'`; `get_negotiation_status`, `action: 'get_status'` (read-only). | source-verified |
| Exact schema | `open_negotiation` uses `schemaWithExtraArgs('open_negotiation','negotiation',{reserve:{type:'number'}})`; provider keys include `sessionId`, `subjectKind`, `subjectId`, `counterpartyKind`, `counterpartyId`, `profileId`, `fairPriceCents`, `relationshipScore`, `bidSpreadFraction`, `reserve` (`docs/reference/tools/negotiation-2.json`). `get_negotiation_status` provider keys: `sessionId`, `cursor`, `from_day`, `to_day`, `limit`, `year_index`, `zone_id`, `offerId` (`docs/reference/tools/negotiation.json`). | source-verified + committed-artifact |
| Registration | Exactly once: `advancedSystemsToolEntries` at orders 109 (`get_negotiation_status`) and 119 (`open_negotiation`), spread once into `TOOL_REGISTRY` (`registry.ts:177-213`); `negotiationToolEntries` is a filter view, not a second registration. No placeholder/shadow. | source-verified |
| Availability predicate | Both `phase: '*'`; `open_negotiation` has no `available`/`prerequisite`; `availableToolsForState` admits any `agentSafe` non-placeholder tool in phase — no hidden opening state. `providerVisibleTools()` includes both. | source-verified |
| Handler | `advanced-systems.ts#openNegotiationTool` (`:378-518`); `get_negotiation_status` (`:189-214`) delegates to `publicNegotiationSessions`. | source-verified |
| Engine mutation | `createNegotiationSession` (`negotiation.ts:372-432`) seeds `reservationPriceCents`, `relationshipScore`, `relationshipFactor`, `maxRounds`, `expiresYearIndex/Day`; handler appends to `state.negotiation.sessions` and stamps `lastNegotiationYearIndex/Day`. | source-verified |
| Scheduler / Night caller | None required to open; the session window is consumed by the Night sweep (`financial-lifecycle.ts:215`) — see stage 5. | source-verified |
| Persisted state & invariants | `NegotiationState.sessions` (`engine/state/advanced-systems-state.ts`); hub `assertNegotiations`/`assertNegotiationSession` at `invariants-advanced-systems.ts:534-590` requires unique id, valid `counterpartyKind`/`subjectKind`/date/`maxRounds`, bounded offers. Dispatcher applies it at `dispatcher.ts:1618-1640`. | source-verified |
| Observation / alert | `get_negotiation_status` data: redacted sessions, `contractFeeBands`, last-negotiation date; `namedDeadlines` emits `negotiation_expiry` for `status === 'open'` sessions (`observe-alerts.ts:802-818`). | source-verified |
| Ledger / NAV | Opening posts no cash or ledger entry; no NAV effect until settlement. | source-verified |
| Evidence class | All rows source-verified unless marked committed-artifact. | source-verified |

## Gate assessment

- **Exposed — pass.** One registry entry each, correct domain and phase, provider-visible, schema
  admits every handler argument and the `reserve` echo alias. No placeholder.
- **Reachable — pass (with caveat).** No enabling state, cash, inventory or certification is needed
  to open; the landlord profile (`neg-landlord-standard`, 14-day window) and a catalog parcel exist.
  Caveat: choosing the already-held `home_place_40` as a lease subject opens fine but cannot bind
  later (`ALREADY_HELD`) — an agent-facing discovery gap, not a hidden-state fault. See NSL-08.
- **Executed — pass.** Dispatcher normalizes arguments, validates against the broad domain schema,
  invokes the handler and commits the returned state after the invariant check.
- **Effective — pass.** The session is persisted with a seeded hidden reservation and a
  state-derived fair price; `publicNegotiationSessions` redacts `reservationPriceCents` and
  `runSeed`. Caller fair price, standing and reserve are echoed in `ignoredArgs` and never used.
- **Observable and recoverable — partial.** Status read discloses sessions and the band; the
  duplicate/unknown-subject path returns an opaque invariant rejection rather than a named code
  (NSL-08).
- **Settled and durable — pass (opening scope).** No money moves; the session survives subsequent
  ticks and is invariant-valid.
- **Repeatable and economical — partial.** Repeated opens work; technical support is present.
  Economic viability is not verifiable without a fixed-seed run (none authorized).

## Findings in this stage

- **NSL-08 [Low]** — duplicate `sessionId` / unknown subject rejected only by the invariant hub.

## Verified working (source-verified)

- `catalogSubjectMarkCents` now has a `lease` branch (`advanced-systems.ts:154-164`), so a landlord
  session can resolve a fair price from a catalog parcel — the originally reported NEG-01
  missing-branch form is resolved.
- `openNegotiationTool:461-463` derives relationship from `getReputationScore` (landlord) or
  `getBuyerStanding` (buyer), both persisted; caller `relationshipScore` is in `ignoredArgs`.
- `publicNegotiationSessions` (`advanced-systems-negotiation.ts:13-55`) maps a closed public shape;
  no branch writes back to `state.negotiation`.
