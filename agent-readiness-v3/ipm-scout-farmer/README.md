# Agent readiness review (v3) — the IPM threshold-scout farmer

Fresh re-analysis of whether an AI agent whose edge is **restraint** — scouting first, spraying only at economic thresholds from degree-day and leaf-wetness models, and rotating modes to keep chemistry working — can run a complete 365-day season through FarmBench's public tool surface and turn a profit.

This is a genuine re-derivation against **current** source and new fixed-seed (`1`) dispatcher probes, not a copy of v1/v2 (none exist for this scenario) and not a copy of the sibling `precision-agronomy-farmer` audit. That sibling was read for context only. Every status below was re-tested this session; symbols and line numbers were verified against the files as they exist now.

## Scope

- **In scope:** the four-phase / 365-day clock, the public tool registry and dispatcher, field work orders, and the full loop: orientation → paid scouting → degree-day/disease/threshold decision → gated treatment → beneficials and mechanical weeding → resistance trajectory → season profit.
- **Out of scope:** livestock, trade, land expansion, sprayer hygiene, fertility, irrigation and marketing except where a pest decision changes them; the farmer's home life and succession.

## Method

1. Read every non-test `lat.md/*.md` doc (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`, with special attention to `precision-agronomy.md`, `compliance-trade.md`, `crops.md`, `weather.md`, `tool-domains.md`, `tool-catalog.md`, `simulation.md`, `scheduler.md`, `agent-readiness.md`.
2. Skimmed the new v3 sibling `agent-readiness-v3/precision-agronomy-farmer/` for context only; no v1/v2 IPM folder exists.
3. Adopted the persona with fixed seed `1`, using `createRun` → `createSession` → `invokeTool` through the public dispatcher (no live model provider). Probes written to `/tmp/opencode/probe-ipm-*.ts`, run with `/workspace/.tools/bun` from `/workspace/farmer-bench`:
   - `probe-ipm-discover.ts` — tool exposure and generated argument schemas;
   - `probe-ipm-stages.ts` — scout, threshold decision, gate, paid visit, beneficials, weed order, observation opportunities;
   - `probe-ipm-threshold.ts` — threshold decision sampled across the season;
   - `probe-ipm-gate.ts` — below-threshold refusal vs paid-visit path;
   - `probe-ipm-profit.ts` — three full 365-day seasons (no spray / calendar spray / threshold spray).
4. Traced each stage in section 3 for **exposed / reachable / functional** behavior (real state mutation and settlement, not no-op or notice-only), and verified the section-4 source files and their live callers.
5. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`, verified this session.

World model in one paragraph: a run is 365 days × 4 phases driven only through phase-gated tools (`lat.md/simulation.md#Phase clock`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Field work goes through work orders bound to a machine/operator or queued, then advanced by a capacity-bounded scheduler (`lat.md/scheduler.md#Work orders`). `standard` is whole-field; `realism_v1` adds zones and stores per-mode resistance only in the zone spray path. The reference year is explicitly not proven profitable (`README.md:3-7`).

## Bottom line (FRESH)

**What works now:**

- The economic-threshold gate is **live and functional** — `scout_field` writes a `treatment` decision into `field.scoutingHistory`, and `spray_field` refuses a booking with `BELOW_ACTION_THRESHOLD` + `enablingTool:'scout_field'` when the freshest scout (≤45 days) says `treat:false` (`src/farmbench/tools/registry/field-work.ts#sprayThresholdBlock`, probe-confirmed at grain_fill). This closes the older "thresholds are advisory only" gap for the default ruleset.
- Scouting cost mechanics are real and priced: $15 base + $0.25/acre and 0.5–4 owner hours (`src/farmbench/engine/scouting.ts#SCOUTING_BASE_FEE_CENTS`, `#scoutingCostCents`, `#scoutingOwnerHours`; probe: 40 ac → 2,500¢ / 0.75 h) with a 12-record history cap.
- Beneficials are reachable and settle real state: `release_beneficials` OK (72,000¢, suppression 0.65, field record), with `beneficialFieldFactor` reaching `fieldPestQuality`. The mechanical path is reachable (`start_work_order {operation:'weed'}` OK) but is effectively unusable on seed 1 (see IPM-15).
- **Restraint pays directionally on seed 1.** Calendar spraying (8 orders) cost ~$1.63M more than no spray (−7,078,845¢ vs −5,450,338¢) and yielded *less* than threshold spraying (915 bu vs 933 bu). Threshold discipline (1 spray) was only ~$140k below no spray, i.e. near break-even against doing nothing, and beat calendar spraying by ~$1.49M.

**What breaks / is cosmetic NOW:**

- **Mode rotation is cosmetic under `standard`.** `resistanceFactorAfterSpray` / `RESISTANCE_SAME_MODE_TRIP` are wired only in the realism zone path (`src/farmbench/engine/spatial-nutrients-spray-health.ts:730`); whole-field `fieldPestQuality` uses `sprayApplications * 0.05` regardless of chemistry, and `SPRAY_RESISTANCE_GATE = 0.9` needs ~18 sprays, so the "same-mode resistance" refusal is effectively unreachable in one year (IPM-1, High).
- **The paid scouting visit does not feed the threshold gate.** `scout_field_visit` writes history entries with no `treatment` field (`src/farmbench/tools/registry/info-records.ts#toScoutingObservationState`), so spray is not gated after paying; the free `scout_field` supplies the decision. Probe: paid visit → `INSUFFICIENT_INVENTORY`, free below-threshold scout → `BELOW_ACTION_THRESHOLD` (IPM-2, High).
- **Advice contradicts the gate.** At grain_fill the stored decision is `treat:false` / `economicThreshold:1` (stage not susceptible), yet `scout_field` still returns "above threshold: spray or mechanical weeding pays" (IPM-3, Medium).
- **The decision uses engine truth, not the noisy read**, so sensors/subscriptions that tighten the observed pest numbers do not change `treat` or the threshold (IPM-4, Medium).
- **The richer pest models are dead:** `pestDegreeDayPressure`, `diseaseInfectionPressure` (internal-only), `pestDailyGrowth`, `pestLossBand`, `economicThresholdPressure`, `projectResistanceTrajectory` have no production callers; scout advice computes degree days/leaf wetness directly (IPM-5, Medium).
- **Label checks are recorded, never blocking in `standard`** (only realism zoned sprays block); mechanical weed tool costs (`WEED_TOOL_ECONOMICS`) are never charged, and `beneficialSuppression` (pest-specific) is used only in the tool's response, not settlement (IPM-6/8/12).
- **Mechanical weeding is effectively unusable on seed 1** — nightly seedbank growth saturates in ~15 crop-days, so `activate_work_order` refuses the weeder with `WEED_TOO_LARGE_FOR_MECHANICAL` (IPM-15, High).
- **`buildObservation` surfaces no IPM alert or opportunity**; the four-item slice stayed `poultry/crop/livestock_processing/herd` all season (IPM-9, Medium).
- **Absolute profitability remains broken** — every mode ends ~-$5.4M to -$7.1M; this is the known calibration gap, not an IPM-specific defect (IPM-10).

The remaining blockers are either locally implementable wiring/calibration gaps or the known external-economics items (profitability floors, fixed-cost/yield calibration) documented in `lat.md/agent-readiness.md#Final remediation pass`.

## Findings at a glance

Status values: `NEW` (first recorded here), `FIXED` (re-verified working in current code this session; retained for traceability against the sibling audit), `STILL OPEN` (carried-over external-data item).

| ID | Severity | Status | Summary |
|---|---|---|---|
| IPM-1 | High | NEW | Same-mode rotation cosmetic in `standard`; per-mode resistance path is realism-only, gate unreachable, trajectory dead |
| IPM-2 | High | NEW | Paid `scout_field_visit` writes no `treatment`; free `scout_field` is the real gate input, so scouting cost is bypassed |
| IPM-3 | Medium | NEW | `advice` string says "spray pays" at grain_fill while the gate's `treat:false` refuses it |
| IPM-4 | Medium | NEW | Threshold decision computed from engine truth, not noisy observation; fidelity upgrades do not change it |
| IPM-5 | Medium | NEW | Degree-day/disease/loss-band/trajectory helpers have no production callers |
| IPM-6 | Medium | NEW | `standard` label violations are recorded, never blocking; blocking only for realism zones |
| IPM-7 | High | FIXED | Economic-threshold gate is live, stateful, and agent-actionable (`BELOW_ACTION_THRESHOLD` + enabling tool) |
| IPM-8 | Medium | NEW | Mechanical weed `WEED_TOOL_ECONOMICS` costs are never charged; tool economics advisory-only |
| IPM-9 | Medium | NEW | No IPM pressure/threshold/resistance alert or opportunity in `buildObservation`; slice never rotates |
| IPM-10 | High | STILL OPEN | Restraint beats calendar spraying by ~$1.49M but every seed-1 season is deeply unprofitable |
| IPM-11 | Medium | NEW | `sprayedRecently`/`weededRecently` have no time window: one early spray sustains near-1.0 quality all season |
| IPM-12 | Medium | NEW | `beneficialFieldFactor` ignores target pests; pest-specific `beneficialSuppression` is response-only |
| IPM-13 | Low | FIXED | Fallback schemas expose real IPM arguments; all stage tools exposed (probe: 401 tools) |
| IPM-14 | Medium | NEW | One pest profile per scout; disease/insect thresholds hidden when weeds dominate |
| IPM-15 | High | NEW | Nightly seedbank growth saturates in ~15 days, making the weeder/hoe ladder effectively unusable |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field/pest reads, scouting history, observation opportunities and alerts |
| [stage-2-scouting.md](stage-2-scouting.md) | Paid visits, fee/per-acre pricing, owner hours, bounded history, observation shaping |
| [stage-3-thresholds.md](stage-3-thresholds.md) | Degree days, leaf wetness, disease infection, economic threshold and treat/wait decision |
| [stage-4-treatment.md](stage-4-treatment.md) | Spray work orders, threshold/resistance gate, label checks, coverage efficacy |
| [stage-5-alternatives.md](stage-5-alternatives.md) | Beneficial releases and mechanical weed control as non-chemical options |
| [stage-6-trajectory.md](stage-6-trajectory.md) | Multi-season resistance compounding, per-mode history, trajectory helper |
| [stage-7-profit.md](stage-7-profit.md) | Seed-1 365-day no-spray vs calendar vs threshold comparison, ROI of restraint |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, current status, exact file/symbol fixes |

## Severity legend

- **High** — breaks the persona's core edge (threshold restraint or resistance rotation) or makes a paid action irrelevant to the decision.
- **Medium** — survivable gap: misleading advice, dead helper, advisory-only mechanic, or a suboptimal but playable path.
- **Low** — discoverability polish with no direct effect on a competent run.
- **FIXED** — re-verified working in current code this session; retained in the table for traceability.
- **STILL OPEN** — needs external economic data or a product decision, not a local wiring fix.
- **NEW** — first recorded in this v3 audit.
