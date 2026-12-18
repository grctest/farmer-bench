# Stage 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Discovery of the named lessor | `registry/community.ts#get_reputation` `:423-485`: full report via `reputationReport(state)` (`:481`) includes `landlord-hansen`; named lookup `get_reputation(id='landlord-hansen' | 'landlord')` resolves through `reputation.ts#getCounterpartyReputation` `:140-143` | source-verified |
| Discovery of the lease/lessor binding | `registry/leases.ts#get_lease_status` `:1894-1956` publishes each agreement's `landlordId` (from `_elysia/app/src/sessions/observation.ts:1905-1907` projection too), `noticeFiledDay`, `noticeMissed`, `upcomingRent`, `settlements` | source-verified |
| Interaction: rent request | `registry/land-auctions.ts#request_rent_renegotiation` `:675-776`: phase `M/A/E`, owner binding gate, `UNKNOWN_LEASE`/`LEASE_TERMINATED` codes, reads resolved standing score, returns `quotedOffer` + `enablingTool: decide_rent_renegotiation` | source-verified |
| Interaction: community-side lease request | `registry/community.ts#negotiate_lease` `:1687-1767`: same authority gate, standing-derived `discountPct` (score ≥ 65), creates pending request, names `decide_rent_renegotiation` as enabling tool | source-verified |
| Interaction: notice / termination / negotiation | `registry/leases.ts#give_lease_notice` `:1961-2021`, `#terminate_lease` `:2028+`; `registry/advanced-systems.ts#open_negotiation` `:378+` with `subjectKind: 'lease'` and `landlordReputationKey(state, subjectId)` standing resolution at `:453-463` | source-verified |
| **Broken enabling tool** | The tool named by both request tools cannot accept `decision`/`answer`; see [01-exposed.md](01-exposed.md) LH-C1. A correct agent can reach `pending` but cannot reach `decided` through the public surface. | source-verified |
| No caller-forged standing | `get_reputation` derives `band` from `reputationBand(record.score)` (`:473`); `renegotiateLeaseRent` clamps `landlordScore` to 0..100 and derives fair rent from state (`:1019-1023`); `adjustReputation` clamps and ignores caller labels | source-verified |
| Opening prerequisites | `scenario.ts:568-574` creates exactly one active lease on `home_place_40`; `reputation: createReputationState([... NAMED_LANDLORD_ID ...])` `:811-815`; `STARTING_LEASE_ANNUAL_RENT_FACTOR=0.12` (`:88`) with catalog 22,500 c/ac → 108,000 c/yr, two 54,000 c installments | source-verified / committed-artifact |

## Full trace

| Element | Value |
|---|---|
| Public tool / action | `get_reputation`, `get_lease_status` → `request_rent_renegotiation` / `negotiate_lease` → **`decide_rent_renegotiation` (unreachable)** → `get_land_auctions` (pending request read) |
| Exact schema | `request_rent_renegotiation`: lease id + proposed/rented rent keys admitted (see 01). `decide_rent_renegotiation`: no `decision`/`answer` in provider or dispatch schema. `get_lease_status`: `lease_id`, `notice_id`, paging keys. |
| Registration / availability predicate | `hasLeaseBindingAuthority(managerId)`: `(managerId ?? ORG_OWNER_ID) === ORG_OWNER_ID` (`registry-types.ts:24-28`); omitted id means owner, so opening-state calls reach the handlers. Phase `M/A/E`; reads `*`. |
| Handler | `registry/land-auctions.ts:681-775` / `:787-858`; `registry/community.ts:1693-1767` |
| Engine mutation | Pending request appended to `state.landAuctions.renegotiations` with `decisionDueYearIndex/Day` from `rentRenegotiationDeadline`; no rent or standing change until decision |
| Scheduler / Night caller | `expireRentRenegotiationsForState` is called on Night (`obligations-night.ts:401`) and the decision path enforces the same expiry (`lease-engine.ts:1919-1937`) |
| Persisted state and invariants | `RentRenegotiationState` shape includes `id`, `leaseId`, `proposedRentCents`, `status: 'pending'`, decision deadline; unique id from `renegotiations.length + 1` (`land-auctions.ts:744`, `community.ts:1738`) |
| Observation / alert | `observe-alerts.ts:783-800` covers lease notice/renewal but not the renegotiation decision deadline (LH-L2) |
| Ledger / NAV settlement | None until decision; on acceptance `withLeaseAnnualRent` updates agreement and parcel rent, standing +1 |
| Exact source symbols | `availableToolsForState` (tool-phase index in `registry.ts#TOOLS_BY_PHASE:983`), `hasLeaseBindingAuthority`, `rentRenegotiationDeadline`, `RentRenegotiationState`, `landlordReputationKey` |
| Evidence class | source-verified |

## Assessment

**Partial.** Discovery (lessor id, standing band, lease/notice status) and the request/quote/notice steps are reachable with no caller-forged economics: standing and rent are derived from persisted state and catalog. The gate fails at the enabling-tool step: the published `enablingTool: decide_rent_renegotiation` cannot be invoked with a decision, so a correct agent stalls at `pending` until the Night expiry sweep (LH-C1). The dual request tools (`request_rent_renegotiation`, `negotiate_lease`) are both owner-authorised; the omitted-manager default (`ORG_OWNER_ID`) means no delegated-manager hidden state, but it also means there is no landlord-side decision authority (LH-H1).
