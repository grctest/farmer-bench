# Stage 4: Notices and duties — conservation-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — duty acknowledgement and breach detection are live, but clawback is capped by current cash so an insolvent farm pays nothing.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Due-day timing | `dutyDueDay` 120/90 `LAND_ENTERPRISES` `:40,48`; duty created at enrollment `:180-187` | source-verified | pass |
| One-time acknowledgement | `honourLandEnterpriseDuty` `ALREADY_RESOLVED` `:371-373`; `DUTY_OVERDUE` `:374-377` | source-verified | pass |
| Observable alerts | `landEnterpriseAlerts` `:513-558` → `observe-views.ts:2883` and status `:606` | source-verified | pass |
| Night breach detection | `advanceLandEnterpriseNight` `events.ts:655`, `land-enterprises.ts:422-510`, phase guard `:426` | source-verified | pass |
| Clawback posted | `postLedgerEntry` `:459-478`, cash from ledger `:479-485`, notice `LAND_ENTERPRISE_BREACH` `:486-499` | source-verified | pass |
| Clawback cash cap | `Math.min(next.finance.cashCents, computed)` `:440-441` | source-verified | **gap (F4)** |
| Notice IDs | `uniqueNoticeId('NOTICE-LAND-BREACH-...')` `:489`, duty notice `:405-408` | source-verified | pass |

## Complete trace
- **Tools**: `honour_land_enterprise_duty` (M/A/E, operations), `get_land_enterprise_status`.
- **Night caller**: `createEventSystem` `events.ts:290,649-655` calls pass only at night; registered globally `systems.ts:171`.
- **Ledger/NAV**: clawback debit to profile account, cash credit; no receivable for shortfall.
- **Invariant**: `assertLandEnterpriseState` validates enrollment shape; breaches stored on duty records.
