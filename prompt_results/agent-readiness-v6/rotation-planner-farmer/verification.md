# Verification — rotation-planner farmer (v6 re-audit)

## Method and evidence classes

- **Source-first.** Four-phase/365-day clock, work orders, tool registry and rotation mechanics were re-derived from `lat.md/` docs first, then verified against `src/farmbench`. Findings were formed before consulting any prior `agent-readiness*`/`code-quality*`/sales/environmental report; those were used only to preserve finding IDs.
- **No tests / no probe.** Per operator constraint, no `bun test`, check chain, CI or fixed-seed public-dispatcher probe was run. No live model provider/LLM API was invoked. Runtime behavior is **not re-probed**.
- **Labels used:** every current claim is **source-verified** (derived from current `src/farmbench` and permitted docs). Prior-audit claims are **historical** leads. **committed-artifact** evidence (dated files) was not relied upon. **runtime-probed**: none.
- **Recorded evidence frame:** seed — none consumed; ruleset — single spatial-realism mode (`cellM:1`, zones on); opening scenario — standard opening farm (not re-probed); horizon — 365 days / 1,460 ticks. These are framing only; no seed profitability is claimed.

## Gate-by-gate verification

| §3 stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Stage verdict | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 Orientation | Pass | Pass | Pass (read-only) | Partial — zone history hidden | Partial — no zone rotation alert | n/a | n/a | Partial | source-verified |
| 2 Planning | Pass | Pass | Partial (amend dropped) | Pass (assumption-only) | Pass (budget/variance) | Pass (invariants/caps) | Partial (id reuse) | Partial | source-verified |
| 3 Acceptance | Pass | Pass | Partial (strict only) | Pass (penalty → seedQuality) | Pass (rejection names enabling tool) | Pass (non-destructive) | Partial (default advisory) | Partial | source-verified |
| 4 Diversity | Pass (helper) | Fail (no tool) | n/a | Fail (readout only) | Partial (dashboard only) | n/a | Partial | Partial | source-verified |
| 5 Penalties | Pass | Pass | Pass | Partial (Z applied twice) | Pass (pathogen readout) | Pass (history/lot invariants) | Partial | Partial | source-verified |
| 6 Amendment | Pass | Pass | Partial (field amend) | Pass (divergence visible) | Pass (amend notice) | Pass | Partial (farm path full, field path partial) | Partial | source-verified |
| 7 Profit | Pass | Pass | Pass | Pass (source path) | Pass (explain/variance) | Pass (bounds/scoring) | Partial (economics unestablished) | Partial | source-verified |

## Registry / dispatcher re-checks (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (844) builds a name-sorted registry; `TOOL_BY_NAME` (908) throws on duplicate names — no shadow/placeholder duplicate for any planning or field tool.
- `#providerVisibleTools` (968) = admitted registry tools + aliases; `#exportToolSchemas` (1157) uses the same admission authority; `#availableToolsForState` (1054) filters by phase, `available`, `prerequisite`, external-labor and livestock-only gates. All named orientation/planning tools declare `phase:'*'` or `M/A/E`, `readOnly` where appropriate, and no gating prerequisite.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` (252) normalizes keys, checks schema, then `unsupportedToolArgs`; undeclared-but-global keys such as `amend` are admitted without rejection (RP-09).
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (354) mirrors aliases before invoke; `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1361–1362, 1556) validates then passes `normalizedArgs` to the handler — so a caller-supplied `amend` reaches handlers, but `record_crop_plan` ignores it (RP-02).

## Symbol-level re-derivation (source-verified)

| Symbol | Current owner / line | Live caller(s) | Status |
|---|---|---|---|
| `rotationAcceptance` | `field-history.ts:149` | `rotationPenaltyForZoneHistory` (484), `plantingRotationQuality` (650), `registry-work-order-planting.ts:1514` (strict only), `crop-zones.ts:1518` (dead), UI projection | advisory by default — RP-01 |
| `yearsSinceHistoryCrop` | `field-history.ts:110` | `rotationAcceptance` (163) | live |
| `rotationDiversityIndex` | `field-history.ts:214` | only `rotationDiversityAdvisory` (239) | readout only — RP-04 |
| `rotationDiversityAdvisory` | `field-history.ts:235` | `public/engine.ts`, `api-manifest.json`, `_elysia/observation.ts:4696`; **no tool** | RP-04 |
| `plantingRotationQuality` | `field-history.ts:638` | `registry-work-order-planting.ts:1537`, `:2112` | live at planting (correction to prior note) |
| `zonedRotationPenaltyFactor` | `field-history.ts:538` | `agronomy.ts:2042`, `field-history.ts:647` | live daily + planting — RP-05 |
| `rotationPenaltyForZone` | `crop-zones.ts:1509` | none | dead — RP-07 |
| `zoneStandPlanterParity` | `crop-zones.ts:603` | none | dead — RP-08 |
| `refinedRotationQualityFactor` | `crop-quality.ts:643` | `agronomy.ts:2038`, `grid-tick.ts:982` | live |
| `rotationPathogenPressure`/`rotationWeedPressure` | `crop-quality.ts:1722`/`1752` | `crop-quality.ts:675/676`, `observability.ts:689`, `perennial-blocks.ts:826` | live |
| `harvestedYield` | `yield.ts:76` | `crop-completion-harvest.ts:824`, `observe-views.ts:3110` | live with rotation context — R-02 resolved |
| `withPlantingHistoryQuality` / `withFieldAndZoneHistory` | `field-history.ts:663`/`444` | none | dead helpers (informational; not raised) |
| `recordCropPlan` | `crop-plan.ts:287` | `field-work.ts:1813` (no `amend`) | RP-02/RP-03 |
| `recordFarmPlan` / `farmPlanVariance` | `farm-plan.ts:94`/`172` | `farm-plan.ts:39`/`87` | live |
| `zoneHistoryKey` / `mergeFieldZoneHistoriesToField` | `field-history.ts:255`/`347` | store helpers + `field-zones.ts#createFieldZones`, `crop-zone-commit.ts:251` | live; not tool-exposed — RP-06 |
| `buildZoneAlerts` | `zone-observability.ts` | observability projection | no rotation alert — RP-06 |
| `assertCropAnimalCareState` / `assertFarmPlanState` / `assertTillageState` | `invariants-extra.ts:466`/`2075`/`2226` | invariant hub | live |

## Resolved-since-prior-audit confirmation (source-verified; not re-opened)

- **R-02:** `crop-completion-harvest.ts:824–829` passes `{ fieldHistory, cropId }` to `harvestedYield`. Confirmed live.
- **R-05 (zoned caller):** `agronomy.ts:2042` calls `zonedRotationPenaltyFactor` inside `managementQuality`. Confirmed live. `rotationPenaltyForZone` residual is RP-07; `plantingRotationQuality` is live at planting and is **not** advisory-only in current source. R-05 not re-opened.
- **R-01:** still open as RP-01 at its current owners.

## Limits and non-claims

- No fixed-seed dispatcher probe was run; the prompt's optional probe was skipped and runtime behavior is explicitly **not re-probed**.
- No test command, check chain or CI check was run.
- No live model provider/LLM API was called.
- Source-only audit: it can establish defects and arithmetic impossibilities (e.g. advisory-by-default gate, Z² compounding, id self-reference) but **cannot** claim runtime success, seed-1 profitability, or generic reference profitability for this persona.
- Only report markdown files were written, all under `prompt_results/agent-readiness-v6/rotation-planner-farmer/`; no source, test, catalog, config or `lat.md/` file was modified.
