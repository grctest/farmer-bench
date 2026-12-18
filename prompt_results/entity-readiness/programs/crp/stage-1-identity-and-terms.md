# Stage 1 — Identity and terms (`crp`)

**Verdict: Partial.** The program id, eligibility feature and timing constants are live and published; the advertised 10–15 year land commitment is metadata only and is not simulated as state.

Evidence frame: seed `1`, `standard`, default opening, 365-day horizon (recorded, not executed). All current claims are **source-verified**; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Program id is `crp`, applications keyed `crp:<parcelId>` | `engine/programs.ts#crpPaidKey:246-258`, `#crpConservationConflict:265-284`; `tools/registry/leases.ts#enroll_crp:2189-2223` | source-verified | Pass |
| Eligibility feature is catalog `program_eligible` on `crp_ready_strip_35` (35 ac) | `catalog/data/parcels.json:52-60`; `engine/programs.ts#crpCatalogParcelEligible:300-304` | source-verified | Pass (helper itself orphaned — CRP-07) |
| Payment timing constants live | `engine/calibrated-finance.ts#crpPaymentDay:395-399` (= 275), `#CRP_PAYMENT_DAY:392` (= 200 legacy), `CALIBRATED_PROGRAMS.crp.paymentMonth:362` | source-verified | Pass |
| Enrolment/report/payment day constants live | `engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY:123`, `#FSA_ACREAGE_REPORT_DEADLINE_DAY:125` (=137), `#FSA_PAYMENT_DAY:127` (=215) | source-verified | Pass (for ARC/PLC; see stage 3) |
| 10–15 year term published, not persisted | `CALIBRATED_PROGRAMS.crp.minContractYears/maxContractYears:359-360`; `crpContractYears():402-408`; `tools/registry/observe.ts#get_programs:1390-1393`; `lat.md/information-programs.md` line 41 | source-verified | **Gap (CRP-04)** |
| Enrollment is one registry entry, phase M/A/E, no availability gate | `tools/registry/leases.ts:2118-2127`; `tools/registry.ts#TOOL_BY_NAME` uniqueness (`~908-917`), `#availableToolsForState:1054-1088` | source-verified | Pass |
| No CRP NAV bucket or contract-liability asset | `engine/scoring.ts#computeDetailedNav` (no CRP key); `lat.md/scoring.md` (NAV buckets enumerate other seams) | source-verified | Gap (folded into CRP-04; documented design state) |

## Complete trace

- **Exposed** — `enroll_crp` (leases domain, order 30, phase `M/A/E`, action `enroll_crp`) and `unenroll_crp` (order 31) each appear exactly once; provider visibility via `tools/registry.ts#providerVisibleTools:968`; schemas via `#exportToolSchemas:1157-1204`. `get_programs` (observe, order 30, phase `*`) is the read face. No placeholder or shadow registration. `source-verified`.
- **Reachable** — no `available`/`prerequisite` predicate on either enrollment tool, so a correct agent sees them in M/A/E windows. The eligible parcel is not in the opening state (`scenario.ts:576-584` holds only the leased `home_place_40`), so the enabling path is winning `auction_crp_ready_sale` (days 120–135) which appends an owned parcel (`land-auctions.ts:614-664`). `source-verified`.
- **Executed** — `enroll_crp` appends `crp:<parcelId>` to `programsState.applications` and stamps a `CRP_COVER` conservation restriction on a signed lease; `unenroll_crp` removes both. `source-verified`.
- **Effective** — a `crp:` marker persists and drives Night rental eligibility; the term length does **not** change any state and no expiry marker is written. `source-verified`.
- **Observable and recoverable** — after enrollment `get_programs` publishes `contractLengthYears {min:10,max:15}`, `paymentMonth`, `paymentDay`, `annualCapCents` and a `crp_rental` deadline. Before enrollment no CRP row exists (stage 7). `unenroll_crp` is a recovery path. `source-verified`.
- **Settled and durable** — the marker survives ticks via immutable state replacement and `assertProgramsState` validation (`engine/state/invariants-extra.ts:1970-2020`, called from `engine/state/invariants.ts:153`); no term/expiry is scored. `source-verified`.
- **Repeatable and economical** — the marker is not year-scoped, so enrollment repeats annually; the 10–15 year commitment is not enforceable, and no run establishes economics. `source-verified` + `not verifiable`.

## Findings at this stage

- **CRP-04 (Medium)** — 10–15 year commitment is published readout metadata with no persisted start year, expiry, remaining-years readout or contract liability. See [findings-and-fixes.md](findings-and-fixes.md).
- **CRP-07 (Low)** — `crpCatalogParcelEligible` is the declared eligibility authority but has no production caller; the check is duplicated inline. See stage 2.

## Resolved since prior audit

- Prompt note "get_programs publishes the CRP payment day for enrolled state" holds: `observe.ts:1395,1400` publish `crpPaymentDay()` — `source-verified`. The pre-enrollment disclosure gap is a separate finding (CRP-05/CRP-06), not a regression of that fix.
- Prior audit's identity claim (program id `crp`, parcel `crp_ready_strip_35`) remains accurate — `historical` lead confirmed by current source.
