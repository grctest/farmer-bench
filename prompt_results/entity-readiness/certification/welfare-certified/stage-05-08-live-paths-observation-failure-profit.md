# Stages 5-8 - Live paths, observation, failure modes, profit (welfare certified)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. Economics are source arithmetic only.

## Stage 5 - Live path versus advisory

| Helper | Live caller | Consequential? |
|---|---|---|
| `recordCertificationPractice` (`certifications.ts:830`) | `log_certification_record` (`certification.ts:346`) | Yes |
| `certificationAuditFires` (`:569`) | Night audit (`finance/lending-night.ts:137-152`), sale (`certifications.ts:1079`) | Yes, seeded |
| `suspendCertification` (`:868`) | Both audit paths | Yes |
| `certificationRecordsComplete` (`:533`) | Sales view, status tool, sale, Night | Yes |
| `recordWelfareReputation` (`reputation.ts:438`) | Processor delivery (`markets.ts:1899`) | Yes, but not certification-driven (WF-L3) |

The audit is reachable in-year because the 0-year application is certified immediately.

## Stage 6 - Observation and alerts

`get_certifications` (`certification.ts:391-499`) publishes status, days remaining, premium, records expected/complete, audit history and enabling tool. `salesView` (`observe-views.ts:1187-1217`) publishes the same summary inside `buildObservation` (`:5153`). Processor standing is observable through the reputation views (`regulatorStandingView` is live; buyer standing is read at `markets.ts:1898-1909`). No payment day or expiry date exists (WF-L2).

## Stage 7 - Failure modes and recovery

| Scenario | Evidence | Specificity / recovery |
|---|---|---|
| Ineligibility | `FIELD_PRACTICE_INELIGIBLE` with a reason (`certification.ts:178-185`) | Specific; no charge |
| Missed deadline | No deadline/expiry modelled (`expiresAt` never set, `certifications.ts:791-827`) | WF-L2 |
| Lapsed record | Premium withheld + notice + enabling tool; audit suspension and fine | Recover by filing records; reinstate via the compliance tool |
| Ineligible crop/outlet | `certificationCoversCrop`; only `local_csa` outlet-matched | WF-F01 / WF-L1 |
| Caller-forged premium | No premium argument | Not possible |
| Duplicate enrolment/payment | `ALREADY_ENROLLED`; fee once; audit fine keyed by `inspected` | Pass |

## Stage 8 - Profit, invariants, repeatability

- **Fee:** 1,500¢ x acres once. **Premium:** unreachable on livestock products; on feed crops `8% * min(1, acres/units)`.
- **365-day result:** the certification is reachable, but the economic purpose (welfare premium on animal products) is not. A mixed farm pays the fee for an 8% feed-crop premium that is prorated to near zero.
- **Invariants:** `assertCertifications` (`state/invariants-extra.ts:883`) from `assertStateInvariants` (`invariants.ts:203`).
- **Repeatability:** the application persists; without expiry it never renews (WF-L2).
- **Technical support:** partial. **Economic support:** not functional for the certified products; not verifiable for the farm overall without a fixed-seed run.
