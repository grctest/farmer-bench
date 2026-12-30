# 03 — Rent and renegotiation

**Question:** do day-1/day-215 installments, flex/crop-share exclusion, accepted/refused renegotiations, parcel-rent sync, improvement compensation and shortfall handling work?

**Evidence class:** source-verified only. Runtime not probed.

## Tools traced

| Tool | Domain / action | Phase | Required | Status | Evidence |
|---|---|---|---|---|---|
| `request_rent_renegotiation` | leases / request_rent_renegotiation | `M/A/E` | `leaseId`\|`lease_id` | registered, callable | source-verified |
| `decide_rent_renegotiation` | leases / decide_rent_renegotiation | `M/A/E` | — | **uncallable (FC-1)** | source-verified via `validateToolArgs` |
| `negotiate_lease` (alias path) | community / negotiate_lease | `M/A/E` | `leaseId`\|`lease_id` | callable | source-verified |

## Night and engine trace

### Installments — `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`

- Called from `src/farmbench/engine/finance-system.ts#createFinanceSystem` (after `taxAuditNight`, before `patronageNight`).
- For each non-terminated agreement, only when `clock.day === 1 || clock.day === 215`:
  - `amount = payableLeaseInstallmentCents(agreement, clock.day)`.
  - **Structure exclusion:** `payableLeaseInstallmentCents` returns 0 for `flex` and `crop_share`; fixed and `grazing` pay the two installments.
  - **Once-only:** `settlement:lease-rent:<id>:<year>:<day>` (ledger once key) and `uncovered_obligation:lease_rent:<id>:<day>:<year>`; both checked before posting.
  - **Shortfall:** `paymentShortfallCents = max(0, amount − cash − (line − debt))`; if >0 it seeds `ctx.paymentFailureCandidate`, applies −4 landlord standing once per lease/day (`lease:<id>:late:<year>:<day>`), posts the covered portion, and books the remainder through `postUncoveredObligation(..., 'rent')`.
- **Known defects:** FL-1 (no backfill for leases created after a due day); FC-3 (day-185 `terminated` skips day 215).

### Renegotiation pricing — `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`

- `fair = round(currentRent × clamp(cycle,0.6,1.4) × (1 + (50 − landlordScore)/1000))`; `min = 0.9×fair`, `max = 1.1×fair`.
- `requested < min` → `accepted:false, BELOW_FLOOR`; `requested > max` → `accepted:true, ABOVE_FAIR, new = max`; else `accepted:true` with `new = requested`.
- `request_rent_renegotiation` (order 108): owner-only (`UNAUTHORIZED_BINDING`); `UNKNOWN_LEASE`/`LEASE_TERMINATED`; computes `proposedRentCents` from `proposedRentCents`/`proposedRentCentsPerAcre`/`requestedAnnualRentCents*`; writes a `RentRenegotiationState` (`status:'pending'`, `decisionDueYearIndex`/`Day` = `rentRenegotiationDeadline(...)`, 14 days). Does not read the state — verified.
- `decideRentRenegotiationForState` (`lease-engine.ts`): `UNKNOWN_REQUEST`, `ALREADY_DECIDED`, `EXPIRED` (via `expireRentRenegotiations`), `LEASE_UNAVAILABLE`; refusal → status `refused`, −2 standing; accept → status `accepted`, +1 standing, `withLeaseAnnualRent(newRent, year, day)` (also writes `lastRenegotiatedYearIndex` / `lastRenegotiatedDay`), syncs `land.parcels[*].annualRentCents` for `agreement.parcelId ?? agreement.leaseId`.
- **Known defects:** FC-1 blocks every decision at the boundary; FL-2 (no per-lease/per-year guard, so accepted requests stack and compound); FL-3 (length-based id).
- **Improvement compensation:** `leaseImprovementCompensationCents` is only reached from `terminate_lease`'s `settlementAdvisory` (`src/farmbench/tools/registry/leases.ts`), which also computes `leaseEarlyTerminationCents`; the response explicitly says "no cash posts until an enabling tool settles the notice". No live settlement path exists for improvement compensation (doc statement is accurate).
- **Night expiry:** `leaseRentNight` calls `expireRentRenegotiationsForState` before computing rent; `financialLifecycleNight` also expires requests and emits a notice (`Rent renegotiation <id> expired without a decision`).

## Evidence matrix

| Required property | Observed | Source symbol | Class |
|---|---|---|---|
| Day-1 / day-215 installments | keyed by `LEASE_INSTALLMENT_DAYS=[1,215]` | `lease-engine.ts#leaseRentDueToday` / `#LEASE_INSTALLMENT_DAYS` | source-verified |
| Flex/crop-share excluded from ordinary rent | `payableLeaseInstallmentCents` returns 0 | `lease-engine.ts#payableLeaseInstallmentCents` | source-verified |
| Accepted offer changes rent + installments + parcel | `withLeaseAnnualRent` + parcel sync | `lease-engine.ts#decideRentRenegotiationForState` | source-verified |
| Refused offer leaves rent unchanged | refusal path only updates status/standing | same | source-verified |
| Request deadline + expiry | 14-day deadline; `expireRentRenegotiations` | `lease-engine.ts#rentRenegotiationDeadline` | source-verified |
| Shortfall handling | payment candidate + uncovered obligation + −4 standing | `obligations-night.ts#leaseRentNight` | source-verified |
| Decision reachable through dispatcher | **No** — FC-1 | `registry/land-auctions.ts#landAuctionsToolEntries` | source-verified |
| Per-lease/year renegotiation guard | **No** — FL-2 | `land-auctions.ts` / `community.ts` | source-verified |
| Improvement compensation posts | **No** — advisory only (documented) | `leases.ts` `terminate_lease` | source-verified |

## Stage result

- **Exposed:** yes for both; `decide_rent_renegotiation`'s schema does not admit its own arguments (FC-1).
- **Reachable:** `request_rent_renegotiation` reachable; `decide` not callable.
- **Executed:** rent Night runs; renegotiation decision never executes.
- **Effective:** installments post for fixed/grazing; renegotiation never reprices.
- **Settled/durable:** once-keyed ledger posting; uncovered obligation reuses the once-per-year marker.
- **Outcome: partially functional** (installments live; renegotiation path dead at the boundary).

