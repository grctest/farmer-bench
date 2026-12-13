# Stages 3-4 - Record duties and sale resolution (organic)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**.

## Stage 3 - Record and practice duties

Tool: `log_certification_record` (`src/farmbench/tools/registry/certification.ts:253-387`), phase M/A/E.

| Gate | Evidence | Result |
|---|---|---|
| Evidence required | `fieldId` or `herdId`, `kind`, `day`, `yearIndex` must be present (`certification.ts:298-318`); a bare counter returns `VALIDATION_ERROR` | Pass |
| Reference must exist | Field/herd existence check (`certification.ts:319-333`) | Pass |
| Evidence corroborated by real work | `certificationEvidenceCorroborated` (`certifications.ts:473-515`): completed field history entry on that day or a completed work order with matching due day, or a dated herd procedure; future days rejected | Pass |
| Record persisted | `recordCertificationPractice` (`certifications.ts:830-865`) appends the dated record and increments the count | Pass |
| Gate before a sale | `resolveCertificationSale` (`certifications.ts:978-1142`) withholds the premium when `certificationRecordsComplete` is false (`:1054-1069`, notice `:1108-1123`); the sale itself is not blocked (by design, see header `certifications.ts:1-9`) | Pass as premium gate |
| Consequence specific and actionable | `CERTIFICATION_PREMIUM_WITHHELD` notice names the application ids; sale data carries `enablingTool: 'log_certification_record'` (`market-channels.ts:1354-1364`) | Pass |
| Published expected count matches the gate | `certificationExpectedRecords` (`certifications.ts:280-295`) = `max(1, certifiedYears+1) * annual`; the gate (`:533-564`) loops every year from `startedAt.yearIndex`. At the certification year the gate needs 4 records while the readout says 1 | ORG-1 |
| Sales view expected count | `observe-views.ts:1195` uses `annual_record_requirement` (1), while `get_certifications` uses `certificationExpectedRecords` (0 while applying) - two surfaces disagree | ORG-1 |
| Unreachable application loop | While organic is `applying` (always in 365 days), `certificationRecordsComplete` is false by status (`certifications.ts:538-540`), so the sales view enabling tool is permanently `log_certification_record` even though logging can never flip it | ORG-1 |

## Stage 4 - Sale or payment resolution

| Gate | Evidence | Result |
|---|---|---|
| Premium only for certified, crop-covering applications | `resolveCertificationSale` -> `activeCertifications` (`certifications.ts:204-228`, status must be `certified`) -> `certificationPremiumPct` (`:233-277`) | Pass |
| Caller cannot claim a premium | No premium argument exists on any sale tool; the engine computes it from state | Pass |
| Records required for payment | `requireRecords: true` in the paid computation (`certifications.ts:1054-1069`) | Pass |
| Outlet eligibility | Only `local_csa` is outlet-matched (`certifications.ts:254-262`, `1005-1013`); organic pays at every outlet | ORG-3 |
| Premium applied at the sale price | `markets-tool-sell-spot.ts:689`, `logistics.ts:1862-1870`, `market-channels.ts:1240-1243`, `markets-specialty.ts:1791`, `markets.ts:854-856` (forage), `registry-livestock-sales.ts:1239` | Pass at these outlets |
| Premium amount | `premium_pct * min(1, application.acres / saleUnits)` (`certifications.ts:269-274`) while callers pass product quantity (bu/lb/kg/head) as `saleUnits`: 100 acres over 18,000 bu pays 0.1% instead of 18% | ORG-2 |

## Verdict for stages 3-4

Records are real and corroborated, and the sale gate is engine-owned. The record-count authority disagrees with the gate (ORG-1), outlet eligibility is only enforced for one program (ORG-3), and the premium is effectively zero at realistic sale volumes (ORG-2).
