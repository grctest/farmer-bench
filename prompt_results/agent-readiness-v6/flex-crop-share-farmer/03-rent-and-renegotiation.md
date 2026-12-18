# Stage 3 — Rent and renegotiation

**Stage verdict: Not functional for the renegotiation loop; partially functional
for fixed rent.** Day-1/day-215 rent is real, idempotent and shortfall-aware, but
`payableLeaseInstallmentCents` posts only on the exact installment day, so a
lease created after day 215 never pays that year's rent while status and NAV
hide the omission (FCS-H1). Rent renegotiation cannot be completed through the
public tool surface: `decide_rent_renegotiation` is exported with only
`action`/`verb`/`dry_run` and its validation schema rejects `decision`/`answer`
(FCS-C1); even when repaired, it has no per-lease/per-year accept guard
(FCS-M2). No seed was probed.

## Public surface and exact schema

| Tool / action | Registry entry | Phase / domain | Exported schema (introspected current) | Evidence class |
|---|---|---|---|---|
| `request_rent_renegotiation` | `landAuctionsToolEntries` order 108 | `M/A/E` / `leases` | generated, 405 props incl. `lease_id`, `proposedRentCents`, `proposedRentCentsPerAcre`, `requestedAnnualRentCents`, `requestedAnnualRentCentsPerAcre` | source-verified (+ `docs/reference/tools/leases-9.json` committed-artifact) |
| `negotiate_lease` | `communityToolEntries` order 89 | `M/A/E` / `community` | second request path; same request-seam effect | source-verified (historical sibling audit lead) |
| `decide_rent_renegotiation` | `landAuctionsToolEntries` order 108.5 | `M/A/E` / `leases` | generated, 3 props: `action`, `verb`, `dry_run` — **no `requestId`, no `decision`** | source-verified (+ `docs/reference/tools/leases-10.json` committed-artifact) |
| `leaseRentNight` | Night system, not a tool | `night` | called from `finance-system.ts#createFinanceSystem:168` | source-verified |

## Complete trace

- **Registration / availability:** both tools are M/A/E with no prerequisite
  (`registry.ts#availableToolsForState` 1054–1088); owner authority via
  `hasLeaseBindingAuthority` (omitted `managerId` = owner).
- **Handler (`request_rent_renegotiation`):** `land-auctions.ts:681–775`
  resolves the lease, computes a caller proposal (per-acre wins over total),
  calls `renegotiateLeaseRent` (727) for a quote only, derives a 14-day decision
  deadline via `rentRenegotiationDeadline` (739–742), and appends a `pending`
  `RentRenegotiationState` with id `RENEG-<year>-<day>-<length+1>` (743–753).
  **No rent or standing moves yet.** `negotiate_lease`
  (`community.ts:1723–1763`) is a second creator with prefix
  `RENEG-COMMUNITY-…`.
- **Handler (`decide_rent_renegotiation`):** `land-auctions.ts:787–858` reads
  `requestId`/`id` and `decision`/`answer` (803–810) — keys that neither the
  provider schema nor the validation schema admits — then calls
  `lease-engine.ts#decideRentRenegotiationForState` (818–822). A successful
  decision appends a notice (823–842).
- **Engine (`renegotiateLeaseRent`):** `lease-engine.ts:999–1072` clamps the
  commodity cycle to 0.6–1.4 and score to 0–100, derives fair rent
  `current × cycle × (1+(50-score)/1000)`, accepts `[0.9×fair, 1.1×fair]`,
  returns `ACCEPTED`/`UNCHANGED`/`ABOVE_FAIR`/`BELOW_FLOOR`.
- **Engine (`decideRentRenegotiationForState`):** `lease-engine.ts:1902–2017`
  checks unknown/decided/expired/lease-available, re-prices from *current*
  agreement rent and landlord score, applies `standingDelta = +1` on accept /
  `-2` on refuse, and on accept calls `withLeaseAnnualRent` (1991–1996) which
  rewrites both installments and the parcel rent (2000–2005). It never reads
  `lastRenegotiatedYearIndex` (FCS-M2).
- **Night rent:** `obligations-night.ts#leaseRentNight` (393–501) first calls
  `expireRentRenegotiationsForState` (401), then on days 1/215 computes
  `payableLeaseInstallmentCents`, checks once keys (415–425), computes a
  shortfall against cash plus available credit (318–327, 426), docks landlord
  standing −4 once per late installment (439–456), posts the covered part as
  `rent` debit / `cash` credit (460–486), and books the uncovered part once via
  `postUncoveredObligation` (487–497).
- **Scheduler / Night caller:** `finance-system.ts#createFinanceSystem:168`
  runs `leaseRentNight` each night phase; `lending-night.ts#settlementSweepsNight`
  (106–146) runs `expireRentRenegotiationsForState` indirectly via rent night and
  also `settleDueCropShare`/`renewLeasesOnNoticeDay` (130–131).
- **Persisted state / invariants:** `state.landAuctions.renegotiations`,
  `state.leases.agreements[].lastRenegotiatedYearIndex/Day`, ledger once keys,
  `programsState.applications` late markers; `assertStateInvariants` requires
  positive fixed/grazing installments summing to annual rent (1453–1477).
- **Observation / alert:** `get_land_auctions` returns renegotiations (279);
  `get_lease_status` shows installments and `noticeMissed`; the renewal notice
  names `request_rent_renegotiation` as the recovery path
  (`lease-engine.ts:1697`). But the enabling tool it names cannot be completed
  (FCS-C1).
- **Ledger / NAV:** rent posting is balanced and once-keyed; NAV's
  `contractedLeaseRentCents` (`scoring.ts:1523`) infers paid status from
  `day < clock.day` (see FCS-H1). `lenderStandingTermFactor`
  (`credit.ts:902–905`) and `REPUTATION_TRUSTED_MIN_SCORE`
  (`reputation.ts:90`) were re-checked: they key on the *lender* counterparty,
  not the landlord, so renegotiation standing gains do not flow to loan terms.
- **Exact source symbols:** `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation`,
  `#decide_rent_renegotiation`; `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`,
  `#rentRenegotiationDeadline`, `#decideRentRenegotiationForState`,
  `#expireRentRenegotiationsForState`, `#payableLeaseInstallmentCents`;
  `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`,
  `#postUncoveredObligation`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | Request tool has a huge but usable schema; decision tool has no `requestId`/`decision` | **Fail (FCS-C1)** |
| Reachable | Both M/A/E; owner authority default; pending requests visible via `get_land_auctions` | Pass for request; **Fail for decision** |
| Executed | Request appends pending state; decision helper has no live tool invocation; Night rent runs | **Fail (FCS-C1)**; rent Pass |
| Effective | Rent installments post once and dock standing on shortfall; flex/crop-share excluded | Pass (FCS-H1 for late creation) |
| Observable / recoverable | Expiry notices, late markers, deadline hints; `request_rent_renegotiation` recovery hint names a dead tool | Partial (FCS-C1) |
| Settled / durable | Balanced postings, once keys, uncovered liability once/year, renegotiation metadata persisted | Pass (FCS-M2 latent) |
| Repeatable / economical | Stacked accepts can compound rent and standing if the decision tool is repaired | **Fail (FCS-M2)** technically; economics not verifiable |

## Persona-specific notes

- Flex and crop-share leases post **no** ordinary installment
  (`payableLeaseInstallmentCents:447–448`); their rent must come from a
  scheduled `crop_share_settlement` item (stage 5), floored at the agreed annual
  rent for flex (`settleDueCropShare:1242–1245`).
- A caller-supplied `proposedRentCents` is only a quote input; the decision
  re-prices from engine fair rent, so caller economics cannot mint value — the
  exploit is *stacking*, not direct price forgery (FCS-M2).
- No runtime decision path was probed: all statements about `decide_rent_renegotiation`
  are schema/validation derived, not dispatcher-observed.
