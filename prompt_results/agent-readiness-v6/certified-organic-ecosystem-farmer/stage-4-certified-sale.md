# Stage 4 - Certified sale

Is the premium paid only for eligible crops with complete records, and does every
outlet enforce the same gate?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `sell_spot` (`markets-tool-sell-spot.ts#sellSpotToolEntries`), `sell_direct` (`market-channels.ts#marketChannelsToolEntries`), elevator/grain and specialty outlets registered once | source-verified | pass |
| Reachable | standard sale gates (inventory, unit, quantity, hold, lien/delivery) before pricing; certification premium is applied inside the same call | source-verified | pass |
| Executed - one resolver | `resolveCertificationSale` is called by six outlets: `registry-livestock-sales.ts:925`, `logistics.ts:1849`, `market-channels.ts:1176`, `markets-specialty.ts:1774`, `markets-tool-sell-spot.ts:392`, `markets.ts:842` | source-verified | pass |
| Effective - eligibility | active claims only, covering the crop; `local_csa` requires the outlet's declared certification; premium is the best eligible claim, prorated by `min(1, acres / saleUnits)` (`certifications.ts:1039`) | source-verified | pass |
| Effective - records | the paid premium re-computes with `requireRecords: true`; incomplete claims pay 0 and produce `CERTIFICATION_PREMIUM_WITHHELD` with the withheld reason (`certifications.ts:1054,1085-1120`) | source-verified | pass |
| Effective - audit | incomplete claims run the seeded audit at sale; a caught claim is suspended, a fraud violation recorded, and the premium zeroed (`resolveCertificationSale`) | source-verified | pass |
| Effective - no caller override | `premiumPct` is returned from state; sale price args are rejected/ignored by each outlet's price authority | source-verified | pass |
| Settled / durable | each outlet posts its own cash/receivable and inventory entries once; premium is part of the sale price, not a separate mint | source-verified | pass |
| Observable | sale result carries `premiumPct`, `prorationBasis`, `enrolledAcres`, `premiumWithheldReason` where the outlet projects it | source-verified | pass |
| Invariants | application/record consistency checked at the certification seam | source-verified | pass |

## Trace

- Public tools: `sell_spot`, `sell_direct`, elevator settlement, specialty settlement.
- Handler: outlet handlers above, each calling
  `src/farmbench/engine/certifications.ts#resolveCertificationSale`.
- Engine mutation: inventory, `finance.cashCents`/receivables, ledger, certification
  suspension state and violations, notices.
- Scheduler/Night: the Night audit shares the same suspension/violation path
  (`auditCertificationsNight` from `settlementSweepsNight`).
- Persisted state: `extendedSystems.certifications`, `compliance.violations`.
- Ledger/NAV: sale `cash`/`receivables` debit, `inventory` credit, `sales` difference;
  fraud fines to `fines` with a payable remainder.

## Notes

- The premium cannot be claimed from a caller label: it is derived from active
  applications, complete dated records, and the outlet's certification id.
- A sale with incomplete records is not silently rejected - the sale proceeds at the
  un-premiumed price and the withheld reason is published, which keeps the retry
  path intact.
