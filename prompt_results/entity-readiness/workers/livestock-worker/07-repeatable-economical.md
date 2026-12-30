# Gate 07 — Repeatable and economical

Pass criteria: a second cycle or equivalent season path works, guard paths fail safely, and a
fixed-seed 365-day run can reach terminal state without harness faults. Technical support and
economic viability are reported separately.

| Check | Result | Evidence |
|---|---|---|
| Resource repeat-settlement | wages, comp, penalties settle on the single Night pass + `pay_payroll` | source-verified |
| Durable across ticks | roster, completions, bedding age, specialty, performance persist in state | source-verified |
| Guard paths fail safely | wage band, skill/specialty, availability, cash (manual path), feed/water prerequisites refuse without state change | source-verified |
| Guard-path gaps | night completion has no cash/cost gate (LW-01); `run_round` can be looped to burn cash (LW-03) | source-verified |
| 365-day fixed-seed run | **not run** | no `runtime-probed` claim |
| Second-season persistence | **not run**; persistence is asserted from state shape only | not verified |
| Economic viability | **not evaluated**; no seed, no terminal state, no claim | not verified |

- Source arithmetic: the livestock band caps wages at 2,800c/hr; a roster of the 11 duties
  averages a few hours a day and fits a single hired hand's 1.5× shift band in the common case,
  but the night-path cost omission (LW-01) makes any season accounting using rostered health
  duties artificially cheaper than the manual path.
- Technical support result and economic result are reported separately and no profitability
  claim is made from the scripted reference or a single seed.

Verdict: **not verified** for repeatability/economics (no probe); source-verified defects
LW-01 and LW-03 block an economical claim.
