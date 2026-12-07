# Stage 6 - Failure

Does `writeDownCoopFailure` wipe equity and reduce NAV, not just log a notice?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Engine trigger | `scheduleEngineCoopFailure` (`src/farmbench/engine/coop-system.ts:148-168`) on day 365 after a defaulted call | source-verified |
| Write-down | `writeDownCoopFailure` (`:465-552`) | source-verified |
| Night caller | `src/farmbench/engine/finance/lending-night.ts:131-132` | source-verified |
| Manual trigger | `record_coop_failure` (`src/farmbench/tools/registry/finance.ts:2136-2170`) | source-verified |
| State mutation | equity 0, shares 0, `failedYearIndex` (`coop-system.ts:528-538`) | source-verified |
| Ledger | debit `losses`, credit `coop_equity` for the whole balance (`:489-512`) | source-verified |
| NAV effect | NAV reads state equity through the haircut pricer (`scoring.ts:176-177`) | source-verified |
| Idempotency | `coop_failure_written:<year>` guard (`coop-system.ts:478-479`) | source-verified |
| Observable | `COOP_FAILURE` notice with exposure and enabling tool (`:516-527`) | source-verified |

## Trace

- A defaulted call in the year sets the failure application at day 365; the same sweep writes it down.
- The write-down clears the entire `coop_equity` ledger asset (not just state equity) so a stale asset cannot survive and inflate NAV.
- Standing penalties hit both the co-op neighbour and the co-op counterparty reputation (`:540-551`).
- The manual tool lets a member declare failure itself (F37-06), but the engine path is world-driven.

## Result

Functional. Equity and NAV both fall, the write-down is once-keyed, and the notice is specific.
