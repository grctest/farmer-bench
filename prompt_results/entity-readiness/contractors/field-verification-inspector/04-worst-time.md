# Stage 4 — Worst time to engage and gate consequences

**Verdict: Pass.** Filing before work or with stale/forged data cannot produce a passing label: the handler refuses non-complete orders, the evaluator reads persisted effect data, and the execution key is stamped to the current day.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Cannot backdate to a passing state | `scheduler.ts:669-683`; `verification.ts#verificationKey:689-696` (includes current `yearIndex`, `day`) | source-verified |
| Effect data is persisted, not caller-labelled | `scheduler.ts:810` (`effectData: prior.effectData`); `verification.ts#verificationEvidenceForState:225-250` | source-verified |
| Out-of-band machine/effect values produce ISSUE_FOUND | `verification.ts:293-295, 362-385, 430-457, 481-516, 525-547, 555-575` | source-verified |
| Wet grain fails | `verification.ts:455-456` (`high_moisture_storage`) | source-verified |
| Low skill fails | `verification.ts:345-347, 417-419, 514-516` | source-verified |
| Untrafficable ground is not a verification gate | `verification.ts` (no trafficability read); `scheduler.ts:660-1170` (no trafficability check) | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field` with a completed prior id and a check kind; `trafficOverride` exists only on work-order effect data (`scheduler/work-orders.ts:239`) and is not read by verification.
- **Registration/availability:** as stage 1.
- **Handler:** prior-order existence/status gates at `:669-683`; unknown zone at `:694-699`; `UNKNOWN_ID`/`MACHINE_OUT_OF_SERVICE` at `:751-760`; `NO_OPERATOR`/`OPERATOR_EXHAUSTED` at `:775-791`.
- **Engine mutation:** `evaluateVerificationCheck` with `state` recomputes `derived` evidence from the named order (`verification.ts:273-288`) and evaluates each kind; caller `loggedActions` cannot clear a record check when `state` is present (`:306-310`).
- **Scheduler/Night:** inline; no backdating path.
- **Persistence/invariants:** key includes current day, so re-filing on a later day creates a new record (stage 5).
- **Observation/alert:** ISSUE notice with `downstreamCode` (`scheduler.ts:1120-1134`).
- **Ledger/NAV:** ISSUE-only correction costs (stage 10).
- **Evidence class:** source-verified.

## Findings

- None specific to this stage. The "untrafficable ground" phrasing in the prompt is not a verification concern: work on untrafficable ground is gated at work-order activation (`scheduler` carry-over), outside this entity's scope.
