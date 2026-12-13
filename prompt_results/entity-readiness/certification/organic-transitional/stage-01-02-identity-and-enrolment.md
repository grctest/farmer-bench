# Stages 1-2 - Identity and enrolment (organic_transitional)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. All rows source-verified.

## Stage 1 - Identity and catalog

| Gate | Evidence | Result |
|---|---|---|
| Catalog row loads | `organic_transitional`: 0 transition years, 9% premium, 1,500¢/acre, 2 records, 35% audit, 15 crop ids | Pass |
| Only reachable organic id | Catalog organic ids are `organic` (3 y) and `organic_transitional` (0 y); `certificationUnreachableThisRun` is false only for the latter in a 365-day run (`certifications.ts:187-192`) | Pass |
| Status tool exposes it | `get_certifications` `availablePrograms` (`certification.ts:391-499`) shows transition years, premium, fee, audit probability, record requirement, eligible crops, `reachableThisRun` | Pass |
| Reachability honest | `premiumCarryoverOnly`/`reachableThisRun` flags; catalog description says one-season claim | Pass |
| Engine definition | `ORGANIC_TRANSITIONAL_DEFINITION` (`certifications.ts:29-41`, `crop_ids: ['*']`) is merged only when the catalog lacks the id (`:175-184`) | CF-01 (Low, dead fallback) |

## Stage 2 - Enrolment and eligibility

Tool: `apply_certification` (`certification.ts:78-252`), schema with `certification`/`certificationId`/`certification_id`/`program` aliases and `acres`, `confirm`, `answers`, `notes`.

| Gate | Evidence | Result |
|---|---|---|
| Unknown id | `UNKNOWN_CERTIFICATION` (`certification.ts:113-118`) | Pass |
| Duplicate enrolment | `ALREADY_ENROLLED` for a non-expired existing application (`certification.ts:120-134`) | Pass |
| Acres bounded | 0 < acres <= farm total (`certification.ts:135-150`) | Pass |
| State gating | `certificationPracticeReady` (`certifications.ts:387-464`): organic category requires commodity acreage, stand or history | Pass |
| Fee charged once | 1,500¢ x acres posted `marketing` debit / `cash` credit (`certification.ts:196-212`) | Pass |
| Dated status recorded | `createCertificationApplication` (`certifications.ts:791-827`): 0-year transition -> `status: 'certified'`, `certifiedAt = clock` | Pass |
| Rejection posts nothing | Every refusal returns the input state before the ledger write | Pass |

## Verdict for stages 1-2

Pass. The catalog is the live authority; the divergent engine constant is a dead fallback (CF-01).
