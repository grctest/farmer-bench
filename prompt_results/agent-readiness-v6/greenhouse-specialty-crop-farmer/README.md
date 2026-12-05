# Greenhouse / protected high-value crop farmer — source audit (v6)

## Verdict
- **Overall: Partially functional**
- **Technical support: Partially functional** (source-verified live loop with High/Medium defects below)
- **Economic viability: Not verifiable** — no fixed-seed 365-day protected-cultivation margin is established by source alone; GRH-01 (historical lead, re-verified open on economics) remains unproven. This audit did **not** re-probe runtime.

## Audit frame
- Persona: greenhouse/nursery specialist; builds a protected structure, runs `manage_greenhouse` nightly, raises transplants, plants high-value catalog crops, scouts sticky cards, releases beneficials, harvests, wash/pack/cool/grade, sells direct/specialty. No livestock/bees/grain/processing factory.
- Recorded persona parameters: seed `farmer-bench-07-proposed` (proposed only, not executed), ruleset: single shipped ruleset (`README.md`: no `--ruleset` flag), opening: default opening scenario, horizon: 365 days. No runtime claim is made from these parameters.
- Evidence classes: **source-verified** = current code traced; **historical** = prompt-note lead re-checked; **committed-artifact** = README/CHANGELOG prose; **runtime-probed** = none (operator constraint: no shell/tests/providers).
- Lat coverage: headings + relevant sections of all direct `lat.md/*.md` files named by the prompt that exist (`crops`, `crop-operations`, `precision-agronomy`, `compliance-trade`, `marketing-channels`, `weather`, `environmental-systems`, `finance`, `finance-night`, `scoring`, `tool-catalog`, `tool-plumbing`, `tool-domains`, `tools`, `information-programs`, `spatial-realism`, `spatial-internals`, `land-water`, `enterprise-economics`, `community-welfare`), plus `README.md`/`CHANGELOG.md`. Prompt-named `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` do **not** exist as direct files (glob-verified) — see GRH-07 (Low).
- Dispatcher spine (source-verified): `tools/registry.ts#TOOL_REGISTRY` (duplicate names throw via `TOOL_BY_NAME`), `providerVisibleTools` (non-placeholder), `exportToolSchemas`, `availableToolsForState` (phase + `available`/`prerequisite`), `runner/dispatcher.ts#invokeToolCore` → `normalizeToolArgKeys` → `runner/tool-validation.ts#validateToolArgs` → handler.

## Index
- [01 Orientation](01-orientation.md) — Partially functional
- [02 Capital/setup](02-capital-setup.md) — Partially functional (double-energy finding)
- [03 Transplants](03-transplants.md) — Partially functional
- [04 Planting and tending](04-planting-tending.md) — Partially functional
- [05 Harvest and postharvest](05-harvest-postharvest.md) — Partially functional
- [06 Sale and profit](06-sale-profit.md) — Partially functional technical / Not verifiable economic
- [Findings and fixes](findings-and-fixes.md) — GRH-01…GRH-08, severity-ranked, with proposed positive+negative regressions (none executed)
- [Verification](verification.md) — symbol/caller checks performed, items Not verifiable

## Top findings
| ID | Sev | Finding (short) | Exact symbol |
|---|---|---|---|
| GRH-01 | High | No fixed-seed protected margin; capital+energy repayment unproven (historical, still open) | `engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#buildProtectedStructure` |
| GRH-02 | High | Climate-managed structure can be charged both flat protected energy and climate energy in one Night | `engine/automation.ts#runNightAutomations` vs `engine/greenhouse-climate.ts#advanceGreenhouseNight` |
| GRH-03 | High | Advertised protected yield multipliers (1.35/1.18…) are clamped into a `[0,1]` quality channel, so >1 benefit cannot materialise as published | `engine/agronomy.ts#createAgronomySystem` physicalQuality clamp; `protected-cultivation.ts#protectedYieldFactor` |
| GRH-04 | Medium | Postharvest `valuePremiumPct` mostly raises book value; cash at sale is capped by `settledLotPriceCents` at grade-adjusted market price | `engine/postharvest.ts#processHarvestLot`; `engine/market-sale-paths.ts#settledLotPriceCents` |
| GRH-05 | Medium | Transplant catalog is only 6 crops; high-value greenhouse crops outside it cannot use the transplant loop | `engine/transplants.ts#TRANSPLANT_CROPS` |
| GRH-06 | Medium | Observation `diseaseFactor` uses stored-humidity curve, settlement uses weather-blended + degree-hour factor — reads disagree | `engine/observe-views.ts` greenhouse block vs `greenhouseSettlementDiseaseFactor` |
| GRH-07 | Low | Prompt-named lat map files absent; `greenhouseAlerts` humidity/scout alerts lack `enablingTool` | `engine/greenhouse-climate.ts#greenhouseAlerts` |
| GRH-08 | Low | `build_postharvest_line` id `POST-<year>-<lines.length+1>` is length-derived (fragile if lines ever pruned) | `engine/postharvest.ts#buildPostharvestLine` |
