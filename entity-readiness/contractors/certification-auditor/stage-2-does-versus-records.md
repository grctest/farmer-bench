# Stage 2 — What it actually does versus what it only records

**Question.** Does certification change a real sale price and eligibility, or only append a certificate label?

**Stage verdict.** **Partially functional.** The premium is a real multiplier on three live sale outlets and suspension blocks one channel, so this is not a label-only loop. However, the "records" that gate the premium are a self-reported integer counter with no link to work, and the sale results drop the withheld-premium reason IDs. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Sale price really changes | `resolveCertificationSale` (`engine/certifications.ts:514-622`) returns `premiumPct`; applied at `tools/registry/markets-tool-sell-spot.ts:437` and `:620-621`, `tools/registry/market-channels.ts:675-677` and `:770-771`, `tools/livestock/registry-livestock-sales.ts:747` and `:1009-1011` | source-verified | Effective ✓ |
| Premium consumes persisted status, not caller label | `activeCertifications` (`certifications.ts:153-176`) reads `extendedSystems.certifications.applications` and derives `certificationStatus` (`:63-89`); no caller-supplied premium argument exists in any sale tool | source-verified | Effective ✓ |
| Records gate the premium | `certificationPremiumPct(...,{requireRecords:true})` at `certifications.ts:553-559`; `certificationRecordsComplete:226-236` | source-verified | Effective ✓ |
| Withheld-premium reason is emitted but not forwarded | notice `CERTIFICATION_PREMIUM_WITHHELD` at `certifications.ts:598-613`; sale results forward only `certificationPremiumPct`/`certificationFraudCaught` (`market-channels.ts:770-771`, `markets-tool-sell-spot.ts:620-621`) | source-verified | Observable ✗ (CE-8) |
| Records are only a counter | `recordCertificationPractice` (`certifications.ts:390-408`) increments `recordCount`; tool `log_certification_record.invoke` (`registry/certification.ts:170-204`) accepts only `applicationId`, no field/lot/work-order evidence | source-verified | Effective ✗ (CA-03) |
| Suspension changes eligibility | `market-channels.ts:368-389` rejects `CERTIFICATION_REQUIRED` when `activeCertifications` lacks the channel's program; `markets.json:96` requires `local_csa` | source-verified | Effective ✓ |
| Enrollment changes money | `registry/certification.ts:110-142` posts fee and sets `finance.cashCents` | source-verified | Settled ✓ |

## Full trace

- **Public tool/action + exact schema.** Mutation side: `apply_certification`, `log_certification_record` (generated closed schemas, keys from `input-schema-fallbacks.json`). Read side: `get_certifications`. Sale side: `sell_spot` (`markets-tool-sell-spot.ts`), direct-market sale (`market-channels.ts`), `sell_product` (`registry-livestock-sales.ts`) — none accepts a premium/price argument that reaches certification (`REJECTED_PRICE_ARG_KEYS` in `input-schema-fallbacks.ts:18-29`).
- **Registration / availability predicate.** Three certification entries at `registry.ts:153`; sales entries in markets/market-channels/livestock groups; `availableToolsForState` (`registry.ts:498-517`) — `sell_product` is livestock-domain gated, the others have no state predicate.
- **Handler.** `resolveCertificationSale` called at `markets-tool-sell-spot.ts:269-276`, `market-channels.ts:651-658`, `registry-livestock-sales.ts:532-539`.
- **Engine mutation.** On incomplete records the engine suspends via `suspendCertification` (`certifications.ts:411-433`), records a violation via injected `recordViolation`, and appends a notice; the outcome state is assigned to the sale handler's working state (`markets-tool-sell-spot.ts:277`, `market-channels.ts:659`, `registry-livestock-sales.ts:540`).
- **Scheduler / Night caller.** Sale surface is synchronous in the dispatcher; Night audit is a separate path (stage 7).
- **Persisted state + invariants.** `CertificationApplicationState` fields used: `status`, `startedAt`, `certifiedAt`, `recordCount`, `acres`, `feeCents`, suspension fields (`state/compliance-state.ts:10-25`); `assertCertifications` (`invariants-extra.ts:672-704`) checks uniqueness/status/acres/fee/recordCount and startedAt bounds.
- **Observation / alert.** `CERTIFICATION_PREMIUM_WITHHELD` notice (`certifications.ts:604-611`); credentials view (`observe-views.ts:634-644`); `profit-opportunities.ts:511-516` surfaces `sell_certified_produce` when a stored `status==='certified'` and inventory exists.
- **Ledger / NAV settlement.** Premium is embedded in the sale price and settles through `sellSpotLot` into cash/ledger; the fee is a separate one-time posting. No certification-specific receivable exists.
- **Exact source symbols.** `resolveCertificationSale:514`, `activeCertifications:153`, `certificationStatus:63`, `certificationPremiumPct:182`, `certificationRecordsComplete:226`, `recordCertificationPractice:390`, `suspendCertification:411`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

`CA-03` (records unbound to real work), `CA-14` (CE-8 lineage: withheld reason IDs dropped), `CA-02` (audit applied before sale acceptance) in [findings-and-fixes.md](findings-and-fixes.md).
