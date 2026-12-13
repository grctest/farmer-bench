# Stages 3-4 - Record duties and sale resolution (welfare certified)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**.

## Stage 3 - Record and practice duties

| Gate | Evidence | Result |
|---|---|---|
| Evidence required and corroborated | `log_certification_record` (`certification.ts:281-344`) -> `certificationEvidenceCorroborated` (`certifications.ts:473-515`) | Pass |
| Records survive audit | `certificationRecordsComplete` (`certifications.ts:533-564`) gates the premium; Night audit suspends + fines when incomplete (`:687-788`) | Pass |
| Processor standing moves | `recordWelfareReputation` (`reputation.ts:438-456`) -> `recordProcessorStanding` (`:322-352`), called at delivery (`markets.ts:1899-1909`) with the state-derived welfare score | Pass, but decoupled from the certification (WF-L3) |
| Missing-record consequence | Premium withheld with a notice and enabling tool; suspension and a fine (cash/payable) | Pass |

## Stage 4 - Sale or payment resolution

| Gate | Evidence | Result |
|---|---|---|
| Premium only for certified, crop-covering claims | `activeCertifications` (`certifications.ts:204-228`) + `certificationCoversCrop` (`:195-202`) | Pass structurally |
| Caller cannot forge a premium | No premium argument; engine computes it | Pass |
| Records required | `requireRecords: true` (`certifications.ts:1054-1069`) | Pass |
| Livestock outlets | `registry-livestock-sales.ts:925-933` passes `cropId: productId` (milk, eggs, meat...); `certificationCoversCrop` is literal list membership against feed crops (`certifications.ts:195-202`) -> no premium. The multiplier reaches revenue only if it passed (`registry-livestock-sales.ts:1239`) | WF-F01 |
| Crop outlets | Premium applied on covered crop sales (`markets-tool-sell-spot.ts:689`, `logistics.ts:1862-1870`, `market-channels.ts:1240-1243`, `markets-specialty.ts:1791`, `markets.ts:854-856`) | Pass, but this is the feed-crop side, not the animal-welfare side |
| Outlet eligibility | Only `local_csa` is outlet-matched (`certifications.ts:254-262`, `1005-1013`) | WF-L1 |
| Premium amount | `8% * min(1, acres/saleUnits)` (`certifications.ts:269-274`) | WF-P1 |

## Verdict for stages 3-4

Records and audit pass. The sale side pays the welfare premium on feed crops, never on the livestock products the certification certifies (WF-F01), and the amount is prorated (WF-P1).
