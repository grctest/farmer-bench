# Stage 12 - Profit, invariants and repeatability

**Claim under test:** a fixed-seed 365-day season reconciles quote, booking, penalty or honour, locked cost, drainage outcome and NAV; a second season proves pool reseeding, standing and quote history persist and the drainage effect endures; guards fail safely; technical support and economic viability are separate.

## Verdict: Not verifiable (source-only)

No run was executed. The drainage effect is durable source-wise, but NAV does not carry the asset (`TD-03`), so a seeded profit reconciliation would charge the full cost against no terminal asset value except through any yield benefit.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Locked cost identity | `hire-contractor.ts:605,764` | source-verified | Pass |
| One entry | `coop-system.ts:1239-1251`; `hire-contractor.ts:1088-1100` | source-verified | Pass |
| Drainage persists | `tile-drainage.ts:30-68,161-168` | source-verified | Pass structurally |
| NAV includes it | `scoring.ts:824-837,1524-1534` | source-verified | Fail (`TD-03`) |
| Pool re-seeds | `contractor-capacity.ts:121-175` | source-verified | Pass structurally |
| Standing persists | `reputation.ts:208-261` | source-verified | Pass structurally |
| Guards | stage 7 | source-verified | Pass except `TD-07` |
| 365-day run | - | not re-probed | Not established |

## Trace

- **Public tool/action.** `hire_contractor`, `install_tile`, `repair_tile`, `cancel_contractor_booking`.
- **Registration and availability.** Stage 1.
- **Handler.** Both hire branches.
- **Engine mutation.** Drainage, ledger, reputation.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 9.
- **Observation and alerts.** Stage 11.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified identities; runtime not re-probed. A future probe should use seed 42, realism_v1, standard opening, 365 days, with and without tile on comparable fields.

## Findings

- Economic result open.
