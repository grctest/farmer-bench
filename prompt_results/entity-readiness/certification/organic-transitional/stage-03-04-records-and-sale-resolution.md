# Stages 3-4 - Record duties and sale resolution (organic_transitional)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**.

## Stage 3 - Record and practice duties

| Gate | Evidence | Result |
|---|---|---|
| Evidence required | `log_certification_record` (`certification.ts:281-344`): field/herd, kind, day, yearIndex; bare counters rejected | Pass |
| Evidence corroborated | `certificationEvidenceCorroborated` (`certifications.ts:473-515`) against completed work or dated procedures; future days rejected | Pass |
| Records persisted | `recordCertificationPractice` (`certifications.ts:830-865`) | Pass |
| Gate before premium | `certificationRecordsComplete` (`certifications.ts:533-564`) requires 2 records in each year from enrolment; enforced in `resolveCertificationSale` with `requireRecords: true` (`:1054-1069`) | Pass |
| Live audit draw | `auditCertificationsNight` (`finance/lending-night.ts:137-152`) and the sale path (`certifications.ts:1073-1099`) with the seeded draw (`:569-588`, phase pinned to `night` at `:566`) | Pass |
| Missing-record consequence | Premium withheld with a `CERTIFICATION_PREMIUM_WITHHELD` notice; audit can suspend and fine (`certifications.ts:1100-1130`, `605-669`) | Pass |
| Expected records authority | Year 0: gate needs 2, `certificationExpectedRecords` returns 2 (`:280-295`), sales view shows 2 (`observe-views.ts:1195`). They diverge from year 1 (gate needs 4, sales view still 2) | OT-5 (Low) |

## Stage 4 - Sale or payment resolution

| Gate | Evidence | Result |
|---|---|---|
| Premium only for certified, crop-covering claims | `activeCertifications` (`certifications.ts:204-228`) + `certificationCoversCrop` (`:195-202`) | Pass |
| Caller cannot forge status | No premium argument on sale tools; engine computes from state | Pass |
| Records required | `requireRecords: true` (`certifications.ts:1054-1069`) | Pass |
| Premium applied at outlets | `markets-tool-sell-spot.ts:689`, `logistics.ts:1862-1870`, `market-channels.ts:1240-1243`, `markets-specialty.ts:1791`, `markets.ts:854-856`, `registry-livestock-sales.ts:1239` | Pass |
| Outlet eligibility | Only `local_csa` is outlet-matched (`certifications.ts:254-262`, `1005-1013`) | OT-2 (Low) |
| Premium amount | `9% * min(1, acres / saleUnits)` (`certifications.ts:269-274`) while `saleUnits` is a product quantity: 160 ac / 5,000 bu = 0.29% | OT-1 (High) |
| Lot provenance | The premium keys on crop id and an active application, not on the lot's field or acres; any lot of a covered crop earns it | OT-3 (Low) |

## Verdict for stages 3-4

Records and the audit are live and consequential. The premium amount is dimensionally wrong (OT-1), and it is neither outlet- nor lot-scoped (OT-2, OT-3).
