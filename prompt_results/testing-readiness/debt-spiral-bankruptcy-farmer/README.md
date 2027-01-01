# Testing prompt: The debt-spiral / bankruptcy farmer

Audit report for `prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md`, re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree with fixed-seed programmatic probes.

## Verdict

**Implemented and verified** — the insolvency path fails closed at the terminal gate (credit gates, distress, Night settlement, bankruptcy reason, forced-liquidation scoring, dispatcher block and liquidation/discharge all behave as documented). The original audit (2026-12-28) recorded six findings: four behavioural gaps in underwriting enforcement and covenant/default consequences plus two low-severity observability mismatches. All six (F1–F6) are now enforced in the current tree and verified by regression tests; no path was found that lets an insolvent farm continue silently past the documented terminal thresholds. See the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md).

- Technical support: all prompt-cited source symbols and `lat.md` anchors resolve; all cited files exist.
- Economic result: probed with `createRun({ seed: 1 })`, direct tool invocation and engine calls; no live model provider was used.

## Evidence summary

| Area | Evidence class | Result |
|---|---|---|
| Credit gates (`creditDecision`, rating, availability, emergency cap) | `runtime-probed` | Pass, with F1/F2 |
| Covenants & collateral (`checkLenderCovenants`, lien guards, rollover) | `runtime-probed` | Pass, with F4 |
| Distress (overdraft, term/micro interest) | `runtime-probed` | Pass, with F6 |
| Payables (`upcomingObligationItems`, `project_cash_flow`) | `runtime-probed` | Pass, with F5 |
| Night settlement order and once-only posting | `runtime-probed` | Pass |
| Terminal path (`bankruptcyReason`, scoring, dispatcher, FSA) | `runtime-probed` | Pass |
| Recovery (gate clearing) | `runtime-probed` | Engine pass; dispatcher terminal by design |

All six findings recorded below are closed: the underwriting gap (F1), the term-loan debt/DSCR gap (F2), the term-loan servicing draw ceiling (F3), the covenant-default enforcement and frozen-line consequence (F4), the cash-flow projection credit ceiling (F5), and the separate overdraft distress clock (F6). Regression coverage lives in `tests/unit/engine/debt-spiral-underwriting.test.ts`.

Baseline unit coverage re-run and green: `emergency-micro-loan`, `covenant-marker-cure`, `finance-night-wiring`, `calibrated-finance` — 33 pass, 0 fail.

## Report contents

- [credit-and-collateral.md](credit-and-collateral.md) — credit gates, covenants, collateral and liens
- [distress-payables-night.md](distress-payables-night.md) — overdraft/interest distress, payable wall and Night composer
- [terminal-path-and-recovery.md](terminal-path-and-recovery.md) — bankruptcy reason, forced liquidation, dispatcher gate and recovery
- [verification.md](verification.md) — probe commands, inputs, recorded gates and codes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes

## Method

- Fixed seed `1` via `createRun({ seed: 1 })`; no live model provider invoked.
- Evidence classes: `runtime-probed` for engine/tool results and unit-test runs; `source-verified` for source-path claims not exercised at runtime.
- Probes were run outside the repo (`/tmp`) and only the report files in this directory were overwritten.
- Docs read for intent: `lat.md/finance.md`, `lat.md/information-programs.md`, `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, plus `README.md`.
