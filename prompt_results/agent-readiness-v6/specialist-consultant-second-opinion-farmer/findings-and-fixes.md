# Findings and fixes — specialist-consultant second-opinion farmer

All findings are **source-verified** against current `src/farmbench`; no test or dispatcher probe
was run. Severity: Critical / High / Medium / Low. Each finding carries the exact file/symbol fix
and one positive and one negative regression scenario.

## Finding summary

| ID | Severity | Status | Symbol owner |
| --- | --- | --- | --- |
| F111-01 | Medium | Still open (narrowed) | `src/farmbench/engine/consultation.ts#resolveSecondOpinion` (no-`secondId` branch) |
| F111-04 | Medium | Still open | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` and `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (`settle_elevator`) |
| F111-05 | Low | New | `src/farmbench/engine/consultation.ts#unionRepLabourBlock` |

---

## F111-01 — Medium: free extension bulletin clears a conflict hold without a second paid reply

**Severity:** Medium. **Status:** still open, narrowed from the prior audit. **Evidence class:**
source-verified (source-derived arithmetic proves the bypass; no runtime probe).

### What current source does

`resolveSecondOpinion` (`src/farmbench/engine/consultation.ts:1084-1177`) has two branches:

- **With a different `secondId`** (`:1105-1143`) it reads two persisted consultation records,
  requires both resolved, same topic and both actionable (`suggestion !== 'seek_second_opinion'`,
  confidence ≥ 0.6), takes `confidence = min(...)`, and writes `sourceIds:[id,secondId]`,
  `reconciled:true`, `cleared` = both actionable. This is the intended two-paid-reply path.
- **Without `secondId`** (`:1144-1166`) it calls `adviceSource('extension_bulletin')` and derives
  `confidence = clamp(0.78 − 0.02 + (draw − 0.5) × 0.1, 0.3, 1)`, then
  `cleared = !source.sellsRecommendation && confidence >= 0.6`.

`extension_bulletin` is a published **cost-0** advice source (`info-network.ts:63-71`) with
`sellsRecommendation: false`. The raw draw lies in **[0.71, 0.81]** for every uniform value, so
after the 0.3..1 clamp and 3-decimal rounding `confidence >= 0.6` **always** holds and `cleared` is
**always true**. The tool returns `data.costCents: 0` (`:1175`) and posts no fee. Downstream
consumers `applyNutritionistAdvice` (`consultation.ts:877-889`) and the crop spray gate
(`tools/registry/field-work-resistance.ts:234-254`) both unlock on `secondOpinion.cleared === true`,
so a single paid reply plus a free seeded draw clears a hold that the design says needs a second
paid opinion. The alert does disclose `sourceIds:['extension_bulletin']` and `reconciled:false`
(`consultation.ts:1450-1461`), but no gate checks provenance.

The old finding also said the tool was gated to agronomist/crop and nutritionist/nutrition. Current
`SECOND_OPINION_TOPICS` (`:1068-1077`) covers all six specialists, so that half is **resolved** and
is not part of the open finding.

### Exact fix

In `src/farmbench/engine/consultation.ts#resolveSecondOpinion`, remove the no-`secondId` free bulletin
branch (`:1144-1166`), or require a paid second consultation there:

1. Make `secondId` load-bearing: if omitted, return
   `{ ok:false, code:'SECOND_OPINION_REQUIRED', data:{ id, enablingTool:'manage_consultation action=request' } }`
   before any write — the caller must book a second paid reply of the same topic.
2. Delete the `adviceSource('extension_bulletin')` draw and the `sourceId` fallback; set
   `sourceIds:[id, secondId]` unconditionally so observation can never show a free source as a
   reconciliation.
3. Keep the `reconciled:true` and min-confidence composition from the existing two-reply branch
   unchanged; keep the existing one-shot precondition (`:1099`).
4. In `src/farmbench/tools/registry/consultation.ts#manage_consultation`, add `secondId` to the
   `resolve_second_opinion` required-argument branch of the input `allOf` so the provider schema
   cannot express a source-less call.

### Regression scenarios

- **Positive:** book agronomist/crop brief that resolves to `seek_second_opinion`; book a second
  agronomist/crop consult that resolves actionable at confidence ≥ 0.6; call
  `resolve_second_opinion` with both ids; assert `cleared === true`, `reconciled === true`,
  `sourceIds === [id1,id2]`, confidence == min(pair), and the crop spray hold lifts.
- **Negative:** with only one resolved conflicted reply, call `resolve_second_opinion` **without**
  `secondId`; assert `SECOND_OPINION_REQUIRED`, no `secondOpinion` written, `costCents` unchanged,
  and the spray/ration gate still blocks. Also assert a `secondId` from a different topic, an
  unresolved second, or a second whose suggestion is `seek_second_opinion` is rejected.

---

## F111-04 — Medium: `contractReviewBlock` missing from `sell_spot` and `settle_elevator`

**Severity:** Medium. **Status:** still open. **Evidence class:** source-verified (absence confirmed
by grep over `src/farmbench` plus full reads of both handlers).

### What current source does

`contractReviewBlock` (`src/farmbench/engine/consultation.ts:1355-1377`) is a sound helper: it maps
a stale resolved `contract` review to `CONSULT_STALE` and a `blocked` verdict to
`CONTRACT_REVIEW_REQUIRED`, each with `enablingTool:'manage_consultation'`. It is called in four
live handlers: `sellFinishedGoodLot` (`tools/registry/markets.ts:178`), `sell_forage`
(`markets.ts:775`), `sell_product` (`markets.ts:1034`) and `sell_direct`
(`tools/registry/market-channels.ts:502`). It is **not imported or called** in:

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` — `sell_spot`
  (order 22, phase E, `:124-260+`); its imports (`:1-82`) contain no consultation module, and it
  runs standing/lien/price/advice-signal gates before cash.
- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` — `settle_elevator`
  (order 54, `:1403-1769`); it runs replay/saleability/lien/location/grade/standing/drying gates
  before cash.

Therefore a `blocked` or stale paid contract review does not hold the two most liquid grain
outlets. Absent advice is neutral by design, so the gap is specifically that an *existing adverse
or stale* review is ignored.

### Exact fix

1. In `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, import `contractReviewBlock` from
   `../../engine/consultation.ts` and, inside `sellSpotToolEntries` `invoke`, after the buyer-standing
   and lien gates (around `:217-248`) and before `adviceSaleDecision`/cash movement, add:
   ```ts
   const reviewBlock = contractReviewBlock(state);
   if (reviewBlock !== null) {
     return { state, code: reviewBlock.code, data: { crop, enablingTool: reviewBlock.enablingTool, reason: reviewBlock.reason } };
   }
   ```
2. In `src/farmbench/tools/registry/logistics.ts`, import `contractReviewBlock` and add the same
   guard in `settle_elevator` `invoke` after the lien check (`:1484-1495`) and before pricing /
   `postLedgerEntry`, returning `data:{ lotId, enablingTool, reason }`.
3. Mirror the four covered handlers' shape exactly (return `reviewBlock.code`, pass
   `reviewBlock.reason` and `reviewBlock.enablingTool`, no state mutation on block) so enabling-tool
   integrity and result-code registration stay consistent. Do **not** move the gate into an engine
   helper that only some outlets call — the four existing call sites show the intended pattern.

### Regression scenarios

- **Positive:** book a lawyer/contract consult whose draw yields `blocked` (confidence < 0.6 or
  `seek_second_opinion`); attempt `sell_spot` on a valid bushel lot and `settle_elevator` on a
  hauled lot; assert both return `CONTRACT_REVIEW_REQUIRED` with `enablingTool==='manage_consultation'`,
  no ledger entry, no inventory change, and that rebooking a fresh `clear` review lets both sales
  settle.
- **Negative:** with no consult, both sales still settle (absent advice is neutral); with a `clear`
  review both settle; with a review past its 90-day expiry both return `CONSULT_STALE` and name
  rebooking. Confirm the four already-covered handlers are unaffected.

---

## F111-05 — Low: payroll half of the cross-domain second-opinion loop cannot be reconciled

**Severity:** Low. **Status:** new. **Evidence class:** source-verified.

### What current source does

`consultEnablingTool` (`src/farmbench/engine/consultation.ts:1186-1199`) advertises
`manage_consultation action=resolve_second_opinion` for a `seek_second_opinion` reply on any topic,
including `labour`. But `unionRepLabourBlock` (`:1293-1318`) decides only from `advice.stale`,
`advice.suggestion === 'seek_second_opinion'` and `advice.confidence < 0.6`; `unionRepLabourAdvice`
(`:1247-1284`) exposes no `secondOpinion` field. `resolveSecondOpinion` writes `secondOpinion.cleared`
but does not change `suggestion` or `confidence` (`:1167-1176`). Consequently a union-rep reply that
is held for verification stays blocked after a successful two-paid-reply reconciliation; the only
working cure is rebooking. By contrast the crop spray gate (`field-work-resistance.ts:241`) and
`applyNutritionistAdvice` (`consultation.ts:877-889`) do honour `secondOpinion.cleared`. The design
doc says union advice blocks "until rebooked", so this may be intentional; the defect is the
contradictory enabling hint and the cross-domain inconsistency, not a money bug.

### Exact fix

Pick one authority and make hint and gate agree:

- Preferred (supports this persona): extend `unionRepLabourAdvice` to carry the latest record's
  `secondOpinion?.cleared === true` as `reconciled: boolean`, and change `unionRepLabourBlock` to
  treat `reconciled === true` as satisfying the verification hold:
  `if (!advice.reconciled && (advice.suggestion === 'seek_second_opinion' || advice.confidence < 0.6)) return BELOW_ACTION_THRESHOLD`.
  Keep the stale check first so a stale reconciled reply still returns `ADVICE_EXPIRED`.
- Alternatively (if rebooking is the intended single cure): in `consultEnablingTool`, special-case
  `request.topic === 'labour'` to return `'manage_consultation action=request'` for
  `seek_second_opinion`, so the agent is not sent to a tool that cannot clear the block.

### Regression scenarios

- **Positive:** a low-confidence union-rep reply is reconciled from two paid labour consults; with
  the preferred fix, `pay_payroll` proceeds and posts wages once. Or, with the alternative fix, the
  advice card names `manage_consultation action=request` and a rebooked fresh reply unlocks payroll.
- **Negative:** a stale labour reply still returns `ADVICE_EXPIRED` even if a prior reconciliation
  exists; an unreconciled `seek_second_opinion` reply still returns `BELOW_ACTION_THRESHOLD`; and a
  resolved reply from a different topic cannot satisfy the labour gate.

---

## Resolved since prior audit

These items were named as resolved in the task prompt and were re-checked against current source;
they are **not** reported as open:

| Prior item | Current-source verification | Verdict |
| --- | --- | --- |
| Single consultation registry entry with action/alias schemas | `consultationToolEntries` has one canonical `manage_consultation` entry with an action/verb switch (`tools/registry/consultation.ts:59-357`); `consultationAliasToolEntries` (`:415-444`) shares its schema; `consult_union_rep` is the only other entry. | Resolved |
| F111-02 — `providerVisibleTools` includes alias entries | `providerVisibleTools()` returns `[...TOOL_REGISTRY, ...ALIAS_TOOL_ENTRIES]` (`tools/registry.ts:968-970`); `ALIAS_TOOL_ENTRIES` includes `consultationAliasToolEntries` (`:947-955`); `availableToolsForState` re-adds admitted aliases (`:1082-1087`); `exportToolSchemas` maps the same visible set (`:1171`). | Resolved |
| `contractReviewBlock` consumed in a live sale handler | Called from `sell_product`, `sell_forage`, `sell_direct` and the finished-good path (`markets.ts:178,775,1034`; `market-channels.ts:502`). | Resolved for those handlers; **F111-04 remains for `sell_spot`/`settle_elevator`** |
| `unionRepLabourBlock` consumed in a live payroll handler | Imported and called in `pay_payroll` (`tools/registry/labor-payroll.ts:2,51`). | Resolved (gate consumption); F111-05 concerns its recovery semantics only |
| Caller-forged fee/reply rejected | Closed `inputSchema` with no fee/confidence/suggestion property (`tools/registry/consultation.ts:67-86`); `validationInputSchema = aliasExpandedSchema(inputSchema)` (`tools/registry.ts:873`); `requestConsultation` has no fee parameter and derives fee from `SPECIALISTS` (`consultation.ts:367-374,463-474`). | Resolved |
| Per-specialist caps + brief grading live | `MAX_CONSULTS_PER_SPECIALIST=6`, `MIN_BRIEF_CHARS=12`, `MAX_CONSULTATIONS=24` (`consultation.ts:97-109`); enforced in `requestConsultation` (`:412-462,497`) and `assertConsultationState` (`invariants-extra.ts:1565-1648`). | Resolved |
| F111-01 first half — topic gate widened | `SECOND_OPINION_TOPICS` covers all six specialists (`consultation.ts:1068-1077`). | Resolved; the free-bulletin half remains as F111-01 above |
| New symbols `ConsultDeliverableKind`, `REPUTATION_TRUSTED_MIN_SCORE` | `ConsultDeliverableKind` (`consultation.ts:195-198`) drives `ConsultationDeliverable.kind` checked by the invariant (`:1616-1625`); `REPUTATION_TRUSTED_MIN_SCORE=85` (`reputation.ts:90`) is live in `reputationBand` (`:93-100`), which feeds the vet fee/confidence standing path. | Present and live |
