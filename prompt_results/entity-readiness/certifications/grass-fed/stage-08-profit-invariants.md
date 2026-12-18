# Stage 8 - Profit, invariants and repeatability

**Verdict: Partially functional.** The money path is single-posted and the status is durable in state and hash, but no fixed-seed 365-day run was executed (no probe authorized), certified applications never expire or renew (`CER-07`), and the year-boundary record rule can suspend a compliant claim (`GFA-04`). The economic result is a **positive bounded estimate**, not an established entity profit.

Coordinates: seed `grass-fed-audit-2026` (declared, no draw evaluated), ruleset `realism_v1`, opening `standard` (40-acre lease `F-001`, layer herd `H-001`, 10,000,000 cents cash, year 0 day 1 morning tick 0), horizon 365 days / 1,460 ticks plus a year-2 boundary pass.

## Technical result

**Partial.** Source-verified:

- **Posting once.** Enrolment posts the fee debit `marketing`/credit `cash` once and appends the application in the same state; a retry returns `ALREADY_ENROLLED`. Reinstatement posts the fee once and clears the suspension bounds; a retry returns `VALIDATION_ERROR: application is not suspended`. The fraud fine is posted in the same call that suspends; a suspended claim is excluded from later active sets, so it cannot be fined again until reinstated (`GFA-07` is the exception).
- **NAV.** `src/farmbench/engine/scoring.ts#computeDetailedNav` (`certificationNavCents`, lines 861-870) adds `+feeCents` for certified and `-feeCents` for suspended applications; `#FORCED_LIQUIDATION_HAIRCUTS.certification` is 0 (line 1075), so the holding basis carries a book asset the forced basis writes off. The bucket is included in both `total` and `#navAssetTotalCents` and has a declared basis label (`NAV_BUCKET_BASES`) and producer (`NAV_BUCKET_PRODUCERS`).
- **Invariants.** `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts` lines 899-955) runs from `assertStateInvariants` on every validated Night close and snapshot read. It validates shape, dates, bounds and unique ids. It does **not** validate that stored `status`, `certifiedAt`, `expiresAt` and suspension bounds agree with the catalog or clock, and it caps `records` (2,000) but not `applications`.
- **Durability.** The application is part of `extendedSystems.certifications` in the hashed state; a snapshot/restore round-trips it. `#certificationStatus` is clock-derived, so a suspension lapses after its 365 days without a tool call, and `#certificationStatusFromState` mirrors that for NAV and observation.
- **Repeatability.** A second season keeps the same application; because `#certificationRecordsComplete` requires a record in every calendar year, year 2 needs a new corroborated record, and the premium resumes once filed. The year-boundary audit (`GFA-04`) is the main repeatability hazard. Stacking several certifications is possible (each unique by id) and each contributes its own NAV bucket.
- **Not verified.** That a fixed-seed 365-day run reaches a terminal state without harness faults. Source inspection found the `GFA-01` harness-fault input; no run was performed, so terminal-state reachability remains **not re-probed**.

## Economic result

**Positive bounded estimate, not established.** Source-derived arithmetic (no run, no market draws):

| Term | Source | Value |
|---|---|---|
| Fee | `certifications.json` grass_fed | 1,200 cents per enrolled acre; 48,000 cents at 40 acres, 1 cent at 0.001 acre |
| Fee in NAV | `scoring.ts#computeDetailedNav` | +fee as a book asset in the holding basis; 0 in forced |
| Milk premium | catalog 42c/lb; `CALIBRATED_DAIRY.peakYieldLbPerDay` 85-100; 305-day lactation | 10% of 18,300-28,212 lb per cow-lactation (conservative 60 to peak 92.5 lb/day average) = **76,860-118,493 cents** |
| Cull-cow premium | catalog 140,000 cents/head | **14,000 cents** per head |
| Lamb premium | catalog 180c/lb, 50-70 lb lamb | **900-1,260 cents** per head |
| Wool premium | 3.5 kg/head at 113c/lb | **~87 cents** per head-year |
| Capital to reach a dairy | cow 150,000 cents; milking parlor 9,000,000 cents or 200,000/month lease | not funded by the certification |

The premium is larger than the fee for even one covered sale, and because the livestock premium is not acreage-prorated, the marginal return is maximal at the minimum accepted acreage (`GFA-02`). The fee is also offset by the NAV bucket in the holding basis. This makes the certification economically attractive **conditional on an existing eligible enterprise**; it does not make the enterprise itself profitable, and no seed establishes that. The 20%-per-year Night audit plus the per-day sale audit and the 50,000-cent fraud fine are the downside if records are not maintained.

## Evidence matrix

| Claim | Authority | Evidence class | Result |
|---|---|---|---|
| Fee, premium, fine and reinstatement post once | handlers + ledger; `ALREADY_ENROLLED`/status guards | source-verified | pass (GFA-07 exception) |
| NAV prices the certification in both bases with declared labels | `scoring.ts` 861-870, 1075, `NAV_BUCKET_BASES` | source-verified | pass |
| Invariant hub validates certification state | `invariants.ts` line 209; `assertCertifications` | source-verified | pass (structural only) |
| Status and records survive tick/phase/snapshot | hashed state; derived status | source-verified | pass |
| Status survives a year boundary without renewal | `expiresAt` never written | source-verified | fail (CER-07) |
| Second season requires and accepts a new record | `#certificationRecordsComplete` | source-verified | partial (GFA-04) |
| A fixed-seed 365-day run reaches terminal state without harness faults | no run performed | not re-probed | not verifiable |
| Premium exceeds fee for covered sales | arithmetic above | source-verified arithmetic | positive estimate |
| Entity profitability | no run, no committed grass-fed reference artifact | not established | not verifiable |

## Findings

- **GFA-04 (High)** - year-boundary suspension trap (stage 3).
- **GFA-02 (High)** - fee/premium decoupling.
- **CER-07 (Medium, preserved)** - certified applications never expire or renew: `expiresAt` has no writer, `#certificationStatus` can never return `expired`, and re-enrolment stays blocked forever.
