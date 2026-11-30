# Stage 5 — Settlement

Verifies the ticket prices persisted grade/moisture once and NAV counts the lot once.

| Claim | Evidence | Class |
|---|---|---|
| Ticket is balanced and once-only arithmetic | `engine/elevator.ts#buildSettlementTicket:871-935` clamps deductions, floors net at 0, validates safe integer cents | source-verified |
| Receipt dedupe | `elevatorSettlementTicketId` persisted one row per payment, retry echoing lot or receipt refused (`lat.md/marketing-channels.md`) | source-verified, committed-artifact |
| Live ticket callers | `tools/registry/logistics.ts:824,1838`, `tools/registry/community.ts:572,915` | source-verified |
| Grade/moisture inputs are caller-assembled | `buildSettlementTicket` accepts `gradeDiscountCents`, `dryingFeeCents`, `shrinkQuantityBu` from the caller; logistics derives `chosen.discountCents`, community omits grade discount — SD-01 | source-verified |
| NAV counts lot once | `engine/scoring.ts#computeNav:757` reads inventory lots; `lat.md/invariants.md` enforces unique lot ids | source-verified, committed-artifact |
| Quality decay reconciles with NAV | lot `valueCents` is rewritten by `advanceStoredCropQuality:1119-1149` and read by NAV | source-verified |

**Trace:** lot → grade gate → ticket inputs → `buildSettlementTicket` → cash/ledger → NAV.
**Verdict:** PARTIAL — NAV single-count and balance hold; the grade→ticket link is not universal.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **settlement**, the current source is partially functional: `engine/lender.ts#recordWarehouseReceipt/#warehouseReceiptKey`, `engine/crop-quality.ts#publishedTestWeightBandForCrop/#harvestGradeForCrop/#advanceStoredCropQuality`, `engine/storage-logistics.ts#binMixingDecision`, `engine/drying.ts#dryGrainLot`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
