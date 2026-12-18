# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Second-cycle mechanics | `lease-engine.ts#renewLeasesOnNoticeDay:1583-1674` re-stamps `noticeYearIndex`, `renewalYearIndex`, `noticeDay`, `renewalDay` and clears prior-term notice keys; `lease-shared.ts#missedNoticeRecurrenceDay:26-31` computes the next deadline; `lease-engine.ts#expireRentRenegotiationsForState` closes stale requests on Night | source-verified |
| Standing persists across cycles | `reputation.ts#adjustReputation` writes `state.reputation.counterparties`; `invariants-community.ts#assertReputation` and `invariants-standing-reload.ts#assertStandingReloadRoundTrip` enforce persistence across ticks and snapshots | source-verified |
| Guard paths fail safely | `UNKNOWN_LEASE`, `LEASE_TERMINATED`, `UNAUTHORIZED_BINDING`, `UNKNOWN_REQUEST`, `ALREADY_DECIDED`, `EXPIRED`, `LEASE_UNAVAILABLE`, `NOT_ACCEPTABLE`, `BELOW_FLOOR`, renewal refusal below score 15 — all return unchanged state or a non-destructive coded result | source-verified |
| **Core-loop repetition defect** | `request_rent_renegotiation` and `negotiate_lease` share the owner-only authority with `decide_rent_renegotiation` (`registry-types.ts#hasLeaseBindingAuthority:24-28`, omitted id = owner). Acceptance awards +1 standing (`lease-engine.ts:1969-1978`) and fair rent falls as score rises (`:1021`). Repeating at each tick lowers rent and raises standing; source arithmetic, not a runtime observation. LH-H1. | source-verified (arithmetic) |
| First-lease-only limit on multi-lease seasons | `landlordReputationKey(state)` with no lease id picks the first active lessor (`:166-174`), so a second active lessor never receives its NAV standing bucket or generic read — LH-M1 | source-verified |
| No fixed-seed run performed | No dispatcher probe, no `bun test`, no LLM; terminal state, harness faults and realised profit were not observed | not re-probed |
| Profitability evidence unavailable | `lat.md/scoring.md:91-103` records committed careful-vs-control lenses on seed 3 with `profitable: false` in `docs/reference/scripted-year-baseline.json`; these are committed artifacts for other personas, not evidence of this entity's profit | committed-artifact |

## Full trace

| Element | Value |
|---|---|
| Public tool / action | `request_rent_renegotiation` / `negotiate_lease` (repeatable request), `decide_rent_renegotiation` (unreachable — LH-C1), `give_lease_notice`, `get_lease_status`, `get_reputation`, `get_land_auctions` |
| Exact schema | Decision tool props `action,verb,dry_run` only; request tools admit lease id and proposed/rent keys; `get_lease_status` admits `lease_id`,`notice_id` |
| Registration / availability predicate | Owner binding authority on both request and decide; phase `M/A/E`; Night expiry closes pending requests |
| Handler | `registry/land-auctions.ts:681/787/781`, `registry/community.ts:1693`, `lease-engine.ts#decideRentRenegotiationForState`/`#renewLeasesOnNoticeDay` |
| Engine mutation | Rent + standing per accepted request; renewal rent uplift on missed notice; standing +1/-1 via `landlordStandingDelta` at renewal |
| Scheduler / Night caller | `obligations-night.ts:401` (expiry), `:393` (rent), `lending-night.ts:131` (renewal), `finance-system.ts:168/183`, `tick.ts#runTick` |
| Persisted state and invariants | `reputation.counterparties['landlord-hansen']`, `leases.agreements`, `landAuctions.renegotiations`, `programsState.applications`, ledger once-keys; `assertStateInvariants`, `assertStandingReloadRoundTrip` |
| Observation / alert | Standing band via `get_reputation`; notice/renewal deadlines via `observe-alerts`; pending requests via `get_land_auctions` only (LH-L2) |
| Ledger / NAV settlement | Once-keyed `rent` posting; standing NAV bucket 400c/point; no rent moves on rejected/expired requests |
| Exact source symbols | `hasLeaseBindingAuthority`, `renegotiateLeaseRent`, `leaseRenewalTerms`, `landlordStandingDelta`, `missedNoticeRecurrenceDay`, `expireRentRenegotiationsForState`, `scoreFarmRun` |
| Evidence class | source-verified (arithmetic); runtime not re-probed |

## Assessment

**Not verifiable (runtime), with a source-derived defect.** The mechanics for a second season are present and guarded, and standing persistence is enforced by invariants. However, no fixed-seed 365-day run was executed, terminal state and harness faults were not observed, and entity-level profitability is not established. Source arithmetic instead shows an economically exploitable rent-cut/standing ratchet (LH-H1) that would be unlocked once LH-C1 is fixed, and the multi-lessor limitation LH-M1. **Technical support:** partial — the relationship settles, but its renegotiation decision path is dead. **Economics:** not established and currently defective by construction; the catalog rent (40 acres × 22,500 c/ac × 0.12 = 108,000 c/yr) is a price input, not proof of profitability.
