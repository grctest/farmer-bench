# Stage 1: orientation (acreage-report spot-check, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_fsa_payment`, `get_field_status`, `get_observation`, `get_upcoming_obligations` | `tools/registry/finance.ts:1244`, `observability.ts`, `finance.ts` deadlines | read-only | source-verified |
| Observable | base acres/APH/planted/filed + deadlines | `engine/fsa.ts#fsaPaymentReadout` (verification at `:47,88-95`) | signup window `:108` | source-verified |
| Observable (gap) | election deadline contradiction | `finance.ts:199` day 30; `observe.ts:1316` day 30 vs `:1331-1333` calibrated window | A-01 | source-verified |
| Durable (gap) | program invariant | `programsState` only at `engine/state/types.ts:435`; no `assertProgramsState` | A-02 | source-verified |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → the four reads expose base acres, APH, planted history, filed acres and deadlines. `fsaPaymentReadout` computes the same spot-check truth used at Day-215 settlement (`fsa.ts:84-95`). The agent-facing deadline picture is contradictory: `get_upcoming_obligations` publishes a day-30 `fsa_election` (`finance.ts:199`) while `get_fsa_payment`/observability publish the Sep–Dec calibrated `signupWindowOpen` (`observe.ts:1331-1333`, `fsa.ts:108`) — A-01 (High). `fsa.ts:42-43` even has a `signupWindowUnenforced` field hard-coded false at `:109`, so the docs and reads disagree.

Finding links: [A-01](../findings-and-fixes.md#a-01--two-fsa-deadline-authorities-are-published-and-both-are-accepted-by-the-handler), [A-02](../findings-and-fixes.md#a-02--program-applications-filings-and-receivables-are-not-covered-by-the-invariant-hub).

## Renewal (current source)

Renewed 2026-11-30: still partially functional — A-01 survives at `tools/registry/programs.ts#programsToolEntries` (`authoritativeDeadlineDay`). Current symbols: `FSA_ENROLMENT_DEADLINE_DAY`, `fsaSignupOpen`, `fsaElectionDayFor`, `fsaPaymentReadout#acreageSpotCheck`, `programDocumentClosure`, `programStackingConflict`, `fsaReceivableValuation`. Historical stage analysis above is retained.
