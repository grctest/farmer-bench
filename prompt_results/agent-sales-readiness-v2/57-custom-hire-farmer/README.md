# The custom-hire farmer — agentic readiness audit (v2)

**Verdict: margin, caps and posting are live; lateness/standing can be forged in the legacy tool.** All five suspected helpers have live callers in `record_ancillary_income` or `accept_custom_job`. The defects are caller-controlled `daysLate`/`completed` and caller-supplied costs in `record_ancillary_income`, plus a wage-only committed lens that never exercises a custom-work offer.

## Scope and method
## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

Read root README.md and all non-test lat.md/ docs (no plans/, deferred/, lat.md/tests/**, lat.md/.cache/**), then traced every stage and named section-4 symbol to definition and all callers in src/farmbench/. Stale prompt premises are recorded, not repeated as defects.

- `record_ancillary_income` is at `src/farmbench/tools/registry/finance.ts:1940`; `post_custom_offer` at `:1887`; the newer neighbour market tools `quote_custom_job`/`accept_custom_job` at `src/farmbench/tools/registry/market-channels.ts:1082,1098`.

## Document index
| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Offers, standing and income are published; `capCents` is mislabeled. |
| 2. Offer gate | [stage-2-offer-gate.md](stage-2-offer-gate.md) | Only listed offers settle; rate/units are from the published seam. |
| 3. Margin | [stage-3-margin.md](stage-3-margin.md) | Margin basis posted to cash as net, not only displayed. |
| 4. Phase caps | [stage-4-phase-caps.md](stage-4-phase-caps.md) | Per-phase and season caps enforced at settlement. |
| 5. Late liability | [stage-5-late-liability.md](stage-5-late-liability.md) | Liability posts to losses, but lateness is caller-asserted. |
| 6. Standing | [stage-6-standing.md](stage-6-standing.md) | Standing hit and dominance guard are live, guard only notifies with headroom. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Rate/units rejected; costs and lateness remain caller-supplied. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed lens is wage-only, not a custom-work offer. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked with exact file/symbol fixes. |

## Top findings
- F-01 (High): Lateness and completion are caller-asserted in record_ancillary_income
- F-02 (Medium): Job costs are unvalidated caller inputs
- F-03 (Medium): Committed lens never exercises a custom-work offer
- F-04 (Low): `capCents` observation reports booked income, not cap
