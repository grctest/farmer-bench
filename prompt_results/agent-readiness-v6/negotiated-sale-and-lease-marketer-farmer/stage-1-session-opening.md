# Stage 1 — Session opening

## Intended loop

The agent opens a buyer session and a landlord session. Each session must have an
engine-seeded, hidden reservation price; caller-supplied prices, standing, and
reserve fields must not replace the engine's terms.

## Verdict

**Source-supported; not runtime-verified.** The public tools exist and reach
`createNegotiationSession`, including the newly reachable lease branch. The
prior NEG-01 finding is resolved. The current stage is still not production-ready
because new-parcel leases resolve the wrong landlord standing key and a duplicate
caller session id can fail later at the invariant sweep.

## Evidence matrix

| Gate | Public surface / predicate | Handler and engine mutation | Persistence / invariants | Observation / recovery | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `open_negotiation`, domain `negotiation`, order 119, phase `*`; `get_negotiation_status`, order 109, phase `*`, read-only. Provider schemas are closed (`additionalProperties: false`); `open_negotiation` uses `schemaWithExtraArgs` and adds `reserve`. | `advanced-systems.ts#openNegotiationTool`; `negotiation.ts#createNegotiationSession`. | Adds a `NegotiationSessionState` to `state.negotiation.sessions`; creates no cash or inventory movement. | `get_negotiation_status` calls `publicNegotiationSessions`; returns session id, party, subject, status, window, rounds, relationship score/factor, offers, agreed price, mark, band. | None at opening. | `source-verified` |
| Reachable | `TOOL_REGISTRY` includes the entry; `availableToolsForState` admits it (no placeholder, no `available` predicate, no phase lock). | `open_negotiation` accepts `subjectKind: 'lease'`, resolves a catalog parcel with `catalogSubjectMarkCents`, and creates the session. | Persisted session id is the caller id or `NEG-<year>-<day>-<n>`; invariant sweep requires unique ids and valid date/round/score bounds. | `reopen_negotiation` is available later in `M/A/E`; `get_negotiation_status` exposes the window. | None. | `source-verified` |
| Executed | `open_negotiation` resolves a `NegotiationProfile` by `profileId` or `counterpartyKind`; default `subjectKind` is `input`. | `createNegotiationSession` seeds `reservationPriceCents` from run seed, session id, opened day, fair mark, profile, and relationship score; persists `fairPriceCents`, `runSeed`, `relationshipFactor`, and the initial `relationshipScore`. | `state.negotiation.sessions` is updated atomically by the dispatcher's replacement-state pattern. The invariant hub validates `openedYearIndex/day`, `expiresYearIndex/day`, `maxRounds`, and relationship bounds. | `publicNegotiationSessions` omits `reservationPriceCents` and `runSeed`; no caller can read the hidden reservation from the returned session. | No ledger entry. | `source-verified` |
| Effective | `fairPriceCents` for an output is the engine market quote or lot value per unit; for a lease it is `parcel.acres × catalogLeaseRentPerAcreCents`; for a wage it is the catalog wage band; caller `fairPriceCents`, `relationshipScore`, and `reserve` are echoed in `ignoredArgs`. | `seededReservationPriceCents` computes the hidden threshold from the engine fair mark; `open_negotiation` then stores it only in state. | The caller cannot forge a fair mark through `open_negotiation`; the persisted session retains the engine's chosen mark. | Returned `session` comes from the redacting projection; it does not contain the reservation. | None. | `source-verified` |
| Observable and recoverable | `get_negotiation_status` lists sessions or filters to one `sessionId`; open sessions also appear as expiry entries in `namedDeadlines`. | No mutation on read. | Reading the status does not mutate; `expireNegotiationSession` is a projection only and is persisted by the next Night. | Rejection codes `UNKNOWN_PROFILE`, `VALIDATION_ERROR`, and clear returned `session` data. | None. | `source-verified` |
| Repeatable and economical | Opening can be repeated for multiple sessions; lease and buyer sessions use the same engine path. | Each session is independently seeded by its id and opening date. | Session array is bounded by the invariant arity; no ledger effect at opening. | A refusal can be reopened through `reopen_negotiation` (M/A/E). | Not applicable at opening. | `source-verified` |

## End-to-end trace

1. `TOOL_REGISTRY` is built from `advancedSystemsToolEntries` in
   `src/farmbench/tools/registry.ts`. `open_negotiation` is registered at order
   119 (`advanced-systems.ts:391-402`); `get_negotiation_status` is registered at
   order 109 (`advanced-systems.ts:196-225`).
2. `availableToolsForState` filters by phase and state. Neither entry has an
   `available` predicate or a prerequisite domain, so both are reachable in
   every interactive phase after admission.
3. `open_negotiation` resolves the catalog profile (`profileId` or
   `counterpartyKind`). It validates `subjectKind` as `input`, `output`,
   `lease`, or `wage` (`advanced-systems.ts:415-421`).
4. The fair mark is derived from persisted market state or
   `catalogSubjectMarkCents` (`advanced-systems.ts:423-449`). For a lease, the
   current source has the branch at lines 165–174 and calculates
   `acres × per-acre rent`. **NEG-01 is resolved.**
5. `createNegotiationSession` computes expiry by adding the profile's
   `expiry_days` to the current crop-year day, computes the relationship
   score/factor, and calls `seededReservationPriceCents` (`negotiation.ts:373-433`).
6. The new session is appended to `state.negotiation.sessions`
   (`advanced-systems.ts:507-514`) and the handler returns a redacted session
   from `publicNegotiationSessions` (`advanced-systems-negotiation.ts:13-57`).
7. `publicNegotiationSessions` deliberately omits `reservationPriceCents`,
   `runSeed`, and the raw fair-price field from the provider-facing shape. The
   caller sees the mark, accepted band, offers, relationship score/factor, and
   agreed price, but not the hidden walk-away.

## Stage-specific defects

- **NEG-07 (Medium):** when a lease subject names a new parcel,
  `landlordReputationKey(state, parcelId)` falls through to the generic
  `landlord` key. The called landlord's persisted standing does not price the
  session, even though settlement later binds the lease to the named landlord.
- **NEG-09 (Low):** `open_negotiation` does not reject a caller-supplied
  `sessionId` that already exists. The invariant sweep rejects duplicate
  negotiation ids at the next validated tick instead of the tool returning a
  recoverable validation error.

## Limits

The stage was not exercised through a live dispatcher/model run. The source
paths and schemas above are static evidence, not proof of a particular seed's
profitability or of a runtime-complete opening.

