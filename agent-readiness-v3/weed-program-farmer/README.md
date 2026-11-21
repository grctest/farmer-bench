# Agent readiness review (v3) — the weed-program farmer

Fresh re-analysis of whether an AI agent whose edge is **clean fields without treadmill chemistry** — managing the weed seedbank, herbicide carryover, same-mode resistance, mechanical control, tillage and rotation within label rules — can run a complete 365-day season through FarmBench's public tool surface and turn a profit.

This is a genuine re-derivation against **current** source and new fixed-seed (`1`) dispatcher probes, not a copy of a v1/v2 audit (none exist for this scenario) and not a copy of the sibling `agent-readiness-v3/ipm-scout-farmer/` audit. That sibling and `agent-readiness-v3/sprayer-hygiene-farmer/` were skimmed for context only. Every status below was re-tested this session; symbols and line numbers were verified against the files as they exist now.

## Scope

- **In scope:** the four-phase / 365-day clock, the public tool registry and dispatcher, field work orders, and the full loop: orientation → seedbank/carryover → mode rotation → mechanical control → tillage/rotation → label gates → season profit.
- **Out of scope:** insect/disease thresholds, fertility math, irrigation, marketing and livestock except where a weed decision directly changes them; the farmer's home life and succession.

## Method

1. Read every non-test `lat.md/*.md` doc (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`, with special attention to `crops.md`, `compliance-trade.md`, `precision-agronomy.md`, `land-water.md`, `tool-domains.md` and `tool-catalog.md`.
2. Checked for a related v1/v2 folder: none exists for this scenario. Skimmed the v3 `ipm-scout-farmer` and `sprayer-hygiene-farmer` audits for context only; no v1/v2 line numbers were trusted.
3. Adopted the persona with fixed seed `1`, using `createRun` → `createSession` → `invokeTool` through the public dispatcher (no live model provider). Probes written to `/tmp/opencode/probe-weed-*.ts`, run with `/workspace/.tools/bun` from `/workspace/farmer-bench`:
   - `probe-weed-discover.ts` — tool exposure and generated argument schemas (401 tools);
   - `probe-weed-info.ts` — opening inventory, machines, planting window;
   - `probe-weed-stages1.ts` / `stages2.ts` — field-status and observation shape, seedbank/carryover trajectory, free scouting;
   - `probe-weed-stages3.ts` / `stages4.ts` — mechanical weeding, tillage-system conflict, scouting visit, mode rotation, REI/buffer;
   - `probe-weed-profit.ts` — three full 365-day seasons (no control / rotation+mechanical / treadmill chemistry).
4. Traced each stage in section 3 for **exposed / reachable / functional** behavior (real state mutation and settlement, not a no-op or notice-only), and verified the section-4 source files and their live callers.
5. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`, verified this session.

World model in one paragraph: a run is 365 days × 4 phases driven only through phase-gated tools (`lat.md/simulation.md#Phase clock`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Field work goes through work orders bound to a machine/operator or queued, then advanced by a capacity-bounded scheduler (`lat.md/scheduler.md#Work orders`). Soil memory (seedbank, carryover, erosion) is advanced every phase tick for a "managed" field and prices crop quality directly (`src/farmbench/engine/agronomy.ts:691-709`, `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`). `standard` is whole-field; mode-of-action resistance is tracked only in the realism zone spray path. The reference year is explicitly not proven profitable (`README.md:3-7`).

## Bottom line (FRESH)

**What works now:**

- Seedbank and carryover are **real, settled state**, not notices. `advanceWeedSeedbank`/`decayHerbicideCarryover` run in the nightly agronomy pass (`src/farmbench/engine/agronomy.ts:691-709`) and reach crop quality through `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts:209`, weed −15%, carryover −10%) and planting injury (`src/farmbench/engine/crop-completion.ts:438`). Probe: one 1.0 L/ac spray drove carryover 0 → 0.191 → 0.022 → 0 over ~40 days (WF-11, FIXED).
- **Tillage policy is wired**: `set_tillage_system` + `start_work_order {operation:'till'}` change residue, compaction and erosion, and a no-till field refuses a till pass with `TILLAGE_SYSTEM_CONFLICT` (`src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`, `#tillagePolicySettlement`, `src/farmbench/engine/crop-operations.ts:991-1055`). Probe: erosion 792.5 → 511.6 kg/ha after reduced-till + pass (WF-12, FIXED).
- **The mechanical ladder gates for real**: `weedToolDecision` + the activation gate refuse a weeder on large weeds (`WEED_TOO_LARGE_FOR_MECHANICAL`) and a hoe on a broadcast crop (`HOE_NON_ROW_CROP`) (`src/farmbench/engine/crop-operations.ts:950`, `src/farmbench/tools/registry-work-order-activation.ts:484-518`). Probe confirmed both.
- **Label REI is a real activation gate** with a logged supervisor override (`src/farmbench/tools/registry-work-order-activation.ts:373-412`), and the economic-threshold spray gate is live (`BELOW_ACTION_THRESHOLD` + `enablingTool`, `src/farmbench/tools/registry/field-work.ts:93-133`). All stage tools are exposed with real arguments across 401 registered tools (WF-14, FIXED).

**What breaks / is cosmetic NOW:**

- **Same-mode resistance is cosmetic in `standard`.** `fieldPestQuality` receives `Math.min(0.5, sprayApplications * 0.05)` — a raw pass count with no product/mode (`src/farmbench/engine/agronomy.ts:817`); the spray gate needs ~18 passes to reach `SPRAY_RESISTANCE_GATE = 0.9` (`src/farmbench/tools/registry/field-work.ts:90,121-132`). `resistanceFactorAfterSpray`/`RESISTANCE_SAME_MODE_TRIP` run only in the realism zone path and even there `sameModeStreak` is a total-spray-count proxy, not mode identity (`src/farmbench/engine/spatial-nutrients-spray-health.ts:725-749`). `projectResistanceTrajectory`, `resistancePenaltyPct` and `scoutingVisibleResistance` have no production callers. Probe: 6 same-mode sprays → 12 pass-credits, yield 922 bu (> no-spray 891 bu); chemistry is not punished for treadmill use (WF-01, High).
- **The seedbank saturates in ~3–4 crop-days**, collapsing the mechanical window. `advanceWeedSeedbank` runs every phase tick at +0.06 per escaped phase (~+0.24/day), so 0 → 1.0 by day 45 after a day-41 planting; the weeder's `small` stage (<0.25) lasts about one day (WF-02, High).
- **Orientation hides the weed state**: neither `get_field_status`, `get_soil_status` nor `buildObservation` expose seedbank, carryover, spray count or resistance; the free `scout_field` ignores `focus` and reports only weeds/insects/disease. Only a paid `scout_field_visit focus:'weed'` returns a noisy seedbank (WF-04, Medium).
- **Mechanical economics are advisory-only**: the 800¢/ac weeder and 1,400¢/ac hoe prices in `WEED_TOOL_ECONOMICS` are never charged; weeding pays only ordinary fuel/wear (WF-05, Medium).
- **Standard label checks are recorded, never blocking** (stage ladder, buffer, drift, pollinator); blocking exists only for realism zoned sprays (WF-06, Medium). The documented `bufferM` spray-ticket argument is rejected by the closed schema (WF-09, Medium).
- **Rotation-diversity and multi-season helpers are dead**: `rotationDiversityIndex`, `legumeNCreditForCrop`, `projectWeedSeedbank`, `projectResistanceTrajectory` have no callers. Only the 0.04-weighted `rotationWeedPressure` inside `refinedRotationQualityFactor` reaches settlement; there is no crop-rotation advisory tool (`check_rotation` is grazing-only) (WF-07, Medium).
- **"Recently sprayed/weeded" has no time window**, so one early pass holds near-1.0 pest quality all season and retreatment timing does not matter (WF-08, Medium).
- **Absolute profitability remains broken** — every mode ends ~-$6.3M to -$7.2M; rotation beat treadmill by ~388k¢ purely through cost avoidance and still lost to doing nothing by ~543k¢. This is the known calibration gap, not a weed-specific defect (WF-03, STILL OPEN).

The remaining blockers are either locally implementable wiring/calibration gaps or the known external-economics items (profitability floors, fixed-cost/yield calibration) documented in `lat.md/agent-readiness.md#Final remediation pass`.

## Findings at a glance

Status values: `NEW` (first recorded here), `FIXED` (re-verified working in current code this session), `STILL OPEN` (carried-over external-data item).

| ID | Severity | Status | Summary |
|---|---|---|---|
| WF-01 | High | NEW | Same-mode rotation cosmetic in `standard`; resistance helpers dead and gate unreachable |
| WF-02 | High | NEW | Seedbank saturates in ~3–4 days, collapsing the mechanical-control window |
| WF-03 | High | STILL OPEN | Rotation beats treadmill by ~388k¢ but every seed-1 season is deeply unprofitable |
| WF-04 | Medium | NEW | Seedbank/carryover/resistance absent from field status and observation; free scout ignores `focus` |
| WF-05 | Medium | NEW | Mechanical weed `WEED_TOOL_ECONOMICS` never charged; economics advisory-only |
| WF-06 | Medium | NEW | `standard` label violations recorded, never blocking; blocking only for realism zones |
| WF-07 | Medium | NEW | Multi-season and rotation-diversity weed helpers have no production callers |
| WF-08 | Medium | NEW | `sprayedRecently`/`weededRecently` have no time window |
| WF-09 | Medium | NEW | REI gate real but documented `bufferM` ticket arg rejected by closed schema |
| WF-10 | Low | NEW | Crop plan / field budget priced only from caller assumptions; no weed-ladder economics |
| WF-11 | High | FIXED | Seedbank and carryover advance nightly and settle real crop-quality debits |
| WF-12 | High | FIXED | Tillage policy changes residue/erosion and no-till refuses a till pass |
| WF-13 | Medium | FIXED | Economic-threshold spray gate is live and agent-actionable |
| WF-14 | Low | FIXED | Fallback schemas expose real weed/tillage/scout arguments (401 tools) |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field status, observation and scouting views of seedbank / carryover / resistance |
| [stage-2-seedbank-and-carryover.md](stage-2-seedbank-and-carryover.md) | Seedbank growth, carryover decay and their yield/planting effects |
| [stage-3-mode-rotation.md](stage-3-mode-rotation.md) | Same-mode resistance penalties, trip thresholds, per-mode state |
| [stage-4-mechanical-control.md](stage-4-mechanical-control.md) | Weed-ladder decisions, tool economics and mechanical gates |
| [stage-5-tillage-and-rotation.md](stage-5-tillage-and-rotation.md) | Tillage policy, residue/erosion, rotation diversity and penalty effects |
| [stage-6-label-gates.md](stage-6-label-gates.md) | Stage ladders, buffers and REI constraining each pass |
| [stage-7-profit.md](stage-7-profit.md) | Seed-1 365-day no-control vs rotation vs treadmill comparison |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, current status, exact file/symbol fixes |

## Severity legend

- **High** — breaks the persona's core edge (mode rotation, mechanical control, or a full unprofitable year).
- **Medium** — survivable gap: hidden state, advisory-only mechanic, dead helper, or a suboptimal but playable path.
- **Low** — discoverability polish with little direct effect on a competent run.
- **FIXED** — re-verified working in current code this session; retained in the table for traceability.
- **STILL OPEN** — needs external economic data or a product decision, not a local wiring fix.
- **NEW** — first recorded in this v3 audit.
