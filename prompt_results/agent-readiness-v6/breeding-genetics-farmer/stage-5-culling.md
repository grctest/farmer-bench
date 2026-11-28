# Stage 5 — Culling — breeding and genetics farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=sell\|auction`, `send_to_processing` | herd, price/transport args | manageLivestock + markets registries | state-derived cull class/value; caller price rejected; `livestockSaleGate` applies movement/withdrawal/welfare gates | receivable/cash at settlement | fees and standstill disclosed | source-verified |

## Complete trace

Cull class and value come from state (`defaultCullPriceCentsPerHead`), with genetics premium/discount applied by `geneticsBookValueAdjustment` where the auction path consumes it. `livestockSaleGate`, `arrivalStandstill`, quarantine, withdrawal, movement certificate and welfare gates apply across outlets. No parity finding.
