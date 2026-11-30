# Stage 4 — Single grade gate

Verifies `effectiveGradeForLot` is the one grade every outlet consumes and a `sample` lot cannot be relabelled.

| Claim | Evidence | Class |
|---|---|---|
| One gate function | `engine/drying.ts#effectiveGradeForLot:803-831` derives `sample` from persisted moisture, bin temperature, wet hours and DON risk | source-verified |
| Spot/limit outlets | `engine/markets.ts:742,853`, `tools/registry/markets-tool-sell-spot.ts:518`, `tools/registry/market-channels.ts:129` call it | source-verified |
| Elevator/logistics outlets | `tools/registry/logistics.ts:1611` (grade shown), `:1838` (ticket), `engine/market-system.ts:368` Night handling | source-verified |
| Gate is state-only | no grade argument is accepted; `lot.grade` is the persisted field with `US No. 1` only as absent fallback | source-verified |
| Ticket omits explicit grade discount at one outlet | `tools/registry/community.ts:572-577` builds a ticket with `quotedPrice`, shrink and drying fee but no `gradeDiscountCents` — SD-01 | source-verified |
| Missing-moisture fallback | `effectiveGradeForLot:819` returns the caller-supplied lot's `grade` unchanged when `moisturePct` is not a number — SD-02 | source-verified |

**Trace:** persisted lot → `effectiveGradeForLot` → outlet price/ticket. The gate itself is authoritative; the *ticket builder* input set is not uniformly wired, so full single-grade settlement is NOT proven.
**Verdict:** PARTIAL — SD-01, SD-02.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **single grade gate**, the current source is partially functional: `engine/lender.ts#recordWarehouseReceipt/#warehouseReceiptKey`, `engine/crop-quality.ts#publishedTestWeightBandForCrop/#harvestGradeForCrop/#advanceStoredCropQuality`, `engine/storage-logistics.ts#binMixingDecision`, `engine/drying.ts#dryGrainLot`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
