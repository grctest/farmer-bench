# Greenhouse (protected-cultivation seam) — agentic readiness audit (individual entity)

Entity: the `greenhouse` protected-cultivation seam ("Greenhouse"). This is one narrow, source-first, read-only audit of a single field-local `field.greenhouseClimate` seam and its distinct protected-cultivation structure assets — not a whole-farm season. In scope: the field-seam-vs-structure distinction, `manage_greenhouse`/`greenhouseToolEntries`, `enableGreenhouseClimate`/`setGreenhouseClimate` setpoints, night advance, `greenhouseDiseaseFactor`, scouting and beneficial releases as IPM actions, climate/energy/water cost of transplants, storm/flood exposure, postharvest and direct sale, failure/recovery, structure resale/NAV, and a second cycle. Runtime dispatcher probes were **not authorized**; no `bun test`, full check chain, or live provider was run. Nothing outside this folder was modified.

## Bottom line

| Result | Verdict |
|---|---|
| Overall | **Partially functional** (source-verified; runtime not re-probed) |
| Technical support | **Partially functional** — the seam is created, set, advanced nightly, drifts humidity, charges energy, applies a real quality penalty and is settled/scored; but there is **no climate-disable path**, no controller breakdown/service path, scouting is observation-only, beneficial species/crop validation is missing, and several prompt-named symbols are absent |
| Economic viability | **Not verifiable** — no authorized fixed-seed run; source arithmetic shows very high nightly energy cost and cannot establish greenhouse profitability on any seed |

Finding counts: **Critical 1 · High 2 · Medium 7 · Low 3** (13 total).

Top findings: GH-01 (selling a protected structure leaves the climate/structure field seams live — no disable path), GH-02 (no greenhouse controller failure/service/breakdown path at all), GH-03 (beneficial release has no active-crop or species-to-crop gate and silently coerces an invalid id), GH-04 (scouting `stickyCount` is observation-only), GH-05 (weather/degree-hour disease path is observation-only; settlement reads stored humidity).

## Stage index

| Stage | Document | Stage verdict |
|---|---|---|
| 1 — Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Partially functional |
| 2 — Capability and compatibility | `stage-02-capability-compatibility.md` | Partially functional |
| 3 — Best and worst conditions | `stage-03-best-worst-conditions.md` | Partially functional |
| 4 — Settings and calibration | `stage-04-settings-calibration.md` | Partially functional |
| 5 — Operation and capacity | `stage-05-operation-capacity.md` | Partially functional |
| 6 — Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | **Not functional** (no failure path) |
| 7 — Repair and parts | `stage-07-repair-parts.md` | Partially functional |
| 8 — Winter, cold and storm exposure | `stage-08-winter-cold-storm.md` | Partially functional |
| 9 — Interaction with crops, livestock and storage | `stage-09-crop-livestock-storage.md` | Partially functional |
| 10 — Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional |
| 11 — Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional |
| 12 — Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (economics not verifiable) |

Each stage document carries an evidence matrix, the full `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants` trace with exact `file:line` symbols, a seven-gate assessment and a stage verdict.

## Supporting documents

- `findings-and-fixes.md` — 13 ranked findings, each with an exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — evidence policy, persona parameters, gate application, trace coverage and limitations.

## Evidence policy

`source-verified` = current `src/` read directly; `committed-artifact` = design docs/reference baselines (dated, not proof of current runtime); `runtime-probed` = none. All runtime-dependent claims are marked **not re-probed**. Persona parameters (seed 1 selected but not executed, `standard` ruleset, canonical opening, 365-day horizon) are recorded in `verification.md`. A source-only audit establishes defects or impossibilities but never claims runtime success.

## Scope guardrails observed

Field-crop genetics, livestock nutrition, grain-elevator and processing-line internals were not audited except where greenhouse transplants/produce touch a field stand, buyer, bin or water source. The field-seam-versus-structure distinction and the live disease/IPM mechanics were proved from source, not accepted from documentation. No farmer home/family/succession content was treated as in scope.
