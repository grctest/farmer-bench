# Stages 1-2 - Identity and enrolment (welfare certified)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. All rows source-verified.

## Stage 1 - Identity and catalog

| Gate | Evidence | Result |
|---|---|---|
| Catalog row loads | `welfare_certified`: 0 transition years, 8% premium, 1,500¢/acre, 1 record, 20% audit, crop ids corn/oats/barley/sorghum/alfalfa/cover_mix | Pass |
| In-year reachable | `certificationUnreachableThisRun` is false with 0 transition years (`certifications.ts:187-192`); the prompt's earlier `transition_years: 1` caveat does not match current source | Pass |
| Status tool exposes it | `get_certifications` (`certification.ts:391-499`) lists it with `reachableThisRun: true` | Pass |
| Welfare identity | Category `welfare`; practice gate requires herds meeting the welfare standard (`certifications.ts:404-413`) | Pass |
| "Tied to processor reputation" | `recordWelfareReputation` (`reputation.ts:438-456`) exists but is not called by any certification handler; it is called only at processor delivery (`markets.ts:1899-1903`) | WF-L3 |

## Stage 2 - Enrolment and eligibility

Tool: `apply_certification` (`certification.ts:78-252`).

| Gate | Evidence | Result |
|---|---|---|
| Unknown id | `UNKNOWN_CERTIFICATION` (`certification.ts:113-118`) | Pass |
| Duplicate enrolment | `ALREADY_ENROLLED` (`certification.ts:120-134`) | Pass |
| Acres bounded | `certification.ts:135-150` | Pass |
| Herd welfare gate | `certificationPracticeReady` welfare branch: herds exist and `farmMeetsWelfareStandard` (`certifications.ts:404-413`, `livestock-welfare.ts:286-288`) | Pass |
| Commodity gate | `hasCommodity` requires acreage/stand/history of the six covered crops (`certifications.ts:383-403`, `:446-451`) | WF-F01: a livestock-only farm is refused |
| Fee once | 1,500¢ x acres (`certification.ts:196-212`) | Pass |
| Dated status | `createCertificationApplication` (`certifications.ts:791-827`), certified immediately | Pass |
| Rejection posts nothing | Refusals return the input state before the ledger call | Pass |

## Verdict for stages 1-2

Enrolment works on a mixed farm. The welfare certification's commodity basis is feed-crop acreage, not the herds it certifies (WF-F01).
