# Stage 4 — Best and worst use

**Stage verdict: partially functional.** Correct use (active record inside the
allowed stage) produces a real 1.12/1.05 uptake multiplier and is observable.
Over-application produces a real 900¢/acre waste charge plus an alert. Expired
use is neutral and observable. **Out-of-window use is the broken arm**: the
engine's `OUT_OF_WINDOW` code is unregistered, so the dispatcher turns a normal
agent error into `HARNESS_ERROR` (BIO-1), which the provider loop maps to a
non-rankable `agent_failure` day.

## Gate result

| Gate | Result | Basis |
|------|--------|-------|
| Exposed | pass | Same single tool for all cases; window rule is state-derived from `cropStand.stage`. |
| Reachable | pass | Any field in `M/A/E`; no hidden prerequisite. |
| Executed | fail for out-of-window | Unregistered code escalates to `HARNESS_ERROR` (BIO-1). |
| Effective | pass | Active factor vs neutral/penalized states genuinely differ in quality, cash and alerts. |
| Observable and recoverable | fail for out-of-window | Agent receives a harness-tagged rejection, not a specific retryable domain refusal. |
| Settled and durable | pass | Penalty posts once with the application; no state mutation on rejection. |
| Repeatable and economical | pass for in-window; not verifiable for economics | No committed treated-vs-control comparison (BIO-4). |

## Evidence matrix

| Claim | Source symbol / file | Evidence class |
|-------|----------------------|----------------|
| Good use: factor 1.12 / 1.05 applied to crop quality while active | `soil-amendments.ts#amendmentUptakeFactor` (479–492); `agronomy.ts` (1844); `#isActiveAmendment` (200–209) | source-verified |
| Out-of-window stages are `flowering`, `grain_fill`, `mature` | `soil-amendments.ts#AMENDMENT_OUT_OF_WINDOW_STAGES` / `#amendmentApplicationInWindow` (102–111) | source-verified |
| Engine returns `OUT_OF_WINDOW` without mutating state | `soil-amendments.ts#applySoilAmendment` (236–238) | source-verified |
| Third simultaneously active record of one id charges 900¢/acre | `soil-amendments.ts#MAX_ACTIVE_AMENDMENTS_PER_ID = 2`, `#AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900`, `applySoilAmendment` (264–279) | source-verified |
| Over-applied and expiring alerts with `enablingTool: apply_soil_amendment` | `soil-amendments.ts#amendmentAlerts` (388–431), wired at `observe-views.ts:5079` | source-verified |
| Expired record contributes neutral 1.0 and is flagged inactive | `soil-amendments.ts#isActiveAmendment`, `#amendmentUptakeFactor`; `observe-alerts.ts` (3683–3685) | source-verified |
| Unregistered handler code becomes `HARNESS_ERROR` and records a harness fault | `runner/dispatcher.ts` (1575–1588); `tool-codes.ts#isKnownToolCode` (989–997) | source-verified |
| A single harness fault makes the day `agent_failure` / `harness_error` | `providers/session.ts` (1358–1360) | source-verified |
| `OUT_OF_WINDOW` absent from the registered code vocabulary; `RECORD_CAP_EXCEEDED` present | `tool-codes.ts#TOOL_RESULT_CODES` (line 530 only for cap) | source-verified |

## Complete trace

- **Public tool/action and exact schema.** `apply_soil_amendment(fieldId,
  amendmentId, ...)`, domain `field_work`, phase `M/A/E`. No `rate`, `quantity`,
  `price` or `stage` argument is admitted; the window is derived from
  `field.cropStand?.stage`, which `advanceCropStandTick` maintains via
  `stageForStandGdd`.
- **Registration and availability predicate.** One entry, no phase exception;
  the window is a handler/engine gate, not an availability filter.
- **Handler.** Reads ids, calls `applySoilAmendment`, returns `result.code`
  verbatim when not ok. That direct pass-through is why an unregistered engine
  code reaches the dispatcher unnormalized.
- **Engine mutation.** Good use: one record + one posting + cash change.
  Over-application: `overApplicationPenaltyCents = max(1, round(acres × 900))`
  added to the fertilizer debit and the cash credit; the record carries the
  penalty stamp. Expired use: no mutation, factors fall back to neutral.
  Out-of-window: early `return { ok: false, code: 'OUT_OF_WINDOW' }` before any
  inventory or ledger touch.
- **Scheduler/Night caller.** Same as stage 3: no work order; the agronomy tick
  consumes persisted records each phase. The over-applied/expiry alerts are
  projected at observation time by `amendmentAlerts`.
- **Persisted state and invariants.** Record caps and date bounds checked by
  `invariants-extra.ts#assertSoilAmendmentState`; the penalty is stored on the
  record and in the ledger amount, not recomputed from a caller label.
- **Observation / alert.** `get_amendment_status` and
  `observation.fields[].amendmentProfile` expose `active`, `remainingDays`,
  `overApplicationPenaltyCents`, `slotsUsed/slotsCap`, and the published
  `maxActivePerId`/`penaltyCentsPerAcre`. The out-of-window case has no
  pre-flight alert: the agent learns only after the call, via a harness-tagged
  rejection.
- **Ledger / NAV settlement.** In-window and over-application each post once;
  out-of-window posts nothing. No separate penalty ledger line: the penalty is
  included in the single fertilizer posting.
- **Exact source symbols.** `soil-amendments.ts#amendmentApplicationInWindow`,
  `#applySoilAmendment`, `#amendmentAlerts`; `agronomy.ts:1844`;
  `tool-codes.ts#isKnownToolCode`; `dispatcher.ts:1575`; `providers/session.ts:1358`.

## Findings

- **BIO-1 (Critical)** — out-of-window arm is misclassified as a harness fault
  (top finding). Fix and regressions in findings-and-fixes.md.
- BIO-4 (Low) — no committed careful-vs-control evidence that the 1.12/1.05
  multiplier actually pays for 2,600¢/1,500¢ per acre; economics not verifiable.
