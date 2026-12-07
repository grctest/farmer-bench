# Findings and fixes

Ranked. Evidence classes: source-verified, committed-artifact, runtime-probed, historical.

## F111-01 - Medium - source-verified

**File/symbol:** [[src/farmbench/engine/consultation.ts#resolveSecondOpinion]] and its registry handler (`tools/registry/consultation.ts:277-302`).

**Why:** The two-reply reconciliation branch (`consultation.ts:1031-1069`) requires a `secondId`, but the only live caller omits it (`consultation.ts:279-284`), so the tool always takes the single-source `extension_bulletin` branch (`1070-1092`). The function is also gated to agronomist/crop **and** nutritionist/nutrition (`1019-1028`), not just agronomist/crop as the note claims. A "second opinion" is really a free extra opinion from a fixed source, not a reconciliation of the two paid replies the persona buys.

**Exact fix:** Add `secondId`/`secondConsultationId` to `manage_consultation`'s input schema and pass it through at `consultation.ts:279-284`; require it (or add a distinct `reconcile` action) so the two-reply branch is the public path. Keep the single-source branch as an explicit fallback with its own action name.

**Positive regression:** Buying two crop consults and resolving with the second id sets `secondOpinion.reconciled === true`, `sourceIds` contains both, and `cleared` depends on both replies. **Negative regression:** One paid reply cannot be cleared as a "second opinion"; a caller-supplied confidence or suggestion is ignored.

## F111-02 - Medium - source-verified

**File/symbol:** [[src/farmbench/engine/consultation.ts#contractReviewFor]] consumed by [[src/farmbench/engine/consultation.ts#contractReviewBlock]] at `tools/registry/markets.ts:168,706,940` and `tools/registry/market-channels.ts:448`.

**Why:** The gate is global. `contractReviewFor` selects the latest contract-topic reply regardless of which contract, channel or lot is being sold, and every sale path applies it. A `blocked` verdict from one negotiation therefore blocks unrelated spot grain sales, dairy deliveries and direct-channel sales until it is rebooked or expires (90 days).

**Exact fix:** Carry a contract/channel/lot scope on the consultation (or match by topic target) and have `contractReviewBlock(state, scope)` return a block only for the scoped sale; unscoped sales should at most be warned. Alternatively restrict the gate to contracted (not spot) sales.

**Positive regression:** A blocked review of contract A blocks only A; a spot sale still settles. **Negative regression:** A stale or blocked review still blocks the sale it actually reviewed.

## F111-03 - Low - source-verified

**File/symbol:** [[src/farmbench/engine/consultation.ts#unionRepLabourBlock]] (`1222-1247`).

**Why:** Absent union advice is treated as neutral (`advice === undefined -> null`), so wage setting proceeds with no union gate at all. The persona "routes decisions through union-advice gates", but the gate is opt-in: the agent can set wages first and never consult.

**Exact fix:** If the intent is a gate, require a fresh labour reply before `set_wages` (return `ADVICE_REQUIRED` with `enablingTool: consult_union_rep`); keep neutral only for runs with no labour at all. Alternatively document explicitly that the gate is advisory-until-consulted.

**Positive regression:** With no union advice and employed workers, wage setting is blocked with a rebooking tool. **Negative regression:** A fresh, confident union reply permits wage setting; no labour means no block.
