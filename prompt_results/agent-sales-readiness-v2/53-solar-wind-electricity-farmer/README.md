# The solar wind electricity farmer — agentic readiness audit (v2)

**Verdict: largely ready, proxy-only season evidence.** Conversion, weather-derived settlement, cash posting and decommission payment are live through `diversificationToolEntries`. The flat-regardless-of-weather suspicion is stale: settlement reads seeded daily solar/wind subject to a published 40% floor. Gaps are evidence quality and an advisory-only surplus path.

## Scope and method
## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

Read root README.md and all non-test lat.md/ docs (no plans/, deferred/, lat.md/tests/**, lat.md/.cache/**), then traced every stage and named section-4 symbol to definition and all callers in src/farmbench/. Stale prompt premises are recorded, not repeated as defects.

- `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:92`) is spread into the dispatcher at `src/farmbench/tools/registry.ts:187`.

## Document index
| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Energy counts, weather and status observable; native contract-term slice thin. |
| 2. Weather signal | [stage-2-weather-signal.md](stage-2-weather-signal.md) | Real seeded solar/wind consumed by settlement, with a 40% flat floor. |
| 3. Conversion | [stage-3-conversion.md](stage-3-conversion.md) | Real capital debit, structure, field seam and decommission payable. |
| 4. Economics | [stage-4-economics.md](stage-4-economics.md) | Capital/revenue/payback/NAV terms published and consumed. |
| 5. Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Cash/other_income posted once per site-year. |
| 6. Tools | [stage-6-tools.md](stage-6-tools.md) | Tools exposed and reachable; caller prices rejected. |
| 7. Liability | [stage-7-liability.md](stage-7-liability.md) | Decommission debits cash on explicit retire, not automatically. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed lens is an injected proxy; no probe run. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked with exact file/symbol fixes. |

## Top findings
- F-01 (Medium): committed season evidence is an injected proxy, not an energy sale.
- F-02 (Medium): 40% contracted floor keeps part of revenue flat.
- F-03 (Low): decommission pays only on explicit, all-site retirement.
- F-04 (Low): no fixed-seed probe was runnable.
