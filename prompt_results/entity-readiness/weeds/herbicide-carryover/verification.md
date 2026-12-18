# Verification — herbicide carryover

## Method and constraints

1. Read the prompt in full, then the permitted design docs: all non-test Markdown
   files under `lat.md/` (root files, excluding `lat.md/tests/**` and
   `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. The
   implementation map (`lat.md/tool-catalog.md`, `tool-plumbing.md`,
   `tools.md`, `tool-domains.md`) was treated as a map, not as proof.
2. Formed current-source findings first by reading `src/farmbench/**`, following
   `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
   `invokeTool` → handler → engine mutation → agronomy/Night → observation →
   ledger/scoring → `assertStateInvariants`.
3. Consulted prior reports in the target folder and the `weed-program-farmer`
   audit **only after** source findings were formed, for ID preservation and
   probe leads.
4. **No tests, no test harness, no CI check, no live model provider.** The
   optional fixed-seed public-dispatcher probe was skipped per operator
   instruction. **Runtime behaviour was not re-probed.** No source, test,
   catalog, config or `lat.md/` file was modified.

## Evidence-class legend

| Label | Meaning in this report |
|---|---|
| **source-verified** | Read directly from current `src/farmbench/**` in this session; arithmetic and wiring claims derived from that source. |
| **committed-artifact** | Statement about a committed document/artifact (`lat.md/**`, `docs/reference/**`, prior report files), not a live-behaviour proof. |
| **historical** | Claim preserved from a prior audit, used only for finding-ID mapping or probe leads. |
| **runtime-probed** | Would require executing a fixed-seed dispatcher run. **No claim in this report uses this label.** |

## Symbol-to-fact verification table

| # | Fact | Exact symbol (file#symbol or line) | Evidence class | Gate |
|---|---|---|---|---|
| 1 | Seedbank/carryover/resistance are bounded finite 0..1 | `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` line 701; hub `#assertStateInvariants` line 189 | source-verified | Settled/durable |
| 2 | Invariant hub runs after every tick | `src/farmbench/engine/tick.ts#runTick` line 117 | source-verified | Settled/durable |
| 3 | Carryover is an optional, bounded, state-derived field seam | `src/farmbench/engine/state/field-state.ts#herbicideCarryover` line 113; `src/farmbench/engine/application-constraints.ts#DEFAULT_HERBICIDE_CARRYOVER = 0` line 879 | source-verified | Identity |
| 4 | Unsprayed opening field starts at zero residue | `src/farmbench/engine/scenario.ts#buildStartingState` line 540, `#baseField` line 707 (no carryover key) | source-verified | Identity |
| 5 | Decay formula matches the prompt exactly | `src/farmbench/engine/soil.ts#decayHerbicideCarryover` line 1338: `daily = min(0.5, 0.02 + OM×0.006)`, `current×(1−daily)^days` | source-verified | Dynamics |
| 6 | Decay has a live writer in agronomy on every tick, including Night | `src/farmbench/engine/agronomy.ts` lines 1493–1497 (`days = 1/AGRONOMY_TICKS_PER_DAY`), write at line 1572; `#AGRONOMY_TICKS_PER_DAY = 4` line 444 | source-verified | Dynamics / Executed (static) |
| 7 | Spray completion stamps carryover from the applied rate and under-dose | `src/farmbench/engine/crop-operations.ts` lines 1167–1172 (`(rate/max)×0.25 + underDose×0.1`, capped 1) | source-verified | Engine mutation |
| 8 | Plant-back helper derives required days from live carryover | `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` line 427, `#CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30` line 425 | source-verified | Advisory boundary |
| 9 | Planting gate is live and returns `PLANT_BACK_RESIDUE` | `src/farmbench/tools/registry/field-work.ts` lines 320–360 (`plant_field`, phase `*`, action `plant`) | source-verified | Reachable / Effective |
| 10 | Mechanical weeding does not restart the interval | `field-work.ts` line 325 filters completed `operation === 'spray'` only | source-verified | Advisory boundary |
| 11 | Carryover is a live planting-fitness penalty | `src/farmbench/engine/crop-completion.ts` line 856 (`1 − 0.15 × carryover`) | source-verified | Effective / Settled |
| 12 | Carryover is a live soil-memory yield factor | `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` line 381; caller `src/farmbench/engine/agronomy.ts` lines 1834–1843 | source-verified | Effective / Settled |
| 13 | Weed decision + economics helpers are exported and live | `src/farmbench/engine/application-constraints.ts#weedToolDecision` line 912, `#WEED_TOOL_ECONOMICS` line 1600, `#weedPassChargeCents` line 1696 | source-verified | Control decision |
| 14 | Published charge is posted through a real, dedupable work-order charge | `src/farmbench/engine/agronomy.ts#weedCompletionCharges` line 776 / `#weedChargeOrderTag` line 740 / `#withWeedOrderTags` line 754; `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` lines 87–106 (crop_protection debit / cash credit) | source-verified | Settled/durable |
| 15 | Chemical weed pass via public `spray_field` is charged by pest profile, not the 2,800¢ ladder row | `agronomy.ts` lines 827–835; `src/farmbench/engine/pests.ts#pestTreatmentChargeCents` line 295 | source-verified | HC-02 |
| 16 | Resistance math is a production path | `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` line 1785; callers `agronomy.ts` lines 669/720, `spatial-nutrients-spray-health.ts#sprayOutcomeForCell` line 756 | source-verified | Control decision |
| 17 | Zoned spray uses the same weed-tool decision | `src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayOutcomeForCell` line 756 (caller line 837) | source-verified | Control decision |
| 18 | `get_field_status` exposes state-derived carryover and thresholds | `src/farmbench/tools/registry/observability.ts#weedRiskView` line 428, raw carryover line 445, alerts line 472, return line 482; entry `#getFieldStatus` order 1.5, phase `*` | source-verified | Observable |
| 19 | `buildObservation` carries the carryover alert | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` lines 2571–2585; included at `src/farmbench/engine/observe-views.ts` line 5076 | source-verified | Observable |
| 20 | Carryover alert's enabling tool omits carryover | `src/farmbench/tools/registry/observability.ts#getCropGuide` order 7.5, lines 1671–1682 | source-verified | HC-01 |
| 21 | Scouting publishes weed ladder but not carryover | `src/farmbench/tools/registry/field-work.ts#scout_field` lines 985–1019 | source-verified | HC-01 |
| 22 | Spray booking has specific, non-destructive gates | `src/farmbench/tools/registry/field-work.ts#spray_field` lines 403–460 (`DRIFT_RISK_EXCEEDED`, `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`); label checks in `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (lines 2222/2245) | source-verified | Failure modes |
| 23 | Mechanical tool legality is a settlement notice + damage, not a boundary refusal | `src/farmbench/engine/crop-operations.ts` lines 1679, 1751–1803; no call in `registry-work-orders.ts#createOperationWorkOrder` or `registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified | HC-03 |
| 24 | Year rollover preserves field state | `src/farmbench/engine/clock.ts#advancePhase` lines 122–130 changes only clock | source-verified | Cross-season |
| 25 | Carryover counterfactual exists but is outside the published lens set | `src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 1804–1813; `lat.md/scoring.md` lines 95/101 (`committed-artifact`) | source-verified / committed-artifact | HC-05 |

## Arithmetic checks (source-derived, not runtime-probed)

- **One daily factor per day:** four agronomy ticks/day each apply
  `days = 1/4`, so `(1 − daily)^(1/4)` applied four times equals `(1 − daily)^1`.
  At the opening OM of 3%, `daily = 0.02 + 0.018 = 0.038` and the per-day
  survival factor is `0.962`.
- **Plant-back threshold:** `carryoverPlantBackDays(c) = round(c × 30)`, so any
  `c ≥ 1/60 ≈ 0.0167` sets a 1+ day wait, while both observation alerts require
  `c ≥ 0.4` — a 24× threshold mismatch (HC-01).
- **Full-rate stamp:** 0.25 carryover → `round(0.25 × 30) = 8` days wait;
  after ~6 days of decay `c ≈ 0.25 × 0.962^6 ≈ 0.20`, still imposing up to −3%
  planting fitness and −2% soil-memory yield.
- **Cross-season reachability:** a spray at day 360 leaves ~5 days in year 0;
  `c ≈ 0.25 × 0.962^5 ≈ 0.21` persists into year 1 (clock rollover does not
  touch field state), so a second-season residue consequence is structurally
  possible. Whether it is *profitable* is not verifiable here.

## What was not verified

- No dispatcher invocation, tool-schema export, idempotency replay, work-order
  activation, Night tick, settlement posting, scoring run or 365-day season was
  executed. The `Executed` and `Repeatable and economical` gates therefore
  remain open on static evidence.
- No golden hash, reference artifact or committed lens delta was regenerated.
- No claim that any specific seed makes a carryover-managing agent profitable.

## Historical lead mapping

| Prior ID / source | Mapping in this report | Status |
|---|---|---|
| WD-01 (prompt notes) | Resolved table in `findings-and-fixes.md` | Resolved, source-verified |
| Audit now-fixed A/B/C (prompt notes) | Resolved table | Resolved, source-verified |
| Target-folder prior HC-01 | Re-scoped as current HC-01 | Advisory half still open; settlement half resolved |
| Target-folder prior HC-02 | HC-05 | Retained (no committed economics lane) |
| Target-folder prior HC-03 | HC-04 | Retained (product-agnostic model) |
| `L-41-5` (`weed-program-farmer`, historical) | HC-06 | Confirmed open in current source |
| `M-41-3` (`weed-program-farmer`, historical) | HC-02 | Confirmed open in current source |
| `F41-03`, `L-41-4` (`weed-program-farmer`, historical) | Not mapped | Outside this entity: neither consumes `field.herbicideCarryover` |
