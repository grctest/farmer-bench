# Testing prompt: The advisory-mirage farmer

Fixed-seed runtime re-audit for `prompts/testing_prompts/45-advisory-mirage-farmer.md`. Re-derived on 2026-12-29 from the current tree with dispatcher/engine probes (seed `1`) and a published seed-`3` proxy-lane replay.

## Verdict

**PASS with one medium documentation/integration gap — no advisory-only output produced a hidden cash or NAV credit.**

All five prompt checks were exercised at runtime: event response, standalone power surplus, survivor/genetics projections, advisory cells and grid summary, and the proxy lanes. The sale redirect path was also probed. Every advisory-only helper either has no settlement caller or is read-only; the one exception is that `sprayDepositCell` is wired into the live grid tick and can lower NAV through cell quality, contradicting its "advisory-only / no live caller" documentation. That is a settlement debit, not a hidden credit.

## Evidence summary

| Advisory path | Result | Evidence class |
|---|---|---|
| Event response score | PASS — no NAV/cash credit; only playbook action costs posted | runtime-probed + source-verified |
| Standalone power surplus | PASS — no cash; requires meter and `settlePowerExport` | runtime-probed + source-verified |
| Survivor / genetics projections | PASS — state hash, cash and NAV unchanged | runtime-probed + source-verified |
| Advisory kernels / grid summary | PARTIAL — grid tool read-only; spray kernel is live on the grid tick (doc drift) | runtime-probed + source-verified |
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
