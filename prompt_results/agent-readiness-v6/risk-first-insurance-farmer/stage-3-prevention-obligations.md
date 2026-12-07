# Stage 3 — Prevention and obligations

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`.

## Evidence matrix

| Concern | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Upkeep state | `src/farmbench/engine/upkeep.ts` | source-verified | Upkeep backlog is state-backed. |
| Upkeep comparison | `src/farmbench/engine/upkeep-compare.ts` | source-verified | Deferred upkeep carries cost. |
| Payroll/tax | `src/farmbench/engine/tax.ts`, `src/farmbench/engine/workforce.ts` | source-verified | Obligations post through the ledger. |
| Night rent | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | source-verified | Rent is a real Night posting. |
| Insurance billing | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` | source-verified | Premium posts on renewal day. |

## Trace

- Registration/availability: upkeep/tax/labour tools are phase-gated `M/A/E`.
- Engine mutation: `complete_upkeep` reduces backlog; `defer_upkeep` records deferral.
- Scheduler/Night: finance Night posts rent and insurance premium.
- Persisted state: `finance`, `structures` condition, `insurance.policies`.
- Observation: `get_upcoming_obligations` reads the same state the Night posts from,
  so preventive spending and filings change realized exposure rather than intent.

## Verdict

**Fully functional (source-supported).** Prevention flows into persisted condition
and the payable wall is the same state the Night pass consumes. Runtime not re-probed.
