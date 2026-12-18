# Stage 4 — Sale gate

**Persona intent.** `contractReviewBlock` blocks a sale when a paid contract review is adverse or
stale, and names `manage_consultation` as the specific enabling tool that can clear it.

**Evidence basis.** chosen seed `farmer-bench-111-second-opinion` (not consumed); rulesetId
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Partially functional.** The gate helper itself is sound and is consumed by four
live sale handlers (`sell_product`, `sell_forage`, `sell_direct`, and the finished-good sale path).
It is **not** consumed by `sell_spot` (order 22, phase E) or `settle_elevator` (order 54) — the two
outlets a grain-focused agent uses most — so an adverse or stale lawyer review cannot hold those
sales (F111-04).

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | `manage_consultation action=request` with `topic=contract` books the lawyer review; `status` publishes `contractReview` and `enablingTool` (`consultation.ts:270`). |
| Reachable | Pass | Lawyer is 30,000c with a 6-day lag, contract topic only; standard opening cash covers it and the reply lands inside one year. |
| Executed | Pass | `advanceConsultationNight` derives `contractReviewVerdict` from the resolved draw and stores it (`consultation.ts:708-710`). |
| Effective | **Fail (coverage)** | `contractReviewBlock` returns `CONTRACT_REVIEW_REQUIRED`/`CONSULT_STALE` with `enablingTool:'manage_consultation'` in four handlers, but `sell_spot` and `settle_elevator` never call it (F111-04). |
| Observable and recoverable | Pass | The block result carries `reason` + `enablingTool`; stale advice names rebooking; `consultationAlerts` publishes the expiry day. |
| Settled and durable | Pass | The verdict is persisted on the record; no separate ledger effect on a blocked sale. |
| Repeatable and economical | Pass | `contractReviewFor` picks the latest resolved contract consult; a stale verdict is recomputed from the clock each call, and rebooking creates a fresh record. |

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Verdict derivation | `status.requests[].contractReview` | `manage_consultation`, order 92.6, phase `M/A/E` | `contractReviewVerdict(confidence, suggestion)`: `seek_second_opinion` or confidence<0.6 → `blocked`; <0.75 → `downgraded`; else `clear` | stored on the resolved record | Night `advanceConsultationNight` (`finance-system.ts:184`) | `contractReview` validated against `CONTRACT_REVIEW_IDS` (`invariants-extra.ts:1626-1629`) | status + alert | n/a | `engine/consultation.ts:117-135, 708-710` | source-verified |
| Gate helper | internal `contractReviewBlock(state)` | not a tool; called from sale handlers | `contractReviewFor` selects latest resolved contract consult; stale → `CONSULT_STALE`, `blocked` → `CONTRACT_REVIEW_REQUIRED`, both with `enablingTool:'manage_consultation'` | none | n/a | reads persisted record + clock via `consultationIsFresh` | reason names the consult id and rebooking | n/a | `engine/consultation.ts:1321-1377` | source-verified |
| `sell_product` | `sell_product`, order 52, domain `markets` | `marketsToolEntries` | calls `contractReviewBlock(state)` before pricing/residue; returns `reviewBlock.code` with reason + enabling tool | none on block | n/a | n/a | block result | no cash on block | `tools/registry/markets.ts:912, 1034` | source-verified |
| `sell_forage` | `sell_forage`, order 51.9, `M/A/E` | `marketsToolEntries` | calls `contractReviewBlock` after lien/food-safety gates, before cash | none on block | n/a | n/a | block result | no cash on block | `tools/registry/markets.ts:698-775` | source-verified |
| `sell_direct` | `sell_direct`, order 78, domain `markets`, phase `M/A/E` (`market-channels.ts:463-469`) | `marketChannelsToolEntries` | calls `contractReviewBlock` after buyer-standing gate, before pricing | none on block | n/a | n/a | block result | no cash on block | `tools/registry/market-channels.ts:466, 490-514` | source-verified |
| Finished-good sale | internal `sellFinishedGoodLot` | reached by the product outlet | calls `contractReviewBlock` after standing gate, before lot lookup | none on block | n/a | n/a | block result | no cash on block | `tools/registry/markets.ts:154-179` | source-verified |
| `sell_spot` | `sell_spot`, order 22, phase **E** | `sellSpotToolEntries` | checks crop unit, advice signal, standing, lien, caller price — **no `contractReviewBlock` import or call** | sale posts cash/ledger even when a review is blocked/stale | n/a | n/a | no review alert in the block path | cash moves; bypasses the gate | `tools/registry/markets-tool-sell-spot.ts:1-82 (imports), 124-260+`; absence confirmed by grep | source-verified |
| `settle_elevator` | `settle_elevator`, order 54, `M/A/E` | `logisticsToolEntries` | checks replay key, lot saleability, lien, location, grade, standing, drying/shrink — **no `contractReviewBlock` import or call** | sale posts cash/ledger even when a review is blocked/stale | n/a | n/a | no review alert in the block path | cash moves; bypasses the gate | `tools/registry/logistics.ts:1403-1769`; absence confirmed by grep | source-verified |

## Trace details

1. **The helper is sound.** `contractReviewFor` (`consultation.ts:1321-1347`) sorts resolved
   `topic==='contract'` records by arrival, derives `verdict` from the stored field or
   `contractReviewVerdict`, and computes `stale` with `consultationIsFresh` against `state.clock`.
   `contractReviewBlock` (`:1355-1377`) maps stale → `CONSULT_STALE` and blocked →
   `CONTRACT_REVIEW_REQUIRED`, each with `enablingTool:'manage_consultation'`.
2. **Absent advice is neutral by design.** `contractReviewBlock` returns `null` when no resolved
   contract consult exists (`consultation.ts:1361`), matching the design note that absent advice
   is neutral. The strategy's "route through a contract-review gate" therefore only fires after
   the agent has deliberately bought a lawyer consult; this is a product decision, not a finding.
3. **Coverage is the defect.** Grep over `src/farmbench` finds `contractReviewBlock` only in
   `engine/consultation.ts` (definition), `tools/registry/markets.ts` (finished-good helper,
   `sell_forage`, `sell_product`) and `tools/registry/market-channels.ts` (`sell_direct`).
   `markets-tool-sell-spot.ts` and `logistics.ts` contain no reference. `sell_spot` applies
   buyer-standing, lien, caller-price and advice-signal gates before cash; `settle_elevator`
   applies replay, saleability, lien, location, grade, standing and drying gates before cash — but
   neither consults the paid review.
4. **Consequence.** An adverse (`blocked`) verdict or a stale review still permits a spot or
   elevator sale. Since the strategy's whole point is to clear sales through contract review, the
   two most liquid outlets are precisely where the gate is missing. The four covered handlers show
   the intended integration shape (return `reviewBlock.code` + `reason` + `enablingTool` before any
   ledger write), so the fix is coverage, not new engine logic.
5. **No NAV effect on a block.** A blocked sale posts nothing; NAV (`scoring.ts:1032`) sees no
   consultation bucket — the only monetary effect of advice is the booking fee already in cash.

## Findings

- **F111-04 (Medium):** `contractReviewBlock` missing from `sell_spot` and `settle_elevator`.

## Not established

- Which of the two outlets an actual agent prefers; no run was executed.
- Whether the four covered handlers are reached in a given season; static reachability only.
