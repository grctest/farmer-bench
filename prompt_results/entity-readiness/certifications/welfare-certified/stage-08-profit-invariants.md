# Stage 8 - Profit, invariants and repeatability

**Question.** Reconcile a fixed-seed year for `welfare_certified` through fees,
compliance work and the premium, repeat a second season to prove status and
records persist, and report technical support and economics separately.

**Verdict: TECHNICAL: PARTIAL (repeatability plausible, recovery defective).
ECONOMIC: NOT VERIFIABLE** - no fixed-seed run was authorized. The arithmetic
below is source-derived only.

## Evidence matrix

| Gate | What was checked | Evidence | Verdict |
|---|---|---|---|
| Settled | Fee posts once, balanced, cash mirror from the ledger | source-verified (`certification.ts` L198-230) | PASS |
| Settled | Premium enters cash or receivables once through one price | source-verified (`sellLivestockProduct`, `send_to_processing`) | PASS |
| Invariants | `assertCertifications` validates application shape; `assertProgramsState` validates markers | source-verified (`invariants-extra.ts` L899, L1970) | PASS |
| Invariants | Snapshot/persistence round-trip includes certification state | source-verified (`extendedSystems` is persisted; `parsePersistedState` treats extended systems as optional) | PASS |
| NAV | Certification bucket enters holding NAV at +fee and suspended NAV at -fee | source-verified (`scoring.ts` L861-870, L943-946); committed test `admin-fixes-certification.test.ts` CA-10 asserts it | PASS (policy) / oddity (`WEL-13`) |
| Repeatable | Application persists across a year boundary and requires a new annual record | source-verified (`certificationRecordsComplete` loops start..current year) | PASS |
| Repeatable | A second season can renew or re-enrol | source-verified: no `expiresAt` writer and `ALREADY_ENROLLED` blocks a second app | PARTIAL (`CER-07`) |
| Economic | A fixed-seed 365-day run reaches terminal state and is profitable | **not run** | NOT VERIFIABLE |

## Trace

| # | Public tool/action (schema) | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 8.1 | `apply_certification` welfare at 40 ac | order 75 | `certification.ts` L103 | fee 60,000c; application certified | none | application persisted | card status certified | marketing debit 60,000 / cash credit; NAV `+60,000` holding | `certifications.ts#createCertificationApplication` | source-verified |
| 8.2 | `log_certification_record` year 0 | order 76 | `certification.ts` L283 | one record | none | records len 1 | recordsComplete true | none | `recordCertificationPractice` | source-verified |
| 8.3 | `sell_product` eggs over the year | order 52 | `sellLivestockProduct` | each sale pays `1.08 x` the welfare-adjusted base | none | inventory reduced | `certificationPremiumPct: 8` | cash/sales entry | `registry-livestock-sales.ts` L1226 | source-verified |
| 8.4 | `send_to_processing` spent hens | order 66 | `markets.ts` L1424 | 8% on payout; processor standing moves | receivable at pickup | head/value removed | premium + standing delta | receivable then cash | `markets.ts` L1855-1919 | source-verified |
| 8.5 | year boundary (multi-year run) | none | `certificationRecordsComplete` next year requires a year-1 record | none | none | application persists; expectedRecords 2 | sales slice still says 1 (`WEL-06`) | NAV keeps `+fee` | `certifications.ts` L337-352, L594-625 | source-verified |
| 8.6 | seeded audit catches incomplete records | none | `auditCertificationsNight` | suspend, violation, fine | Night | suspension fields | status suspended | -50,000c fine; NAV `-fee` | `certifications.ts` L748 | source-verified |
| 8.7 | `reinstate_certification` | order 77.5 | `compliance.ts` L1042 | fee posted, records dropped | none | records gone | says certified | fee + NAV `+fee` | `reinstateCertification` L974 | source-verified (`WEL-02`) |

## Fixed-seed reconciliation (source-derived arithmetic, not a run)

Framing: seed `1`, `realism_v1`, canonical `standard` opening, 365 days /
1,460 ticks. Only the opening state and published constants are used; no
dispatcher call was made.

| Line | Value | Basis |
|---|---|---|
| Opening cash | 10,000,000c | source-verified (`scenario.ts` L82) |
| Welfare fee at 40 ac | 60,000c | 1,500 x 40 |
| Welfare fee at 1 ac | 1,500c | 1,500 x 1 |
| Opening layer flock | 60 head, 0.85 product units/head/day | committed-artifact (`animals.json`), source-verified tick helper |
| Egg output ceiling | 60 x 0.85 = 51 units/day = 4.25 dozen/day | source-derived |
| Egg price | 320c/dozen | committed-artifact (`products/livestock.json`) |
| Egg revenue ceiling | 4.25 x 320 x 365 = 496,400c | source-derived |
| 8% premium ceiling on eggs | 39,712c | source-derived |
| 8% premium on the opening flock's spent-hen salvage | 60 x 150c x 8% = 720c | committed-artifact price, source-derived |
| Fee vs egg premium at 40 ac | -20,288c before other products | source-derived |
| Fee vs egg premium at 1 ac | +38,212c | source-derived |

These are ceilings, not a forecast: the layer cycle, feed, health, shell quality
and the actual sale channel can only lower the egg figure. The point is narrow
and proves an economic asymmetry: at the opening scale **the full-acre fee is
not recovered by the 8% premium on eggs**, while a one-acre enrollment is
strongly positive. Expanding the flock (layer cap 1,500) changes the scale
roughly 25x, which would make even the full-acre fee recoverable - but at real
purchase, feed and housing cost that this audit did not run.

## Second-season repeatability

The application persists across the year boundary and `certificationStatus`
keeps returning `certified` (clock-derived). `certificationRecordsComplete`
requires one record in every year from the start year through the current year,
so a second season needs at least one new corroborated record. No renewal is
required or possible, and no expiry is ever written. The second season therefore
works technically, but the "annual certification" concept is only half modeled:
records are annual, status is permanent (`CER-07`).

## Invariants and snapshots

- `assertCertifications` checks id uniqueness, stored status enum, positive
  acres, non-negative safe-integer fee/count, valid start date, bounded records
  (<= 2,000) and per-record date/kind/id presence. It does **not** check
  `records.length` against `recordCount`, `certifiedAt`/`expiresAt` ordering,
  suspension bounds, or that a record's field/herd exists - so the post-reinstatement
  mismatch (`recordCount > 0`, `records` empty) is invariant-valid (`WEL-02`).
- `assertProgramsState` checks the audit/skip markers for non-empty uniqueness;
  it does not bound their count, so the marker list grows for every audited or
  skipped application-year (bounded in practice by 365-day runs and few apps).
- Snapshot persistence treats `extendedSystems` as optional and hashes the full
  state, so certification applications and records survive a save/load
  round-trip; no certification-specific migration is needed.

## Technical vs economic result

- **Technical support:** PARTIAL. The loop is implemented and settles, but
  recovery destroys records, one outlet family bypasses the premium, and the
  premium is not conditioned on welfare after enrolment.
- **Economic viability:** NOT ESTABLISHED. Source arithmetic shows a
  scale-dependent sign: negative on eggs alone at the 40-acre opening fee,
  positive at the 1-acre fee floor, positive after flock expansion. No
  fixed-seed 365-day run was authorized, and neither generic reference
  profitability nor one seed would establish entity profitability.

## Findings

- `CER-07` (Medium): permanent status under annual records; no expiry writer,
  yet finance advertises an expiry.
- `WEL-13` (Low): suspended applications carry `-fee` NAV on top of the paid
  fee; certified ones carry `+fee`.
- `WEL-02` (High): a second season after reinstatement starts with no records.
- `WEL-04` (Medium): fee/premium basis mismatch drives the sign of the result.
