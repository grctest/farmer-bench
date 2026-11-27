# Findings and fixes — `lawyer` paid specialist

Ranked from current `src/` only. All findings are **source-verified**; none is runtime-probed. Severity per prompt §6.

## Summary

| ID | Severity | Title |
|---|---|---|
| `LAW-01` | High | Contract advice is never consumed by any gate — the fee buys a record, not an outcome |
| `LAW-02` | Medium | Fee, lag, accuracy, bias and conflict are not discoverable before booking |
| `LAW-03` | Medium | No cancellation, refund or failed-reply outcome path |
| `LAW-04` | Medium | No freshness/staleness bound on consultation advice |
| `LAW-05` | Low | Duplicate requests across rounds double-bill; no duplicate-ID rejection |
| `LAW-06` | Low | `verb` alias accepted by handler but absent from the closed schema |
| `LAW-07` | Low | No-conflict/standing-neutral posture not stated in the tool description |

Counts: Critical 0, High 1, Medium 3, Low 3.

---

## `LAW-01` (High) — Contract advice is never consumed by any gate

**Finding.** `requestConsultation` (`src/farmbench/engine/consultation.ts:183-275`) charges 30,000¢ and `advanceConsultationNight` (`.../consultation.ts:282-345`) writes `confidence`/`suggestion`. The **only** field-consuming reader in the tree is `src/farmbench/tools/registry/field-work-resistance.ts:127-154`, filtered to `topic==='crop' && specialistId==='agronomist'` (lines 130-132). A `lawyer`/`contract` record cannot match. `COUNTERPARTY` (`reputation.ts:18-28`), `counterpartyKind` (`negotiation.ts:224`) and `lienSaleGuard` (`lender.ts:562-570`) never read consultations. No dispute state exists. A low 0.84/0.03 draw cannot degrade any outcome; the Effective and downstream-settlement gates fail.

**Fix.** Add a persisted contract-review outcome field on the contract/counterparty seam and consume lawyer advice where a `contract` consult is relevant. In `src/farmbench/engine/consultation.ts#advanceConsultationNight`, when `request.topic==='contract'`, write a state-derived `contractReview` verdict (e.g. `seek_second_opinion` → `blocked`/`downgraded`); in `src/farmbench/tools/registry/consultation.ts` publish the verdict; in `src/farmbench/engine/lender.ts#lienSaleGuard` and `src/farmbench/engine/negotiation.ts#counterpartyKind` (or their tool callers) read that verdict so a poor draw changes a real gate. Add the field to `assertStateInvariants` (`src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` or the owning domain invariant).

**Positive regression.** Force a low draw → `contractReview` verdict blocks/downgrades a buyer term and a sale/lien gate refuses; force a high draw → the gate allows. Assert non-consultation outcome fields differ between the two.

**Negative regression.** With no lawyer consult, the gate uses its current default; with a `lawyer`/`contract` consult the verdict is the sole changed field and is computed from persisted confidence, not a caller label.

---

## `LAW-02` (Medium) — Fee/lag/quality not discoverable before booking

**Finding.** `manage_consultation action=status` publishes only `Object.keys(SPECIALISTS)` (`src/farmbench/tools/registry/consultation.ts:69`). It omits `costCents` 30,000, `lagDays` 6, `accuracy` 0.84, `bias` 0.03 and `conflict` false. The description gives no numbers. An agent cannot price the decision or plan the 6-day lead time before paying; `arrivalDay` appears only in the `request` result (`.../registry/consultation.ts:54-56`).

**Fix.** In `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` `status` branch, map `SPECIALISTS` to `{id,label,costCents,lagDays,accuracy,bias,conflict,topics}` using `SPECIALIST_TOPICS` (`src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS`). Update the tool description to state the fee/lag.

**Positive regression.** `status` before any booking returns lawyer `{costCents:30000,lagDays:6,accuracy:0.84,bias:0.03,conflict:false,topics:['contract']}`; agent books on day 100 and sees arrival day 106 pre-payment.

**Negative regression.** A caller cannot supply its own fee/lag via `status` or `request`; the values always come from `SPECIALISTS`.

---

## `LAW-03` (Medium) — No cancellation, refund or failed-reply outcome

**Finding.** The tool dispatches only `request` and `status` (`src/farmbench/tools/registry/consultation.ts:30-86`); there is no `cancel`. `requestConsultation` has no refund branch (`src/farmbench/engine/consultation.ts:183-275`), and `advanceConsultationNight` never marks a reply failed or expired (`282-345`). Once the 30,000¢ posts it is irrecoverable even if the agent cancels intent or the reply is never useful.

**Fix.** Add a `cancel` action in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` that calls a new `cancelConsultation` in `src/farmbench/engine/consultation.ts` with a defined outcome (e.g. refund via a balanced reversing `postLedgerEntry`, or an explicit non-refundable `settlementKind` on the record). Return specific `ALREADY_RESOLVED`/`NOT_FOUND` codes and add the outcome to `assertConsultationState` (`invariants-extra.ts#assertConsultationState`).

**Positive regression.** Cancel a pending lawyer request → record flagged cancelled, ledger balanced, cash restored (or explicitly non-refundable with a notice), no reply ever resolves.

**Negative regression.** Cancelling a resolved request returns `ALREADY_RESOLVED` with cash/state unchanged; no path mints cash or leaves a phantom debit.

---

## `LAW-04` (Medium) — No freshness/staleness bound on advice

**Finding.** `src/farmbench/engine/info-state.ts#infoNotExpired` (`213-221`) exists but is never applied to consultations. `ConsultationRecord` (`consultation.ts:122-136`) has an arrival day but no expiry; advice resolved on day 106 is treated as current on day 300 by the only consumer pattern (`field-work-resistance.ts:127-154` sorts by arrival but does not age-check). A too-early request never goes stale.

**Fix.** Add `expiresYearIndex`/`expiresDay` to `ConsultationRecord` in `src/farmbench/engine/consultation.ts`, set from `addInfoDays(arrival, STALE_ADVICE_DAYS)`, and gate consumption in `field-work-resistance.ts#...` and any new lawyer consumer with `infoNotExpired`. Validate the fields in `assertConsultationState` (`invariants-extra.ts#assertConsultationState`).

**Positive regression.** Advice past expiry is excluded from a gate with a `CONSULT_STALE` enablingTool notice naming `manage_consultation`; fresh advice still applies.

**Negative regression.** An absent/old consultation seam stays neutral (no crash); a fresh consult passes exactly to its expiry day.

---

## `LAW-05` (Low) — Duplicate requests double-bill across rounds

**Finding.** Dispatcher idempotency (`src/farmbench/runner/dispatcher.ts#idempotencyKey`, `775-793`) keys on `callId + hash(name,args,phase,day,yearIndex)`, so it dedups only within a round/day. `requestConsultation` has no engine-level idempotency: the same lawyer request on a later day/round creates a second record and a second 30,000¢ debit. No duplicate-ID rejection code exists (`consultation.ts:190-226`), only the 6-per-lawyer cap (`78,217-222`).

**Fix.** In `src/farmbench/engine/consultation.ts#requestConsultation`, detect an existing pending/resolved record with identical `(specialistId,topic,brief)` within a bounded window and return a specific `DUPLICATE_CONSULT` code with unchanged state; or accept an explicit idempotency key persisted on the record.

**Positive regression.** Replaying the same request in a new round returns `DUPLICATE_CONSULT` with cash unchanged; a genuinely new brief still books.

**Negative regression.** A retry with the same callId in the same round already returns the cached envelope (`dispatcher.ts`), so adding the guard must not reject distinct requests that differ only in brief.

---

## `LAW-06` (Low) — `verb` alias accepted by handler but not in closed schema

**Finding.** The handler reads `action` with alias `verb` (`src/farmbench/tools/registry/consultation.ts:29`). The recorded closed key set for `manage_consultation` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools` map) is `['action','specialistId','specialist_id','topic','subject','brief','question']` — `verb` is absent (it lives only in the broad validation `all` set). A schema-conformant structured caller using `verb` cannot express the action; `action` works.

**Fix.** Add `verb` to the `manage_consultation` entry in `src/farmbench/tools/input-schema-fallbacks.json` (and regenerate the committed schema artifact) or drop the alias read at `src/farmbench/tools/registry/consultation.ts:29`.

**Positive regression.** `exportToolSchemas()` lists `verb` for `manage_consultation`; a `verb='request'` call dispatches identically to `action='request'`.

**Negative regression.** Removing the alias leaves `action` as the only accepted key with no handler regression.

---

## `LAW-07` (Low) — Standing-neutral posture not stated in the tool description

**Finding.** The lawyer is `conflict:false` and standing-neutral (stage 11), but the tool description (`src/farmbench/tools/registry/consultation.ts:25-26`) says only "latency and confidence"; it never states that a consult does not move buyer/lender standing. An agent may assume a paid legal opinion improves standing.

**Fix.** Extend the description in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` to state "no-conflict and standing-neutral; advice never changes reputation or lien standing" and publish `conflict` in `status` (see `LAW-02`).

**Positive regression.** Provider-visible schema description contains the neutrality statement; `status` shows `conflictOfInterest:false`.

**Negative regression.** No code path calls a reputation writer from `requestConsultation`/`advanceConsultationNight`; buyer-standing readouts are byte-identical before and after a consult.

Runtime: **none** of these findings was re-probed. All are source-verified from current `src/`.
