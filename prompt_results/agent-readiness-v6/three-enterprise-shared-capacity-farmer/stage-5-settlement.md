# Stage 5 - Settlement

Each enterprise's output mints and settles once, the shared costs are allocated once, and NAV holds all three asset buckets with no double count.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | Enterprise settlement tools in their domain registries; `computeNav`/`computeNavSnapshot` for NAV (`src/farmbench/engine/facade.ts:399`). |
| Reachable | pass | Each enterprise settles through its own tool action. |
| Executed | pass | Individual enterprise handlers mutate and post their own revenue. |
| Effective | partial | Shared costs are posted once (correct total) but not allocated to enterprises (F105-01). Per-enterprise profit is therefore not derivable. |
| Observable | pass | Enterprise status and NAV readouts. |
| Settled | partial | The land-enterprise NAV double count is documented as removed in the prompt's implementation notes; this audit did not re-derive every NAV bucket line by line. |
| Repeatable | pass | Second season uses the same settlement tools. |

## Full trace

- Public tool / action: per-enterprise settlement tools; `computeNav` / `computeNavSnapshot`.
- Handler: enterprise registries; `facade.ts:399`.
- Engine mutation: enterprise-specific output minting.
- Scheduler / Night caller: `dailyLaborCycle`.
- Persisted state / invariants: inventory lots, asset values, power state.
- Observation / alert: NAV snapshot and enterprise readouts.
- Ledger / NAV: per-enterprise revenue; shared cost at farm level (`power-system.ts:356-372`).
- Source symbol: `src/farmbench/engine/scoring.ts#computeNav` (referenced), `src/farmbench/engine/facade.ts#computeNavSnapshot`.
- Evidence class: source-verified for the existence of the NAV entry points; partial for the full bucket-by-bucket basis.

## Notes

- The prior F105-01 remains open: there is no `enterpriseId`/work-order key on the shared-asset ledger postings, so fuel and wear cannot be attributed to the three contending enterprises.
