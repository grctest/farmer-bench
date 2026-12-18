# Stage 7 — Failure modes and recovery

**Stage verdict: partially functional.** Insufficient cash, unknown field/product,
record cap, duplicate same-day application and over-application are specific,
non-destructive and recoverable. Two named failure modes are not: an
out-of-window application is turned into a harness fault (BIO-1), and the
prepaid-treated-seed path can corrupt the record-cap invariant (BIO-2). Expired
records have no recovery path (BIO-3).

## Gate result

| Gate | Result | Basis |
|------|--------|-------|
| Exposed | pass | All failure branches are on the one registered tool; codes are distinct in the engine. |
| Reachable | pass | Each branch is reachable by a well-formed call in `M/A/E`. |
| Executed | fail for out-of-window | `OUT_OF_WINDOW` unregistered → dispatcher `HARNESS_ERROR`. |
| Effective | pass for other branches | Rejections return the original state object; no posting. |
| Observable and recoverable | fail for out-of-window | Harness-tagged rejection poisons the attempt's failure class. |
| Settled and durable | pass | No cash/inventory mutation on any rejection; idempotent same-day acknowledgement. |
| Repeatable and economical | pass | Retry after the window closes or after borrowing cash works; no money mint found. |

## Failure-mode matrix

| Scenario | Engine result | Code registered? | Effect on state | Recovery | Evidence class |
|----------|---------------|------------------|-----------------|----------|----------------|
| Insufficient cash (`applySoilAmendment`) | early return before posting | `INSUFFICIENT_FUNDS` — yes | original state | borrow / wait; retry | source-verified |
| Insufficient inventory when `requireInventory` is true | `MISSING_INVENTORY` | **no** (latent: tool never sets the flag) | original state | `order_input` then retry | source-verified |
| Unknown field | `UNKNOWN_FIELD` | yes | original state | use a real field id | source-verified |
| Unknown product | `UNKNOWN_PRODUCT` | yes | original state | use a published id | source-verified |
| Record cap (6) | `RECORD_CAP_EXCEEDED` | yes | original state | no prune path exists (BIO-3) | source-verified |
| Out-of-window stage | `OUT_OF_WINDOW` | **no** → `HARNESS_ERROR` | original state, but harness fault appended | none that preserves rankability (BIO-1) | source-verified |
| Duplicate same-day application | `ok`, `costCents: 0` | `OK` | original state (no second record/charge) | intentional no-op | source-verified |
| Over-application (3rd active same id) | posts 900¢/acre penalty, returns `overApplicationPenaltyCents` | `OK` | record + ledger + cash once | alert + stop stacking | source-verified |
| Caller-forged rate / price / quantity | no such arguments; acres and catalog price are state-derived | n/a | n/a | n/a | source-verified |
| Wrong crop / unit | no crop gate (crop-agnostic biological); units fixed to `acre` by field acres | n/a | n/a | n/a | source-verified |
| Prepaid treated seed with a full record list | `recordPrepaidAmendment` appends a 7th record | n/a (no code) | invariant violation at next validated tick (BIO-2) | none | source-verified |

## Evidence matrix (dispatcher escalation)

| Claim | Source symbol / file | Evidence class |
|-------|----------------------|----------------|
| Registered-code check happens after handler invocation | `runner/dispatcher.ts` (1555–1588) | source-verified |
| Unregistered code pushes a harness fault and returns `HARNESS_ERROR` with `harness: true` | `runner/dispatcher.ts` (1575–1588), `#pushHarnessError` | source-verified |
| `isKnownToolCode` union excludes `OUT_OF_WINDOW` and `MISSING_INVENTORY` | `tool-codes.ts#isKnownToolCode` (989–997), `#TOOL_RESULT_CODES` | source-verified |
| A single harness fault ends the day as `agent_failure` / `harness_error` | `providers/session.ts` (1358–1360) | source-verified |
| `harness_error` is non-rankable and forces a same-seed replacement | `runner/rankability.ts#shouldExcludeFromRanking`, `season/attempt.ts#seasonFailureClass` (design `scoring.md`) | source-verified (design doc) |
| `recordPrepaidAmendment` has no cap/penalty guard | `soil-amendments.ts#recordPrepaidAmendment` (440–476) | source-verified |
| `assertStateInvariants` rejects a 7th record on the next validated tick | `state/invariants-extra.ts` (514–517) | source-verified |
| No pruning of expired records anywhere in `src/farmbench` | only two `.amendments =` writes found (soil-amendments.ts:356, 474) | source-verified |

## Complete trace

- **Public tool/action and exact schema.** One mutation tool
  (`apply_soil_amendment`) and one read tool (`get_amendment_status`); no
  separate "apply at stage X" action. Rejection is conveyed by result code, not
  by a different tool.
- **Registration and availability predicate.** All branches share the same
  registration. `phase: 'M/A/E'` prevents Night mutation; a read-only status
  tool is available in reflection.
- **Handler.** `apply_soil_amendment` returns `result.code` verbatim for failure
  branches (line 78). That is the direct cause of BIO-1; a registered code would
  be classified as `rejected` by `toolStatusForCode`, while the unregistered one
  is reclassified by the dispatcher.
- **Engine mutation.** All early returns happen before `postLedgerEntry`, so no
  cash/inventory is moved on rejection; the returned `state` is the original
  reference. The over-application branch is the only penalized success.
- **Scheduler/Night caller.** No work-order scheduling for this action; the
  only Night interaction is the invariant sweep and alert projection. BIO-2's
  seventh record would fail `assertStateInvariants` at the next validated
  (Night) tick, i.e. a delayed crash rather than an immediate refusal.
- **Persisted state and invariants.** Cap, id validity and date bounds are
  enforced by `invariants-extra.ts#assertSoilAmendmentState`; the prepaid path
  violates the cap, which is why it is a state-corruption finding.
- **Observation / alert.** Rejection codes are specific except for the
  harness-tagged case; `get_amendment_status` and expiry/over-applied alerts give
  the agent the next enabling tool for the recoverable cases. A wrong-crop call
  is intentionally not refused because these products are crop-agnostic.
- **Ledger / NAV settlement.** Rejections post nothing; the only charged path
  is the single over-application posting. No duplicate charge was found.
- **Exact source symbols.** `soil-amendments.ts#applySoilAmendment`,
  `#recordPrepaidAmendment`; `tool-codes.ts#isKnownToolCode`,
  `#DOMAIN_REJECTION_CODES`; `dispatcher.ts:1575`; `providers/session.ts:1358`;
  `invariants-extra.ts:514`.

## Findings

- BIO-1 (Critical) — `OUT_OF_WINDOW` (+ latent `MISSING_INVENTORY`) unregistered.
- BIO-2 (High) — prepaid path bypasses cap and penalty; can fail the invariant hub.
- BIO-3 (Medium) — expired records never pruned, so the cap has no recovery.
- BIO-5 (Low) — `seedTreatment` flag has no production writer, making the
  treated-seed failure/recovery path unreachable from tools.
