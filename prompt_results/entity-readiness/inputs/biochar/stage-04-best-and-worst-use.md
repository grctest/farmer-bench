# Stage 4 — Best and worst use (biochar)

Result: **partially functional** (B-1, plus B-2 interaction). Claims **source-verified**.

## Complete trace

| Item | Source evidence | Class |
|------|-----------------|-------|
| Public tool/action | `apply_soil_amendment` with `fieldId`, `amendmentId: 'biochar'` | source-verified |
| Window predicate | `src/farmbench/engine/soil-amendments.ts#amendmentApplicationInWindow` (108) vs `#AMENDMENT_OUT_OF_WINDOW_STAGES` = `flowering`, `grain_fill`, `mature` (102–106) | source-verified |
| Handler branch | `#applySoilAmendment` line 236–238 returns `{ok:false, code:'OUT_OF_WINDOW'}` | source-verified |
| Over-application | `MAX_ACTIVE_AMENDMENTS_PER_ID = 2` (218); third active same-id stacks `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900` (215), posted as a cash debit and surfaced in `data.overApplicationPenaltyCents` | source-verified |
| Stacking cap | `amendmentUptakeFactor` capped at `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` (74, 490) | source-verified |
| Persistence | `amendmentDurationDays` returns authored 730; `isActiveAmendment` uses ordinal `appliedYearIndex*365 + appliedDay + 730` | source-verified |
| Observation | `amendmentAlerts` emits `amendment:over_applied:*` (medium, enabling tool `apply_soil_amendment`) and `amendment:expiring:*` (low) | source-verified |
| Dispatcher fate of rejection | `src/farmbench/runner/dispatcher.ts` line 719–722 → `requireToolResultCode('OUT_OF_WINDOW')`; `src/farmbench/tools/tool-codes.ts` has no `OUT_OF_WINDOW` entry → line 1575–1587 returns `HARNESS_ERROR` with `harness:true` | source-verified |
| Ledger/NAV | out-of-window path returns the original state (no posting); over-application posts once via `postLedgerEntry` | source-verified |

## Good vs bad outcomes

- Good use (correct window, one active record): uptake 1.07 and water 1.12 reach
  quality (`agronomy.ts:1844`, `:2015`) — **different** from an untreated field. ✔
- Bad use 1 — over-application: third simultaneously active `biochar` record books
  `max(1, acres×900)¢` waste penalty and is observable via alert + `data`. ✔
- Bad use 2 — out-of-window application: refused with `OUT_OF_WINDOW`, **but the
  code is unregistered**, so the dispatcher converts it to `HARNESS_ERROR`. The
  refusal is non-destructive (state unchanged) but not a clean domain rejection
  and not recoverable-by-code — **B-1**. ✖
- Bad use 3 — stale/out-of-window after expiry: expired records remain active=false
  in `isActiveAmendment`, so effects stop; but they are never pruned (B-2), so a
  field that reached 6 lifetime records can never be re-treated. ✖ (interaction)

## Evidence matrix (E/R/X/F/O/S/P)

| Gate | Status | Note |
|------|--------|------|
| E Exposed | pass | window and penalty are handler-level, advertised in design docs |
| R Reachable | pass | agent can arrive at in-window and out-of-window states |
| X Executed | pass | good/over-application mutate; out-of-window is refused state-preserving |
| F Effective | pass | intended variable differs; over-application penalty is posted |
| O Observable | partial | over-application/expiry alerted; rejection code misclassified (B-1); window not disclosed (B-9) |
| S Settled | pass | no double posting |
| P Repeatable | partial | B-2 blocks re-treatment after 6 lifetime records |

## Findings

B-1 (High), B-2 (Medium), B-9 (Low) — see [findings-and-fixes.md](findings-and-fixes.md).
