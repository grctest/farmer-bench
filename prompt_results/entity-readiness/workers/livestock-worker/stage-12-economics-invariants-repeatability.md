# Stage 12 - Economics, profit, invariants and repeatability

Stage verdict: **Not verifiable** economically; **Partially functional** technically.

No fixed-seed 365-day livestock-worker season was run (source-only, unattended). Technical support
and economic viability are reported separately.

## Technical support

Labour, herd care, duty and observation seams are persisted and invariant-checked:

| Seam | Invariant |
|---|---|
| Workers, injury/illness, training | [[src/farmbench/engine/state/invariants-foundation.ts]] worker bounds; [[src/farmbench/engine/state/invariants-extra.ts]] illness duration bounds. |
| Standing duties | [[src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState]] (1616-1672): caps, unique duty/completion ids, interval 1-30, `lastDoneDay` 1-365, known specialty ids. |
| Herds, care ledger | [[src/farmbench/engine/state/invariants-livestock.ts#assertLivestock]]: health 0-100, reserve outputs non-negative. |
| Hub | [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] runs the per-domain delegates on the Night close and on snapshot reads (facade.ts endPhase). |
| Durability | Clock rolls day 365 into the next year (clock.ts:100-130); duty stamps use absolute day ordinals so they survive the rollover; completions are capped at 64. |

## Source-derived economics (not a run)

- **LW-01** - a daily `vet` standing duty books 2 h of wages (`CARE_TASK_SPECS.vet.hours = 2`) and
  avoids the 15,000 c vet fee plus earns +5 health; at a 2,000 c/hr livestock wage that is a
  ~11,000 c/day gain versus the manual `husbandry_task` path. This is a source-derived
  impossibility of the "chores actually completed rather than notices" contract, not a measured
  profit.
- Wages are the only recurring cash cost of the role itself; the band 1600-2800 c/hr is priced by
  `pay_payroll` (`labor` debit) and appears as a payable liability in NAV (scoring.ts:1571-1604).
- No reference/scripted profit figure was used, so livestock-worker profitability is neither
  confirmed nor refuted.

## Invariants and guard paths

- Duty completions are not structurally validated (`status` enum, existence of the duty, existence
  of the assignee) - **LW-12** (Low); a corrupt completion row would pass `assertStateInvariants`.
- Guard paths fail safely: out-of-band wage, unknown worker, exhausted hand and insufficient funds
  all return unchanged state with a specific code (stages 1, 6, 10).

## Repeatability

A second season would reuse the same persisted seams (duties, completions, worker skill,
performance, specialty) because none is reset at the year boundary. This is source-verified; no
second-season run was performed.
