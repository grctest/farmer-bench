# Stage 2 - Covenant tests

Read-only preview versus the Night check, with threshold authority, remedy,
breach ordering and repeated-night idempotency.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | Status readout plus Night check; no separate mutate tool. |
| Reachable | pass | Check runs from `COVENANT_CHECK_DAY` (`src/farmbench/engine/lender.ts:977`). |
| Executed | pass | `checkLenderCovenants` runs in `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:178`). |
| Effective | pass | Breaches post a waiver fee, widen spread and set a cure deadline (`lender.ts:1014-1069`). |
| Observable/recoverable | pass | Open breach markers, cure-by marker and notices; cure clears spread (`:988-998`). |
| Settled/durable | pass | Markers persist year-stamped; fee posted once per breach. |
| Repeatable/economical | pass | Repeated nights do not re-charge (see notes). |

## Trace

- Public tool/action and schema: `get_lender_status` preview; Night check is automatic.
- Registration/availability: finance domain.
- Handler: `src/farmbench/engine/lender.ts#checkLenderCovenants` (`:972`).
- Engine mutation: applications markers, spread step-up fund, ledger waiver fee, default consequences.
- Scheduler/Night caller: `src/farmbench/engine/finance/lending-night.ts#covenantsNight` (`:162`).
- Persisted state/invariants: `covenant_breach_open:`, `covenant_waiver:`, `lender_cure_by:`, `covenant_default:`.
- Observation/alert: `NOTICE-COVENANT-WAIVER` (`lender.ts:1061`), `NOTICE-COVENANT-DEFAULT` (`:1104`).
- Ledger/NAV: professional-fees debit (`:1016-1032`); NAV via `computeNav` (`lending-night.ts:178`).
- Source symbol: `src/farmbench/engine/lender.ts#covenantResults` (`:469`), `#covenantRemedy` (`:540`).
- Evidence class: source-verified.

## Notes

Breach idempotency: after the first night, per-covenant waiver markers exist, so
`chargeBreaches` becomes empty (`lender.ts:1000-1011`) and no fee is re-posted.
`kept` removes all breach markers before re-adding the current year's set
(`:985-987`), so markers do not accumulate within a year. A verified cure zeroes
the spread step-up (`:991-997`).
