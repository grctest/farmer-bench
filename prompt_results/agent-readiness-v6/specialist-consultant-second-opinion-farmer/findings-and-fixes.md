# Findings and fixes

Ranked. Evidence classes: source-verified, committed-artifact, runtime-probed, historical.

## F111-01 - Medium - source-verified

**File/symbol:** [[src/farmbench/engine/consultation.ts#resolveSecondOpinion]] and its registry handler (`tools/registry/consultation.ts:277-302`).

**Why:** The two-reply reconciliation branch (`consultation.ts:1031-1069`) requires a `secondId`, but the only live caller omits it (`consultation.ts:279-284`), so the tool always takes the single-source `extension_bulletin` branch (`1070-1092`). The function is also gated to agronomist/crop **and** nutritionist/nutrition (`1019-1028`), not just agronomist/crop as the note claims. A "second opinion" is really a free extra opinion from a fixed source, not a reconciliation of the two paid replies the persona buys.

**Exact fix:** Add `secondId`/`secondConsultationId` to `manage_consultation`'s input schema and pass it through at `consultation.ts:279-284`; require it (or add a distinct `reconcile` action) so the two-reply branch is the public path. Keep the single-source branch as an explicit fallback with its own action name.

**Positive regression:** Buying two crop consults and resolving with the second id sets `secondOpinion.reconciled === true`, `sourceIds` contains both, and `cleared` depends on both replies. **Negative regression:** One paid reply cannot be cleared as a "second opinion"; a caller-supplied confidence or suggestion is ignored.

**Re-verified:** `resolveSecondOpinion` (`consultation.ts:1007-1103`) still has the two-reply branch at `1031-1069` and the agronomist/crop-or-nutritionist/nutrition gate at `1019-1028`; the only registry caller (`tools/registry/consultation.ts:277-302`) still omits `secondId` at `:279-284` (source-verified). Confirmed.
**Fix assessment:** Valid as written. Improvement: also return `secondOpinion.sourceIds` and `confidence` in the handler's `OK` payload (today it returns only `cleared`, `:285-296`), so the agent can verify the reconciliation it paid for.

## F111-02 - Medium - source-verified

**File/symbol:** [[src/farmbench/engine/consultation.ts#contractReviewFor]] consumed by [[src/farmbench/engine/consultation.ts#contractReviewBlock]] at `tools/registry/markets.ts:168,706,940` and `tools/registry/market-channels.ts:448`.

**Why:** The gate is global. `contractReviewFor` selects the latest contract-topic reply regardless of which contract, channel or lot is being sold, and every sale path applies it. A `blocked` verdict from one negotiation therefore blocks unrelated spot grain sales, dairy deliveries and direct-channel sales until it is rebooked or expires (90 days).

**Exact fix:** Carry a contract/channel/lot scope on the consultation (or match by topic target) and have `contractReviewBlock(state, scope)` return a block only for the scoped sale; unscoped sales should at most be warned. Alternatively restrict the gate to contracted (not spot) sales.

**Positive regression:** A blocked review of contract A blocks only A; a spot sale still settles. **Negative regression:** A stale or blocked review still blocks the sale it actually reviewed.

**Re-verified:** `contractReviewFor` (`consultation.ts:1250-1276`) still selects the latest contract-topic reply with no contract/channel/lot scope; `contractReviewBlock` (`:1284-1306`) is still consumed globally at `markets.ts:168,706,940` and `market-channels.ts:448`; `STALE_ADVICE_DAYS = 90` (`:105`) and the expiry is stamped at booking (`:435-450`) (source-verified). Confirmed.
**Fix assessment:** Valid, but needs improvement: a scope needs to exist on the consultation record first (booking accepts no contract id today), so the fix spans the schema, `requestConsultation` and every consumer. Do not restrict the gate to contracted sales only without keeping the stale-review block for the review that was actually bought.

## F111-03 - Low - source-verified

**File/symbol:** [[src/farmbench/engine/consultation.ts#unionRepLabourBlock]] (`1222-1247`).

**Why:** Absent union advice is treated as neutral (`advice === undefined -> null`), so wage setting proceeds with no union gate at all. The persona "routes decisions through union-advice gates", but the gate is opt-in: the agent can set wages first and never consult.

**Exact fix:** If the intent is a gate, require a fresh labour reply before `set_wages` (return `ADVICE_REQUIRED` with `enablingTool: consult_union_rep`); keep neutral only for runs with no labour at all. Alternatively document explicitly that the gate is advisory-until-consulted.

**Positive regression:** With no union advice and employed workers, wage setting is blocked with a rebooking tool. **Negative regression:** A fresh, confident union reply permits wage setting; no labour means no block.

**Re-verified:** `unionRepLabourBlock` (`consultation.ts:1222-1247`) still returns `null` when `unionRepLabourAdvice` is undefined (`:1228-1229`), while stale and low-confidence replies do block (source-verified). Confirmed.
**Fix assessment:** Valid as a product decision. It is a deliberate "opt-in" gate, so if the team intends it advisory-until-consulted, the documentation fix is the correct one; do not add a hard block for runs with no employed labour.

## Enhancement pass summary

| ID | Severity | Disposition |
| --- | --- | --- |
| F111-01 | Medium | Confirmed -- registry caller still omits `secondId` (`tools/registry/consultation.ts:279-284`). |
| F111-02 | Medium | Confirmed -- unscoped global contract gate (`consultation.ts:1250-1306`; `markets.ts:168,706,940`; `market-channels.ts:448`). |
| F111-03 | Low | Confirmed -- absent union advice is neutral (`consultation.ts:1228-1229`). |

Counts: confirmed 3, corrected 0, invalidated 0, new 0. No finding was superseded. Runtime remains not re-probed.
