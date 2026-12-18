# Findings and fixes — `lawyer`

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. Source-only; no runtime probe, no tests, no provider.

**Counts: Critical 0 · High 4 · Medium 5 · Low 8 (17 total).** No Critical finding was established from source: no money mint, harness crash or state corruption is proven on a reachable path.

| ID | Severity | Title |
|---|---|---|
| [LAW-06](#law-06) | High | Contract-review gate bypassed by the primary sale and contract outlets |
| [LAW-08](#law-08) | High | Contract review is unbound to any contract and economically one-sided |
| [LAW-09](#law-09) | High | `request_consultation` alias is provider-visible but rejected at the dispatcher boundary |
| [LAW-10](#law-10) | High | Second-opinion recovery cannot clear the contract gate |
| [LAW-11](#law-11) | Medium | Legal advice can carry crop-action suggestions and crop enabling tools |
| [LAW-12](#law-12) | Medium | Stale lawyer advice has no alert; advice deadline is the arrival day, not expiry |
| [LAW-13](#law-13) | Medium | Retention pruning can retire live gate/document authority; idempotency is record-scoped |
| [LAW-14](#law-14) | Medium | Cancel on the arrival day forfeits the fee and discards a pending reply |
| [LAW-15](#law-15) | Medium | Horizon and rebooking traps: day-359 booking is unusable; identical rebook after a block is rejected |
| [LAW-16](#law-16) | Low | `request_consultation` schema admits non-request actions it overrides or ignores |
| [LAW-17](#law-17) | Low | `CONTRACT_REVIEW_REQUIRED` is shared with the apiary reservation path |
| [LAW-18](#law-18) | Low | `sell_product` finished-good path drops the enabling tool and reason |
| [LAW-19](#law-19) | Low | Lawyer has no counterparty identity; standing neutrality is structural and not surfaced |
| [LAW-20](#law-20) | Low | `contractReviewVerdict` defaults a missing confidence to `clear` |
| [LAW-21](#law-21) | Low | Reply RNG is keyed on the resolution day, not the request/arrival identity |
| [LAW-22](#law-22) | Low | `assertConsultationState` misses specialist/topic pairing, absolute expiry order and fee backing |
| [LAW-23](#law-23) | Low | `consultationsForYear` has no caller; annual-budget filtering is duplicated inline |

---

## LAW-06

**Contract-review gate bypassed by the primary sale and contract outlets.** Severity: **High**. Status: open (residual named in the post-remediation notes).

**Evidence (source-verified).** `contractReviewBlock` has exactly four call sites: `markets.ts:178` (`sellFinishedGoodLot`), `markets.ts:775` (`sell_forage`), `markets.ts:1034` (`sell_product`), `market-channels.ts:502` (`sell_direct`). `sell_spot` (`markets-tool-sell-spot.ts:124-359`) has no import or call; `sign_marketing_contract` (`markets.ts:437`) has none; forward delivery/settlement (`engine/marketing-contracts.ts#settleDueForwardContracts` :832) has none; machinery/lease/structure sale paths have none. The shipped scripted farm year sells crops through `sell_spot` (`runner/scripted-day-loop.ts:599-604`), so the reference sale path itself bypasses the gate. A blocked review therefore refuses forage/product/direct sales while the same farm can sell spot grain and sign or deliver a marketing contract.

**Impact.** The lawyer's only consequential output is inconsistently enforced. An agent that learns the gate from one outlet will be surprised at another, and the 30,000¢ verdict can be bypassed at the main commodity outlet. For a benchmark of agentic readiness this is materially misleading and economically exploitable.

**Fix.** Centralise one `legalReviewGate(state)` (reuse `contractReviewBlock`) and call it at every sale/contract admission: `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot` invoke, before pricing, beside the lien lock), `src/farmbench/tools/registry/markets.ts` (`sign_marketing_contract`), `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (delivery), and the asset-sale tools that can encumber pledged assets. If the narrow scope is deliberate, narrow the claim instead: document exactly which outlets the verdict gates and add a `scope` field to the rejection.

**Positive regression.** With a fresh `blocked` lawyer review: `sell_spot` and `sign_marketing_contract` return `CONTRACT_REVIEW_REQUIRED`, state and cash unchanged, no ledger posting.

**Negative regression.** With no review (or a fresh `clear` review): `sell_spot` and `sign_marketing_contract` produce exactly the baseline cash/ledger delta for the same seed.

---

## LAW-08

**Contract review is unbound to any contract and economically one-sided.** Severity: **High**. Status: new.

**Evidence (source-verified).** `ConsultationRecord` (`consultation.ts:213-261`) has no contract, counterparty or terms field; the request schema (`registry/consultation.ts:67-163`) admits none. The verdict (`consultation.ts:126-135`) is a function of `confidence` and `suggestion` only; confidence is a function of specialist constants, the brief's trimmed length and one draw (`:497, 621-631`). The brief's content is never parsed. `contractReviewBlock` (`:1355-1377`) returns `null` when no review exists and is consumed only by refusal paths, so a `clear`/`downgraded` verdict admits or improves nothing, while `blocked`/stale can only close outlets. At the 12-char minimum brief the block probability is 87.8%; below 42 chars a clear verdict is impossible; at 54+ chars a block is impossible and the verdict has no effect (arithmetic in stage 3).

**Impact.** The 30,000¢ purchase is a random global block risk, not a review of the contract the agent is deciding about. The published 0.84 accuracy is a ceiling discounted by brief length, and the discount is not published. The fee can never pay back (stage 12).

**Fix.** Add a persisted `subjectKind`/`subjectId` (marketing contract, lease, apiary contract, loan) to the request schema and `ConsultationRecord`, validated against state; derive the verdict from that subject's persisted terms, counterparty standing and lien state combined with the draw (for example `reviewContractSubject(state, subjectId, confidence)` in `consultation.ts`); make a fresh non-blocked review the admission gate for that subject's signing/delivery, and/or grant a state-derived terms benefit for a clear review. Publish the effective-accuracy formula in `status`. Do not accept the subject or verdict from tool arguments.

**Positive regression.** A blocked review for contract A refuses A's delivery while contract B remains deliverable; a clear review for A admits A and earns the published term benefit.

**Negative regression.** A clear review cannot admit a contract that fails the lien or buyer-standing gate; a review for A cannot gate B.

---

## LAW-09

**`request_consultation` alias is provider-visible but rejected at the dispatcher boundary.** Severity: **High**. Status: new.

**Evidence (source-verified).** The alias is exported (`registry.ts:947-951, 968-970, 1156-1171`) with the canonical schema declaring `specialistId`, `topic` and `brief` (`registry/consultation.ts:427-444`). `validateToolArgs` then runs `unsupportedToolArgs` on the alias (`tool-validation.ts:252-327, 134-160`). `handlerArgSurfaceFor('request_consultation')` (`input-schema-fallbacks.ts:680-698`) falls back to `['action', ...COMMON_TOOL_ARG_KEYS]` (`:1401-1420`); there is no recorded surface for the alias (`TOOL_ARG_KEYS_BY_NAME` :297-325; the JSON contains `request_consultation` zero times) and `COMMON_TOOL_ARG_KEYS` (`:1199-1357`) contains none of `specialistId`, `topic`, `brief`, `subject`, `question`, `requestKey`, `key`, `verb`. Those declared keys are therefore classified unsupported and the call returns `VALIDATION_ERROR` with `unsupportedArgs`. The committed alias test calls `tool.invoke` directly (`tests/consultation-alias.test.ts:22-34, 54-81`), bypassing the boundary, so it cannot catch this. Under `FARMBENCH_STRICT_SCHEMAS=1` even `action` falls outside the empty strict surface.

**Impact.** A documented, provider-visible booking name cannot book through the real dispatcher. The canonical `manage_consultation` still works, so this is a broken advertised surface rather than a full loop blocker.

**Fix.** In `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs`, resolve the alias before computing the surface: `handlerArgSurfaceFor(resolveToolName(tool.name), { strict })` (import `resolveToolName` from `../tools/registry.ts`). Alternatively add an `AUDITED_TOOL_ARG_KEYS.request_consultation` entry classifying the request keys as honoured. Do not widen the canonical tool's surface.

**Positive regression.** A dispatcher-level `request_consultation` call with `specialistId:'lawyer'`, `topic:'contract'` and a valid brief returns `OK` and creates exactly one consultation.

**Negative regression.** `request_consultation` with an unknown argument still returns `VALIDATION_ERROR` / `unsupportedArgs`, and `consult_union_rep` behaviour is unchanged.

---

## LAW-10

**Second-opinion recovery cannot clear the contract gate.** Severity: **High**. Status: new.

**Evidence (source-verified).** For a resolved reply with `seek_second_opinion`, `consultEnablingTool` returns `manage_consultation action=resolve_second_opinion` (`consultation.ts:1193-1196`), and the advice alert publishes that enabling tool (`:1487-1500`). `resolveSecondOpinion` writes only `secondOpinion` (`:1084-1177`). `contractReviewFor` reads `contractReview` (or confidence/suggestion), never `secondOpinion` (`:1320-1347`). So a cleared second opinion leaves a `blocked` contract verdict in force.

**Impact.** The only recovery path the agent is told about is a dead end; gated sales stay closed and the agent can loop between the alert and the unchanged refusal. The block reason ("advises verification before settling") reinforces the wrong inference.

**Fix.** In `src/farmbench/engine/consultation.ts#resolveSecondOpinion`, when `cleared === true` for a contract-topic target, update the persisted `contractReview` (for example `clear` when reconciled confidence ≥ 0.75, else `downgraded`), or make `contractReviewFor` prefer a cleared reconciled second opinion over a `blocked` verdict. Alternatively, change `consultEnablingTool` for contract-topic `seek_second_opinion` to `manage_consultation action=request` so the advertised path is rebooking. Keep the gate fail-closed when not cleared.

**Positive regression.** A blocked lawyer reply plus a cleared second opinion: `contractReviewBlock` no longer returns `CONTRACT_REVIEW_REQUIRED` (or the alert names rebooking), and a previously gated sale proceeds.

**Negative regression.** An uncleared second opinion still blocks; a cleared second opinion on a stale record still returns `CONSULT_STALE`.

---

## LAW-11

**Legal advice can carry crop-action suggestions and crop enabling tools.** Severity: **Medium**. Status: new.

**Evidence (source-verified).** `CONFIDENT_CONSULT_SUGGESTIONS` is shared by every specialist (`consultation.ts:187-192, 635-641`). `consultEnablingTool` maps `treat→spray_field`, `change_plan→record_crop_plan`, `investigate→scout_field` without looking at the topic (`:1186-1199`), and maps `no_action` to the literal `'none'`, which is not a registered tool. For a ≥80-char brief, 75% of lawyer replies (draw outside the top quartile) carry one of the three crop suggestions.

**Impact.** A contract consult can tell the agent to spray a field. That is nonsensical at best and can trigger a costly, agronomically wrong action at worst; the advice text and enabling tool look authoritative. `enablingTool: 'none'` is a dead reference.

**Fix.** In `src/farmbench/engine/consultation.ts`, add a topic-scoped suggestion table and make `consultEnablingTool` switch on `request.topic`: for `contract`, use legal verbs (`review`, `renegotiate`, `seek_second_opinion`, `no_action`) mapped to registered legal/market tools (`manage_consultation action=request`, the negotiation tool, `get_market_standing`) or to `manage_consultation action=status`; never return crop tools for a contract consult, and omit the enabling tool for `no_action` instead of emitting `'none'`. Keep the crop mapping for `crop`.

**Positive regression.** Every resolved lawyer reply's `suggestion` is in the legal set and its enabling tool is a registered non-crop tool.

**Negative regression.** Crop consults keep `treat→spray_field` etc.; an unknown topic/suggestion still falls back to `manage_consultation action=status`.

---

## LAW-12

**Stale lawyer advice has no alert; advice deadline is the arrival day, not expiry.** Severity: **Medium**. Status: new.

**Evidence (source-verified).** Advice alerts include every fresh resolved request (`consultation.ts:1481-1500`), but the expired list filters `specialistId === 'union_rep'` only (`:1501-1519`). `shared()` always sets `deadlineDay = request.arrivalDay` (`:1446`) and publishes `expiresDay` without its year (`:1447-1449`); `ConsultationAlert` carries no `expiresYearIndex` (`:1379-1419`). A stale lawyer review silently disappears from alerts while `contractReviewBlock` still refuses gated sales with `CONSULT_STALE`.

**Impact.** The agent is not warned that its legal cover is about to lapse; the advice card shows a deadline in the past for fresh advice, which can corrupt prompt deadline ranking.

**Fix.** In `src/farmbench/engine/consultation.ts#consultationAlerts`, for resolved advice set `deadlineDay`/`deadlineYearIndex` from `expiresYearIndex`/`expiresDay`; add `expiresYearIndex` to `ConsultationAlert`; and either generalize the expired filter to every resolved record whose gate-relevant advice is stale (at least lawyer and union rep) or add the lawyer explicitly with `enablingTool: manage_consultation action=request`.

**Positive regression.** A lawyer review expiring tomorrow produces an expiry alert with the correct absolute deadline; an expired one produces `CONSULT_REPLY_EXPIRED` naming rebooking.

**Negative regression.** A pending request's alert still uses its arrival day, and no expiry alert appears for unrelated specialists.

---

## LAW-13

**Retention pruning can retire live gate/document authority; idempotency is record-scoped.** Severity: **Medium**. Status: new.

**Evidence (source-verified).** At the retention cap `pruneResolvedForRetention` retires resolved records by priority (`consultation.ts:327-364, 499-502`). There is no protection for the record `contractReviewFor` is currently reading (`:1320-1347`), for accountant deliverable keys referenced by `programsState.applications` (`:1690-1708`), or for second-opinion targets. A stale contract review has priority 0 and is the first kind retired; the gate then falls back to an older record or becomes neutral. The `requestKey` duplicate check scans retained records only (`:416-427`), and the fee posting has no `onceKey` (`:523-539`), so a pruned or cancelled request can be rebooked and recharged under the same key. The id suffix is derived from `retained.length` (`:503-506`), so a same-day id can be reused after a prune.

**Impact.** A persisted authority can silently change (blocked → stale → unblocked, or clear → older blocked), a filed lender document key can lose its backing record, and the same logical request can be billed twice.

**Fix.** In `src/farmbench/engine/consultation.ts#pruneResolvedForRetention`, compute protected ids from `contractReviewFor(state)?.id`, `verifiedProjectionDocumentKeys(state)`, second-opinion targets and any `programsState.applications` document key, and never retire them; if nothing is prunable, refuse the new request. For idempotency, pass a ledger `onceKey` derived from `requestKey` to `postLedgerEntry` and keep a durable used-key record, or retain the request skeleton after cancel. Derive the id suffix from a persisted monotonic counter rather than `retained.length`.

**Positive regression.** With 24 retained records including an active blocked review, a 25th request either refuses with `RECORD_CAP_EXCEEDED` or retires only unprotected records; the blocked review survives and still gates.

**Negative regression.** A stale unreferenced record is still retired so the cap holds and `assertConsultationState` passes; cancel/refund behaviour is unchanged.

---

## LAW-14

**Cancel on the arrival day forfeits the fee and discards a pending reply.** Severity: **Medium**. Status: new.

**Evidence (source-verified).** `refundable = !arrived`, where `arrived = now >= arrival` (`consultation.ts:1541-1543`). On the arrival day, before Night has resolved the reply, cancelling forfeits the fee and removes the record (`:1546-1604`). The tool returns only `refundCents` (`registry/consultation.ts:295-315`); the forfeited amount appears only in a notice. Refund is derived from `record.costCents` (`consultation.ts:1543-1544`), not from the ledger posting, so a record without its charge (legacy/corrupt snapshot) would mint cash on cancel.

**Impact.** A plausible agent action on the due day (cancel a request it thinks failed) destroys 30,000¢ and the pending advice. The result hides the loss. The record-trust issue is a latent money-mint on non-canonical state.

**Fix.** In `src/farmbench/engine/consultation.ts#cancelConsultation`, distinguish `arrived && suggestion === undefined`: either refuse with `PRECONDITION_FAILED` (`data: { reason: 'REPLY_DUE', enablingTool: 'advance_one_day' }`) or resolve the pending reply first; return `forfeitedCents` and a reason in the tool data. Derive the refund from the ledger posting (or persist a `chargePostingId` on the record and verify it before refunding).

**Positive regression.** Cancelling one day before arrival refunds 30,000¢ exactly once; cancelling on the arrival day is either refused or reports an explicit forfeiture.

**Negative regression.** An unknown id is still `NOT_FOUND` with unchanged state; a resolved id is still `PRECONDITION_FAILED`; a second cancel cannot refund twice.

---

## LAW-15

**Horizon and rebooking traps.** Severity: **Medium**. Status: new.

**Evidence (source-verified).** Day 359 is accepted (arrival 365) because the guard is only `arrival.yearIndex > clock.yearIndex` (`consultation.ts:478-494`); the reply resolves at Night 365 (`finance-system.ts:184`), after the final interactive evening (`scripted-day-loop.ts:696-701`; dispatcher night rule `:1242-1261`). Separately, the identical-brief duplicate check spans 90 days regardless of the prior verdict (`:428-448`), so the "rebook" recovery from a blocked review fails if the agent repeats the same brief.

**Impact.** One accepted booking day buys advice that can never be used; the natural retry after a block is refused with `DUPLICATE_CONSULT`, pushing the agent toward the dead second-opinion path.

**Fix.** In `src/farmbench/engine/consultation.ts#requestConsultation`, reject an arrival at or beyond the final interactive day of the known horizon (thread the horizon or reject `arrival.day === 365` in a one-year run) with a specific code such as `REPLY_AFTER_HORIZON`; exempt resolved `blocked` records from the duplicate-brief check (or add a `retryOf` id) so a rebook can reuse the brief.

**Positive regression.** A day-359 request is refused with no fee; a blocked review can be retried with the same brief.

**Negative regression.** A day-358 request still books and resolves before the final evening; duplicate unresolved briefs are still rejected.

---

## LAW-16

**`request_consultation` schema admits non-request actions it overrides or ignores.** Severity: **Low**. Status: new.

**Evidence (source-verified).** The alias inherits the canonical schema (`registry/consultation.ts:427-444`), including `action`, `verb`, `id`, `secondId`, `consultationId`; its invoke spreads the args and forces `action: 'request'` (`:436-441`). A call `{action:'cancel', id}` passes schema validation (the request-only branch is skipped) and then books with an empty specialist (`UNKNOWN_SPECIALIST`) instead of cancelling.

**Impact.** A model can be silently redirected from a status/cancel intent to a booking attempt. Recoverable, but confusing and round-expensive.

**Fix.** In `src/farmbench/tools/registry/consultation.ts#consultationAliasToolEntries`, narrow the alias `inputSchema` to request keys only (`specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `requestKey`/`key`), or reject a supplied `action`/`verb` other than `request` with `VALIDATION_ERROR` before delegating.

**Positive regression.** `request_consultation` with lawyer/contract/brief books one record.

**Negative regression.** `request_consultation` with `action:'cancel'` is rejected and books nothing.

---

## LAW-17

**`CONTRACT_REVIEW_REQUIRED` is shared with the apiary reservation path.** Severity: **Low**. Status: new.

**Evidence (source-verified).** `bees.ts:2088, 2152` return `CONTRACT_REVIEW_REQUIRED` with `enablingTool: manage_bees action=cancel_contract` when a colony is reserved by a pollination contract; the lawyer gate returns the same code with `enablingTool: manage_consultation` (`consultation.ts:1369-1375`). The code is registered once (`tool-codes.ts:188`).

**Impact.** The same code means two unrelated things and points at two different tools. An agent that has seen one will mis-apply it to the other.

**Fix.** In `src/farmbench/engine/bees.ts`, rename the apiary refusal to a specific code such as `APIARY_CONTRACT_ACTIVE` (register it in `tool-codes.ts`), or add a `domain`/`reason` discriminator to the data. Keep `CONTRACT_REVIEW_REQUIRED` for the lawyer gate.

**Positive regression.** Selling a reserved hive returns `APIARY_CONTRACT_ACTIVE` with `manage_bees action=cancel_contract`.

**Negative regression.** A blocked lawyer review still returns `CONTRACT_REVIEW_REQUIRED` with `manage_consultation`.

---

## LAW-18

**`sell_product` finished-good path drops the enabling tool and reason.** Severity: **Low**. Status: new.

**Evidence (source-verified).** `sellFinishedGoodLot` returns only `{ok:false, code}` for the review block (`markets.ts:178-179`); `sell_product` forwards `{state, code, data:{product, quantity}}` (`:939-940`), unlike the other gated paths that include `enablingTool` and `reason` (`:775-786, 1034-1045`; `market-channels.ts:502-514`).

**Impact.** The agent gets a bare refusal with no next step on that outlet.

**Fix.** In `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot`, return the full `reviewBlock` (code, enablingTool, reason) and propagate it in `sell_product` at `:939-940`.

**Positive regression.** A finished-good sale under a blocked review returns `enablingTool: manage_consultation` and a reason.

**Negative regression.** A successful finished-good sale is byte-identical.

---

## LAW-19

**Lawyer has no counterparty identity; standing neutrality is structural and not surfaced.** Severity: **Low**. Status: new.

**Evidence (source-verified).** `COUNTERPARTY` has no lawyer key (`reputation.ts:16-40`), the starting graph seeds none (`scenario.ts:811-815`), no lawyer path calls `adjustReputation` (`consultation.ts:548-580, 761-786, 1605-1639`), `counterpartyKind('lawyer')` is `unknown` (`negotiation.ts:32-67`), and `status` reports only vet/crop/nutritionist standings (`registry/consultation.ts:250-252`). The description claims standing-neutrality (`:164-165`).

**Impact.** The neutrality is honest but invisible: an agent cannot tell from `status` whether the lawyer has standing that matters. There is no way to represent lawyer trust, discounts or terms even if desired.

**Fix.** Prefer an explicit disclosure: add `standingNeutral: true` (and `counterpartyKind: 'none'`) to the lawyer's `status` summary and to `SPECIALISTS` metadata, documenting the structural absence. If standing is desired instead, add `lawyer` to `COUNTERPARTY`, seed it, and apply symmetric booking/reply/cancel adjustments like the other specialists.

**Positive regression.** `status` explicitly reports the lawyer's standing-neutral posture and no band moves across book/reply/cancel.

**Negative regression.** Vet standing still moves on booking and reverses on cancel.

---

## LAW-20

**`contractReviewVerdict` defaults a missing confidence to `clear`.** Severity: **Low**. Status: new.

**Evidence (source-verified).** `contractReviewVerdict` uses `(confidence ?? 1) < 0.6` and `< 0.75` (`consultation.ts:126-135`). A legacy record with a `suggestion` but no `confidence` is therefore treated as fully confident.

**Impact.** A legacy/corrupt snapshot could present a blocked-worthy reply as clear and open the sale gate.

**Fix.** In `src/farmbench/engine/consultation.ts#contractReviewVerdict`, default missing confidence to `0` (fail closed: `blocked`) or require the persisted `contractReview` for legacy records. Keep `consultationIsFresh`'s separate legacy policy unchanged.

**Positive regression.** A legacy record with `suggestion:'treat'` and no confidence yields `blocked`.

**Negative regression.** A legacy record with a persisted `clear` verdict stays clear; fresh records are unchanged.

---

## LAW-21

**Reply RNG is keyed on the resolution day, not the request/arrival identity.** Severity: **Low**. Status: new.

**Evidence (source-verified).** `advanceConsultationNight` draws `uniform(seed, 'consult.reliability', clock.day, 'reply:' + request.id, 0)` (`consultation.ts:614-620`), where `clock.day` is the day Night happens to run. A snapshot resolved later draws a different value.

**Impact.** Replay from a snapshot taken after the arrival day can produce a different verdict for the same request, weakening persistence/replay guarantees.

**Fix.** In `src/farmbench/engine/consultation.ts#advanceConsultationNight`, key the draw on the request's arrival absolute day (or on `requestedYearIndex`/`requestedDay` plus id): `uniform(seed, 'consult.reliability', request.arrivalYearIndex * 365 + request.arrivalDay, \`reply:${request.id}\`, 0)`.

**Positive regression.** Resolving the same request from day N or day N+3 produces the same confidence and suggestion.

**Negative regression.** Two requests on the same day still draw independently because the phase string contains the id.

---

## LAW-22

**`assertConsultationState` misses specialist/topic pairing, absolute expiry order and fee backing.** Severity: **Low**. Status: new.

**Evidence (source-verified).** The invariant checks valid specialist and valid topic separately, not that the topic belongs to the specialist; it checks `expiresYearIndex >= arrivalYearIndex` but not absolute expiry ≥ arrival; it checks day ranges but not integer-ness; and it never checks that `costCents` is backed by a ledger posting (`invariants-extra.ts:1565-1648`).

**Impact.** A corrupt or hand-edited snapshot can pass with a vet-labelled contract review, an expiry before arrival in the same year, fractional days, or an unbacked refundable fee.

**Fix.** In `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState`, assert `SPECIALIST_TOPICS[request.specialistId].includes(request.topic)`, `expiresYearIndex * 365 + expiresDay >= arrivalYearIndex * 365 + arrivalDay`, `Number.isSafeInteger` for year/day fields, and (if a `chargePostingId` is added) that the ledger posting exists with the same amount.

**Positive regression.** A snapshot with `vet` + `contract` is rejected.

**Negative regression.** A valid lawyer record passes, and an untouched default state still passes.

---

## LAW-23

**`consultationsForYear` has no caller; annual-budget filtering is duplicated inline.** Severity: **Low**. Status: new.

**Evidence (source-verified).** `consultationsForYear` is defined (`consultation.ts:302-309`) and has no caller anywhere in `src/farmbench`; `requestConsultation` filters inline (`:451-453`), `consultationAlerts` filters inline (`:1427-1429`), and `status` filters inline (`registry/consultation.ts:213-215`).

**Impact.** Four copies of the annual-budget rule can drift; a helper without a live caller is not an implemented contract.

**Fix.** In `src/farmbench/engine/consultation.ts`, either use `consultationsForYear` in the three readers (`requestConsultation`, `consultationAlerts`, `registry/consultation.ts` status) or delete the export.

**Positive regression.** `status.requestsUsed` equals `consultationsForYear(state, clock.yearIndex).length`.

**Negative regression.** All existing paths keep their current counts and behavior.
