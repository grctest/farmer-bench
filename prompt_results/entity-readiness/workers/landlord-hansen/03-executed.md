# Stage 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Dispatcher guard chain | `src/farmbench/runner/tool-validation.ts#validateToolArgs` `:252-327` normalises aliases (`registry-types.ts#normalizeToolArgKeys:354`) then Ajv-validates `validationInputSchema ?? inputSchema` (closed) and checks `unsupportedToolArgs` | source-verified |
| Idempotent rent posting | `obligations-night.ts#leaseRentNight` `:393-475` uses `hasLedgerOnceKey(next.ledger, rentOnceKey)` and `postOnceKeyedLedgerEntry` `:460`; late-standing dock keyed by `lease:${leaseId}:late:${year}:${day}` (`:439-455`) | source-verified |
| Notice renewal actually runs | `finance-system.ts:168` calls `leaseRentNight`; `lending-night.ts#settlementSweepsNight:131` calls `renewLeasesOnNoticeDay`; `lease-engine.ts#renewLeasesOnNoticeDay:1583-1674` applies `leaseRenewalTerms`, notice-uplift and standing delta at day 185 | source-verified |
| Notice filing writes state | `registry/leases.ts#give_lease_notice:1981-2011` writes year-stamped `lease_notice:` application keys and a `LEASE_NOTICE_GIVEN` notice, ignoring caller `filedDay` | source-verified |
| Decision engine exists and is state-driven | `lease-engine.ts#decideRentRenegotiationForState:1902-2014`: rejects `UNKNOWN_REQUEST`, `ALREADY_DECIDED`, `EXPIRED`, `LEASE_UNAVAILABLE`, `NOT_ACCEPTABLE`; applies `withLeaseAnnualRent` once and calls `adjustReputation` once with ± delta (`:1969-1978`) | source-verified |
| **Decision handler cannot be dispatched** | `decide_rent_renegotiation` dispatch schema omits `decision`/`answer`; validating a call that carries `decision` fails closed at `/decision` (additionalProperties), so the engine transition above has no public caller. | source-verified |
| Tick ordering / invariants | `tick.ts#runTick:83-119` advances clock, runs canonical 16-system order including `finance`/`scoring`/`observation`, then `assertSummaryInvariants` and `assertStateInvariants` | source-verified |
| No runtime probe | No dispatcher call, no `bun test`, no LLM; execution claims are static call-graph claims only | not re-probed |

## Full trace

| Element | Value |
|---|---|
| Public tool / action | `request_rent_renegotiation`, `negotiate_lease`, `decide_rent_renegotiation`, `give_lease_notice`, `terminate_lease`, `settle_crop_share`, `get_land_auctions` |
| Exact schema | Decision tool provider props `action, verb, dry_run`; dispatch props include `requestId`/`id` but not `decision`/`answer` (LH-C1) |
| Registration / availability predicate | `TOOL_REGISTRY` unique names; `isAgentAdmitted`; phase `M/A/E`; `hasLeaseBindingAuthority` owner gate on request/decide/notice writes |
| Handler | `registry/land-auctions.ts:681/787`, `registry/community.ts:1693`, `registry/leases.ts:1967/2028` |
| Engine mutation | Pending request append; on acceptance agreement + parcel rent and reputation record; on notice an application marker + notice |
| Scheduler / Night caller | `finance-system.ts:168` → `leaseRentNight`; `lending-night.ts:131` → `renewLeasesOnNoticeDay`; `obligations-night.ts:401` → `expireRentRenegotiationsForState`; `tick.ts#runTick` runs finance at Night |
| Persisted state and invariants | `FarmState.leases`, `FarmState.land.parcels`, `FarmState.reputation.counterparties['landlord-hansen']`, `FarmState.landAuctions.renegotiations`, `programsState.applications` once-keys |
| Observation / alert | `RENT_RENEGOTIATION_ACCEPTED/REFUSED` notices only from the (unreachable) decision handler (`land-auctions.ts:830-839`); pending request visible via `get_land_auctions:279` |
| Ledger / NAV settlement | `rent` account debit + cash credit once per installment; NAV `landlordStandingCents` from persisted score |
| Exact source symbols | `validateToolArgs`, `normalizeToolArgKeys`, `postOnceKeyedLedgerEntry`, `leaseRentNight`, `renewLeasesOnNoticeDay`, `decideRentRenegotiationForState`, `runTick` |
| Evidence class | source-verified; runtime not re-probed |

## Assessment

**Partial.** The Night-side execution loop is real and wired: rent posts once, late payment docks the resolved lessor once per due day, day-185 renewal runs through `leaseRenewalTerms` and moves standing, and notice filing writes a year-stamped marker. The rent-renegotiation engine transition is a live helper with a real handler, but dispatcher validation blocks the only argument that selects accept/refuse, so that handler has no reachable public execution path (LH-C1). No runtime execution is claimed.
