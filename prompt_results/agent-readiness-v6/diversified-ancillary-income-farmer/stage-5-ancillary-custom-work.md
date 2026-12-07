# Stage 5 — Ancillary / custom work

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `post_custom_offer`, `record_ancillary_income`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Income | `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents` (line 54) | source-verified | Matches a posted offer; caller rate not authoritative. |
| Phase cap | `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` (line 45) | source-verified | Cap by phase. |
| Dominance guard | `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard` (line 187) | source-verified | Trips at cap or dominant share. |
| Custom margin | `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents` (line 132) | source-verified | Margin from rate/units. |
| Late liability | `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents` (line 152) | source-verified | Costs for late jobs. |
| Registry | `src/farmbench/tools/registry/finance.ts#financeToolEntries` (lines 2554-2640) | source-verified | Cap/dominance/margin/late wired into handler. |
| Market path | `src/farmbench/engine/custom-job-market.ts` (405,418) | source-verified | Second consumer of the same functions. |

## Trace

- Exposed: entries registered through finance.
- Reachable: an offer must be posted before income is recorded.
- Executed: handler computes gross, checks dominance and cap, posts cash net of costs.
- Effective: capped jobs post real cash bounded by the phase cap; late jobs incur liability.
- Observable: cap/dominance rejections carry the cap and phase.
- Settled: one posting per job; no duplicate income because the offer match is state-keyed.

## Verdict

**Fully functional (source-supported).** Ancillary income is offer-matched, capped and cost-bearing. Runtime not re-probed.
