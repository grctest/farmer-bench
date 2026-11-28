# Stage 4 — Certified sale

**Verdict:** Fully functional. The premium is state-derived and gated on certification + records at the sale outlets; caller prices cannot override it.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Premium authority | `src/farmbench/engine/certifications.ts#resolveCertificationSale:884`, `#certificationRecordsComplete:443` | source-verified | pass |
| Outlet parity | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `market-channels.ts#marketChannelsToolEntries` | source-verified | pass |
| State-derived price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205` | source-verified | pass |
| Compliance filings | `src/farmbench/engine/compliance.ts#sweepComplianceFilings:245`, `#auditComplianceFilings:407` | source-verified | pass |

## Complete trace

- **Exposed:** `sell_spot`, `sell_direct`, elevator/contract outlets each registered once; schemas do not admit a premium override.
- **Reachable:** sale requires eligible graded lot, buyer standing, no lien and (for premium) certified + record-complete application.
- **Executed:** each outlet calls `resolveCertificationSale`; premium uses catalog `certificationPremiumPct`, not caller input.
- **Effective:** only eligible crops with complete records receive the premium; uncertified lots settle at base price; caller price arguments are ignored/echoed.
- **Observable/recoverable:** lack of premium is disclosed through certification status; rejection codes are specific and non-destructive.
- **Settled/durable:** cash/receivable and inventory post once through shared helpers; invariants hold.
- **Repeatable/economical:** repeat sales work; premium horizon limitation is F09-01, not a sale-gate defect.
- No open finding in this stage.
