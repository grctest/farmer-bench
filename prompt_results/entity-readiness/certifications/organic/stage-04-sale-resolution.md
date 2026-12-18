# Stage 4 - Sale or payment resolution (`organic`)

**Stage verdict: Not exercisable in-year for `organic`; partial for the shared resolver.** `resolveCertificationSale` is the single premium authority, it only considers certified applications, and it requires complete records before paying anything - so a caller cannot claim the organic premium from a label or argument. But `organic` cannot be certified inside 365 days, so no organic sale can pay the 18% in the audited horizon. In a multi-year continuation the premium would pay at seven sale handlers but not at forward/HTA/basis/min-price contract delivery, and the proration is per-sale and optional, which is economically exploitable.

- Fixed scenario: standard opening; a sale of a covered crop on day 1 (no certification) and the hypothetical certified continuation after day 1096.
- Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Premium requires certified status | `source-verified` | `certifications.ts#activeCertifications` (246-269) -> `certificationStatus(...) === 'certified'` | `organic` started day 1 is `applying` through day 365 |
| Premium requires complete records | `source-verified` | `certificationPremiumPct` called with `requireRecords: true` in `#resolveCertificationSale` (1132-1150); `#certificationPremiumPct` (275-334) | records-incomplete -> 0 paid; `premiumWithheldReason` published when an otherwise-eligible premium is withheld |
| Caller arguments cannot set the premium | `source-verified` | `#resolveCertificationSale` derives from state + definitions; sale tools pass caller price keys through `ignoredArgs` | no caller-forged premium path found |
| Crop coverage is definition-driven | `source-verified` | `#certificationCoversCrop` (234-243) | organic covers 15 catalog crops; non-covered crops pay 0 silently |
| Seven sale handlers call the resolver | `source-verified` | `markets-tool-sell-spot.ts:393`; `markets.ts:854,1855`; `market-channels.ts:1179`; `logistics.ts:1868`; `markets-specialty.ts:1761`; `registry-livestock-sales.ts:921` | spot, forage, processor, direct, elevator, specialty, livestock product |
| Forward/HTA/basis/min-price delivery does not call it | `source-verified` | `marketing-contracts.ts#settleDueForwardContracts` (832-1490); caller `market-system.ts:548` | physical delivery pays contract price with no certification premium |
| Proration is `premium_pct * min(1, acres/saleUnits)` | `source-verified` | `#certificationPremiumPct` lines 327-331 | acres compared with sale units (bushels/lb/head), an apples-to-oranges ratio |
| Proration is per sale with no annual accounting | `source-verified` | `#resolveCertificationSale`; no certification field in `FarmState.finance`/`programsState`; grep for annual premium marker | splitting a sale into chunks <= acres pays the full rate each time |
| Some call sites pass no `saleUnits` | `source-verified` | `markets.ts:1855` (processor), `markets-specialty.ts:1767-1769` (only when `data.quantity` is a number), `registry-livestock-sales.ts:921` | no units -> full published premium |
| Only the forage path publishes the proration basis | `source-verified` | `markets.ts:895`; grep `prorationBasis` under `tools/` | other paths publish at most `certificationPremiumPct` |
| Outlet matching is only enforced for `local_csa` | `source-verified` | `#certificationOutletMatches` (583-590); `#certificationPremiumPct` lines 307-315 | organic has no outlet gate (no catalog channel requires `organic`) |
| A suspended claim cannot be paid by switching channel | `source-verified` | all seven handlers call the same resolver; `certifications.ts#suspendCertification` | consistent |
| Elevator settlement reconciles the ticket against posted cash | `source-verified` | `logistics.ts:2007-2026`; `engine/elevator.ts#settlementCashReconciliation` | a certification fraud fine in the same sale makes cash posted differ from the ticket net -> `SETTLEMENT_RECONCILIATION_FAILED`, original state returned |

## Full trace

| Trace field | Value |
|---|---|
| Public tool/action and exact schema | Sale tools: `sell_spot`, `sell_forage`, `sell_product`, `send_to_processing`, `sell_direct` (market channels), `settle_elevator`, `settle_specialty_contract`. Certification arguments are not exposed; the resolver reads state. |
| Registration and availability predicate | Each sale tool is registered in its domain group; the resolver is engine-side (`public/engine.ts` export). No certification-specific availability gate. |
| Handler | The seven handlers listed above; premium is applied once to the settled price/payout: spot 691-697, forage 866-868, processor 1867-1869, direct 1243, elevator 1880-1884, specialty 1776-1779, livestock 1227. |
| Engine mutation | `resolveCertificationSale` can suspend an application (`suspendCertification`), record a `certification_fraud` violation (`recordViolation`), post a 50,000c-per-claim fine (`settleCertificationFraudFines`), and append a `NOTICE-CERT-PREMIUM-WITHHELD` notice. |
| Scheduler / Night caller | Night audit shares the same `certificationAuditFires` draw (stage 5); forward contract delivery is a Night market-system pass. |
| Persisted state and invariants | `extendedSystems.certifications` status/suspension fields; `extendedSystems.compliance.violations[]`; ledger `fines`/`cash`/`accounts_payable`. `assertCertifications`, `assertStateInvariants` at commit. |
| Observation / alert | Sale data `certificationPremiumPct`, `certificationFraudCaught`, `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds`, `enablingTool: log_certification_record`; withheld notice. |
| Ledger / NAV settlement | Premium is a price multiplier before `sellSpotLot`/settlement, so it reaches cash once. The fine posts to `fines` with cash/payable contra. Suspension moves `certificationNavCents` from +fee to -fee (stage 8). |
| Exact source symbols | `resolveCertificationSale`; `certificationPremiumPct`; `certificationOutletMatches`; `activeCertifications`; `settleCertificationFraudFines`; `settleDueForwardContracts`; `settlementCashReconciliation`. |
| Evidence class | `source-verified`. |

## Findings in this stage

- **CER-02 (High)** - per-sale, optional, undisclosed proration: `min(1, acres/saleUnits)` can be reset by splitting sales (each chunk <= enrolled acres pays the full rate), outlets without `saleUnits` pay the full rate regardless of volume, and most results do not publish the applied cents, enrolled acres or basis. Combined with CER-33 (tiny enrolled acres for a near-zero fee), a no-units outlet can pay the full premium on unlimited volume for a zero fee.
- **CER-34 (Medium)** - forward/HTA/basis/min-price contract delivery is a physical sale outlet that never calls the resolver, so the same certified lot pays the premium at spot/elevator but not through a forward contract.
- **CER-42 (Low)** - `marketCrop('winter_wheat') === 'wheat'`; specialty and forage paths pass the market alias, so the `winter_wheat` entry in organic's `crop_ids` is not matched there.
- **CER-27 (Medium)** - at `settle_elevator`, a fired certification audit posts a fine to the ledger, then the ticket-vs-cash reconciliation fails and the handler returns the pre-audit state with `SETTLEMENT_RECONCILIATION_FAILED`; the suspension and the withheld-premium notice are silently discarded.

## What would verify it (not run)

Multi-year fixed-seed probe (`--days 1200`): enrol organic with `confirm:true`, file records for the transition years, wait to day 1096, sell covered grain through `sell_spot` and through a forward contract, and compare cash deltas. Positive: spot cash includes the 18% premium line; negative: a non-covered crop and a caller-supplied price argument pay none. A second probe: two 20-bu spot sales versus one 40-bu sale on a 40-acre claim should pay the same total premium after a fix, and do not before it.
