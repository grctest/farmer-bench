# Stage 6 — Depopulation (order, head/value removal, indemnity, notices)

**Stage verdict:** **Fully functional** (technical), with the caller-created-order caveat carried from stage 4 (BF-BIO-02) and the notice-enabling gap (BF-BIO-05). The depopulation action is explicit, refuses malformed head counts, uses the engine-only `DEPOPULATION_INDEMNITY_RATE = 0.5`, rejects caller `indemnityRate`, posts indemnity once and removes head/value and tracked individuals.

Evidence basis: source-verified; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Exact schema / args | Registration + availability | Evidence class | Result |
|---|---|---|---|---|---|
| Exposed | `manage_livestock action=depopulate` / `depopulation` / `depopulation_order` | Generated mutation schema; `head` or `headCount` (integer), `all:true`, `reason`; caller `indemnityRate` echoed ignored | `livestock.ts` order 81; aliases `followups.ts` 1605-1607 | source-verified | Pass (aliases not in advertised enum — BF-BIO-06) |
| Reachable | depopulate | Requires a live herd and explicit positive head (or `all:true`); requires an active reportable standstill via `depopulationPlan` | `followups.ts#depopulateFollowup` 552-594 | source-verified | Pass, but standstill may be caller-created (BF-BIO-02) |
| Executed | Dispatcher → handler → engine | `manageLivestock` → followups → `depopulationPlan`, `removeHeadAndValue`, ledger postings | source-verified | Pass (static) |
| Effective | Head/value | `removeHeadAndValue(herd, headCount, {status:'culled'})` returns `valueRemovedCents` and remaining head; herd spliced out at zero head | `followups.ts` 598-606; `livestock-value.ts#removeHeadAndValue` 140 | source-verified | Pass |
| Effective | Indemnity | `indemnityCents = round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE)`; caller rate ignored | `livestock-reportable.ts#depopulationPlan` 359-376; `followups.ts` 596, 671, 679-681 | source-verified | Pass |
| Observable | Notice + readout | `DEPOPULATION_ORDER` notice; result lists `headCount`, `remainingHead`, `valueRemovedCents`, `indemnityRate`, `indemnityCents`, `reason`, `indemnityForfeited` on evasion | `followups.ts` 649-683 | source-verified | Pass (notice lacks enablingTool — BF-BIO-05) |
| Settled/durable | Ledger | Indemnity: `cash` debit / `gov_payments` credit; write-off: `losses` debit / `livestock` credit; `finance.cashCents` re-derived from posted ledger; summary invariants every tick, full invariants at night close | `followups.ts` 607-647; `tick.ts` 109-118 | source-verified | Pass |
| Repeatable | n/a | Second depopulate on a removed/zero-head herd returns `UNKNOWN_ID`/validation; evasion forfeits indemnity once | source-verified | Pass |

## Complete trace

- **Public tool/action and exact schema:** `manage_livestock` with action aliases `depopulate`, `depopulation`, `depopulation_order` (`FOLLOWUP_ACTION_HANDLERS` 1605-1607). Advertised enum has only `depopulate` (BF-BIO-06). Args `head`, `headCount`, `all`, `reason`, and `indemnityRate` (echoed ignored).
- **Registration and availability predicate:** `manage_livestock` `M/A/E`, `available: state.livestock.length > 0`, prerequisite livestock.
- **Handler (`registry-livestock-followups.ts#depopulateFollowup`, lines 552-685):**
  - `allHead = input['all'] === true`; `requestedHead = allHead ? herd.head : numberArg(input,'head', numberArg(input,'headCount',0))`.
  - Refuses with `VALIDATION_ERROR` when not a safe positive integer or `herd.head <= 0` (566-583) — a missing count never defaults to every head.
  - Calls `depopulationPlan(herd, {headCount, reason})` (584-587); refuses when `!plan.allowed`.
  - `evasion = movementEvasionFromHerd(herd)`; `indemnityCents = evasion === null ? plan.indemnityCents : 0` (595-596) — indemnity forfeited on evasion.
  - `removeHeadAndValue(herd, plan.headCount, {status:'culled'})`; splice herd out when zero head (598-606).
  - Posts indemnity ledger pair only when `indemnityCents > 0` (607-626), then posts `livestockWriteOffEntries(removal.valueRemovedCents)` (627-635), and re-derives `finance.cashCents` from the posted ledger when indemnity was paid (641-648).
  - Emits `NOTICE-DEPOP-<herd>-<year>-<day>` with `uniqueNoticeId`, code `DEPOPULATION_ORDER` (649-662).
- **Engine (`livestock-reportable.ts#depopulationPlan`, lines 325-377):**
  - Authorisation: `standstillStatus(herd)` must be `active && reportable`, `notifiableClassificationFor(herd) !== null`, and for HPAI poultry `CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate` must allow it (329-347). A non-empty `reason` is required (348-358).
  - `headCount = min(herd.head, safePositiveInteger(input.headCount) ? input.headCount : herd.head)` (359-364) — caller cannot exceed live head.
  - `valueRemovedCents` from `removeHeadAndValue`; `indemnityCents = round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE)` with `DEPOPULATION_INDEMNITY_RATE = 0.5` (line 51, 373). Caller `indemnityRate` is never read by the engine.
- **Scheduler/Night caller:** none — synchronous action. Night Mortality uses the same `removeHeadAndValue`/write-off pairing through `livestock-tick-helpers.ts#settleMortality`, so no double writer.
- **Persisted state and invariants:** `state.livestock` array (herd removed or reduced), `state.ledger`, `state.finance.cashCents`, `state.notices`; `assertStateInvariants` → `assertUniqueIds`, `assertNonNegative`, `assertLivestock`, `assertLedger`. `uniqueNoticeId` prevents suffixed twin notices; `removeHeadAndValue` retires tracked individual rows.
- **Observation/alert:** result data as above; `get_herd_status`/`get_livestock_movements` reflect the reduced or removed herd. The `DEPOPULATION_ORDER` notice has no `enablingTool` (BF-BIO-05).
- **Ledger/NAV settlement:** indemnity `cash` debit + `gov_payments` credit (income); write-off `losses` debit + `livestock` credit. NAV removes `herd.valueCents` and adds cash (`scoring.ts` 797-800, 839). Net NAV effect of full depopulation at 50% indemnity is negative — an outbreak loss-mitigation path, not a money mint. **Economic viability not re-probed.**
- **Exact source symbols:** `registry-livestock-followups.ts#depopulateFollowup`, `#FOLLOWUP_ACTION_HANDLERS`; `livestock-reportable.ts#depopulationPlan`, `#DEPOPULATION_INDEMNITY_RATE`, `#standstillStatus`, `#notifiableClassificationFor`; `livestock-value.ts#removeHeadAndValue`, `#livestockWriteOffEntries`; `livestock-sale-gate.ts#movementEvasionFromHerd`; `ledger.ts#postLedgerEntry`, `#accountBalanceCents`.

## Disposal obligation left behind

- `removeHeadAndValue(..., {status:'culled'})` retires the tracked individuals rather than leaving them `dead`, so the deadstock sale gate does not get stuck on culled rows. The herd is removed at zero head.
- If the depopulated herd carried an evasion marker, indemnity is forfeited and `indemnityForfeited: true` / `forfeitedReason` are returned; the evasion fine remains once-keyed by movement id (`sale-gate.ts#postEvasionFine`).
- No further disposal task is created by the depopulation action itself; undisposed predation deaths elsewhere still surface `DEAD_STOCK_OVERDUE` → `manage_predation` (`observe-alerts.ts` 4520, `predation.ts` 1039-1046).

## Caller-trust checks (all pass, source-verified)

- Caller `indemnityRate`: ignored and echoed (`followups.ts` 679-681).
- Caller severity/standstillDays on the *reportable* order that authorises depopulation: ignored (`livestock-reportable.ts#orderStandstill` 201-223, 261).
- Head count: safe integer, positive, capped at live head.
- Reason: non-empty after trim.
- Once-only settlement: no completion key on the indemnity posting, but the herd/head removal makes a second depopulate ineligible; the write-off is one posting per action.
