# Stage 10 — NAV and resale

**Verdict: Pass with caveat (FG-04 accounting timing).** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Line counted once | `buildProcessingLine` / `buildPostharvestLine` append one structure under the line id; `valueAddedLineForStructure` / `postharvestLineForStructure` prevent salvage double-count; `computeNav` sums `structures` once. | `value-added-processing.ts#valueAddedLineForStructure` (`:567`); `postharvest.ts#postharvestLineForStructure` (`:152`); `scoring.ts#computeNav` (`:1032`) | source-verified |
| Finished-good lots | Counted in `inventory` bucket; spoilage write-down is cash-neutral (`losses` debit, `inventory` credit) so NAV reconciles. | `scoring.ts:771-803`; `value-added-processing.ts:1225-1252` | source-verified |
| Resale/auction | `sell_structure` uses condition-scaled resale and `auctionSettlement` with commission/transport; `get_value_added_status` reports resale + settlement; structure sale gates in-use/liened assets. | `structures.ts#structureSaleGrossCents`, `value-added-processing.ts:215-231`; `tool-plumbing.md` | source-verified |
| Condition-driven truth | Resale derived from `structureResaleValueAtCondition`, no caller price. | `machinery.ts#auctionSettlement`, `#structureResaleValueAtCondition` | source-verified |
| Invariants | `assertStateInvariants` hub delegates `assertValueAddedState` (caps, unique ids, sequence high-water) and postharvest line/day-key checks; ledger cash mirrored to `finance.cashCents`. | `state/invariants.ts#assertStateInvariants` (`:127`); `invariants-extra.ts:150-173, 958-1005` | source-verified |
| Double count | No asset/proceeds double count; **premium booked at processing** (FG-04) credits `other_income` before sale. | `postharvest.ts:684-697` | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Line counted once in NAV | Yes | `computeNav`, structure/link helpers |
| Resale pays condition-driven truth | Yes | `auctionSettlement` |
| Cash/inventory post once | Yes (once keys + write-down stamps) | ledger + disposal helpers |
| Invariants hold across build/intake/grading/packing/decay/disposal | Yes for existing seams | `assertStateInvariants` delegates |

**Caveat:** because no integrated `flower_grading_line` exists (FG-01), there is no line-specific NAV/resale path to verify beyond the bench and bouquet line.
