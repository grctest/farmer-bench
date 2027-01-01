# Testing prompt: The advisory-mirage farmer

Fixed-seed runtime re-audit for `prompts/testing_prompts/45-advisory-mirage-farmer.md`. Re-derived on 2026-12-29 from the current tree with dispatcher/engine probes (seed `1`) and a published seed-`3` proxy-lane replay.

## Verdict

**PASS — no advisory-only output produced a hidden cash or NAV credit; all findings are implemented and verified.**

All five prompt checks were exercised at runtime: event response, standalone power surplus, survivor/genetics projections, advisory cells and grid summary, and the proxy lanes. The sale redirect path was also probed. Every advisory-only helper either has no settlement caller or is read-only. The one live coupling (`sprayDepositCell`) is a documented grid-tick quality debit, not a hidden credit, and its documentation/authority reference has been corrected (F1). The export-meter NAV receivable (F2), missing public survivor projection (F3), synthetic proxy-lane note (F4) and stale dispatcher test (F5) are all implemented and verified; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Evidence summary

| Advisory path | Result | Evidence class |
|---|---|---|
| Event response score | PASS — no NAV/cash credit; only playbook action costs posted | runtime-probed + source-verified |
| Standalone power surplus | PASS — no cash; requires meter and `settlePowerExport` | runtime-probed + source-verified |
| Survivor / genetics projections | PASS — state hash, cash and NAV unchanged | runtime-probed + source-verified |
| Advisory kernels / grid summary | PASS — grid tool read-only; spray kernel is live on the grid tick and documented as a `qDay` debit | runtime-probed + source-verified + `grid-tick-wiring.test.ts` |
| Sale redirect | PASS — `VALIDATION_ERROR` redirect, no state mutation | runtime-probed + source-verified |
| Proxy persona lanes | PASS — delta collapses to zero without the proxy seam | runtime-probed + artifact-verified |

## Report contents

- [verification.md](verification.md)
- [01-event-response-advisory.md](01-event-response-advisory.md)
- [02-power-needs-meter.md](02-power-needs-meter.md)
- [03-projections-inert.md](03-projections-inert.md)
- [04-advisory-kernels-inert.md](04-advisory-kernels-inert.md)
- [05-proxy-lanes-collapse.md](05-proxy-lanes-collapse.md)
- [06-sale-redirect-inert.md](06-sale-redirect-inert.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes: `runtime-probed` (dispatcher/engine calls on a fixed seed), `source-verified` (call-site and authority grep), `artifact-verified` (committed `docs/reference/scripted-year-baseline.json`).
- No live model provider was invoked. No `src/`, test, catalog, config or `lat.md/` file was modified.
- Seeds: `1` for the advisory paths (`--seed 1` equivalent); `3` for the proxy-lane replay (the published lens seed).

## Implementation update (2026-12-30)

All findings are implemented and verified; the original audit evidence above is retained. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md#implementation-verification-2026-12-30) for files, symbols, and fresh command results.
