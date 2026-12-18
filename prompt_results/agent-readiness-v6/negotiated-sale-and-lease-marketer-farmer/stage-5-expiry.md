# Stage 5 — Expiry and recovery

**Stage verdict: Partially functional.** The Night sweep expires live sessions at their published
deadline, emits a `NEGOTIATION_EXPIRED` notice that names `reopen_negotiation`, and the sale handler
re-checks expiry synchronously so a stale quote cannot settle. `reopen_negotiation` is registered and
re-anchors the window under the same id. The residual is asymmetric: the lease-settlement handler has
no live expiry re-check, and the observation deadline covers only `open` sessions — an accepted
session awaiting settlement shows no expiry warning even though the Night sweep will expire it.

## Evidence basis

| Field | Value |
| --- | --- |
| seed | none executed (source-only); nominal framing seed `3` |
| rulesetId | `realism_v1` |
| opening scenario | `standard` |
| horizon | 365 days / 1,460 ticks |
| probe | none — runtime behavior not re-probed |

## Evidence matrix — expiry sweep and recovery

| Trace element | Current reality | Evidence class |
| --- | --- | --- |
| Public tool / action | `reopen_negotiation` (`action:'reopen'`, phase `'M/A/E'`); `withdraw_negotiation` (`'M/A/E'`); `get_negotiation_status` (`'*'`). | source-verified |
| Exact schema | `reopen_negotiation` hand-written closed schema with `sessionId`/`session_id` required alternatives (committed `docs/reference/tools/negotiation.json`); `withdraw_negotiation` `session_id` with normalization to `sessionId` (`negotiation-3.json`). | source-verified + committed-artifact |
| Registration | `reopen_negotiation` registered once at order 28.6 in `leasesToolEntries` (`leases.ts:679-766`); `withdraw_negotiation` at order 120.2 in `advancedSystemsToolEntries`. | source-verified |
| Availability predicate | Phase `'M/A/E'`; no `available`/`prerequisite`; provider-visible. | source-verified |
| Handler / engine mutation | `leases.ts#reopenNegotiationTool:710-764` → `negotiation.ts#reopenNegotiationSession:611-670`: only `expired`/`refused`/`withdrawn` (not `note:'settled'`) can reopen; re-seeds reservation from the reopen day, clears offers, re-anchors expiry. | source-verified |
| Scheduler / Night caller | `advanceFinancialLifecycles` (`financial-lifecycle.ts:63-67`, sessions at `:214-244`) calls `expireNegotiationSessions` (`negotiation.ts:701-709`) → `expireNegotiationSession:687-698` which expires `open` **and** `accepted` sessions unless `note:'settled'`. Reached from `finance-system.ts:160` via `finance/lifecycle-night.ts#financialLifecyclesNight`. | source-verified |
| Persisted state & invariants | Status flip persisted to `negotiation.sessions`; `NOTICE-NEGOTIATION-EXPIRED-<id>` deduped by id; `expiredNegotiationIds` returned in the lifecycle result. Invariant `optionalDate(expiresYearIndex, expiresDay)`. | source-verified |
| Observation / alert | Night notice `NEGOTIATION_EXPIRED`: "expired without agreement; reopen_negotiation restores the same session id" (`financial-lifecycle.ts:226-233`). `namedDeadlines` emits `negotiation_expiry` only for `status === 'open'` (`observe-alerts.ts:802-818`) — accepted sessions omitted (NSL-05). | source-verified |
| Ledger / NAV | Expiry posts no cash; a stale session that would have settled simply cannot, so no NAV effect. | source-verified |
| Sale settlement guard | `advanced-systems.ts#settleNegotiatedSaleTool:626-650` calls `expireNegotiationSession` live and returns `EXPIRED` with `enablingTool:'reopen_negotiation'`, persisting the flip. | source-verified |
| Lease settlement guard | `leases.ts#settleNegotiatedLeaseTool:538-678` has **no** `expireNegotiationSession` call; it relies on `negotiationAcceptedOffer` returning null once the Night sweep has flipped status to `expired` (NSL-05). | source-verified |
| Evidence class | All rows source-verified unless marked committed-artifact. | source-verified |

## Gate assessment

- **Exposed — pass.** Reopen/withdraw are registered once with closed schemas and required
  alternatives; no placeholder.
- **Reachable — pass.** Reopen requires only a lapsed session; `SESSION_NOT_LAPSED` is specific.
- **Executed — pass.** Night sweep is wired end-to-end (`finance-system.ts:160` → lifecycle →
  `expireNegotiationSessions`) and persists status changes plus a deduped notice.
- **Effective — partial.** An expired session cannot renew a lease or set a stale sale price via the
  sale path (live re-check) or via the Night-swept status. The lease handler has no live re-check
  and the accepted-session deadline is missing (NSL-05).
- **Observable and recoverable — partial.** The Night notice and `reopen_negotiation` recovery are
  real; the per-round deadline view omits accepted sessions.
- **Settled and durable — pass.** Expiry changes status only; invariants hold; a `settled` session is
  never expired (`negotiation.ts:692`).
- **Repeatable and economical — partial.** Reopen works under the same id and re-seeds from the new
  day so repeated reopens cannot bisect the reservation (`negotiation.ts:639-650`). Technical support
  present; economics not verifiable without a run.

## Findings in this stage

- **NSL-05 [Medium]** — lease settlement lacks live expiry re-check; no accepted-session deadline.

## Resolved since prior audit (stage 5)

- **Night expiry sweep wired** — `expireNegotiationSessions` at `financial-lifecycle.ts:215`, reached
  from `finance-system.ts:160`. Confirmed **source-verified**.
- **NEG-02 as originally described ("accepted sessions never go stale")** — resolved:
  `expireNegotiationSession` expires accepted sessions (`negotiation.ts:693`) and
  `settle_negotiated_sale` re-checks at settlement (`advanced-systems.ts:626-650`). The residual is
  NSL-05 (lease path and deadline visibility), not a re-report of the resolved item.

## Verified working (source-verified)

- `expireNegotiationSessions` is a pure map over sessions; the Night caller persists only changed
  sessions and emits one deduped notice per id per day.
- `reopenNegotiationSession` refuses a `note:'settled'` session and re-seeds the hidden reservation
  from the reopen day, preventing reservation bisection by repeated reopens.
- `withdraw_negotiation` keeps relationship score and offer history so reopen can resume the same id.
