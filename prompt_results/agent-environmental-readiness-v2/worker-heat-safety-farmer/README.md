# Worker heat-safety farmer — re-audit (current source)

Verdict: **MOSTLY WORKS — 5 findings** (2 medium, 3 low). The safety loop is live end-to-end: heat, strain, PPE and certification all reach worker injury rolls and settled cash; the suspected "notice-only" seam is resolved. Residual gaps are around which weather clock feeds the hazard, PPE status parity, and owner-capability coupling.

Evidence labels: `[source-verified]` = direct current-source read with live-caller chain; `[runtime-probed]` = fixed-seed inline probe of current `src/`; `[committed-artifact]` = published design/result artifact.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Works |
| 2 Heat response | [02-heat-response.md](02-heat-response.md) | Works with seam |
| 3 Strain & mitigation | [03-strain-and-mitigation.md](03-strain-and-mitigation.md) | Works, telemetry mismatch |
| 4 Assignment gate | [04-assignment-gate.md](04-assignment-gate.md) | Works |
| 5 Outcome | [05-outcome.md](05-outcome.md) | Partial (owner capability) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 5 ranked findings |

Docs grounding this audit: `lat.md/environmental-systems.md#Worker safety`, `lat.md/weather.md#Daily weather`, `lat.md/weather.md#Work windows`, `lat.md/compliance-trade.md#Employment compliance and PPE`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/tool-catalog.md#Machinery and labor`, root `README.md`. [committed-artifact]

Harness: no live model provider invoked. Pure functions probed with `node --experimental-strip-types` on fixed seed `'1'`; full dispatcher probes not run because `bun` is absent in this environment (root `README.md` requires Bun; no live provider authorized). [source-verified]
