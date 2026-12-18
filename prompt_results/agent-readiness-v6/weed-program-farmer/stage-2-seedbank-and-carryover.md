# Stage 2 — Seedbank and carryover

**Verdict: Partially functional** (live Night math and persistent state verified;
only the advisory projection assumptions are wrong — L-41-4).

`createAgronomySystem` is a per-tick system (4 ticks/day). On every field it
advances the weed seedbank by `advanceWeedSeedbank` with `days = 1/4` and decays
herbicide carryover by `decayHerbicideCarryover` with the same per-tick unit, so
the published daily rates are applied once per day. Escape requires a stand that
was not recently weeded; cover-crop/alfalfa stands suppress the bank; control is
applied at work-order completion through multiplicative efficacy, not at Night.
Both values are written back to `FieldState` and survive the year boundary as
persisted field fields. `get_field_status` exposes them and an advisory
projection (`projectWeedSeedbank`); no settlement consumes the projection.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `createAgronomySystem` is the live Night/per-tick caller; agronomy slot is assembled in `createStandardSystems` with `baseTempC = 10` | `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/systems.ts` line 176 | source-verified |
| Seedbank advance uses `escaped = stand && !weededRecently && stage !== 'failed'`, `coverCrop = cover_mix/alfalfa`, `days = 1/AGRONOMY_TICKS_PER_DAY` | `src/farmbench/engine/agronomy.ts` lines 1473–1492; `#AGRONOMY_TICKS_PER_DAY` = 4; `#weededRecently` (21-day freshness) | source-verified |
| Growth and cover are scaled by `days` (0.01/0.06 escaped, 0.05 cover per day), but the 0.18 control term is a flat per-call constant; clamped 0..1 | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (lines 1263–1280) | source-verified (F41-04) |
| Carryover decay is `current × (1 − min(0.5, 0.02 + OM×0.006))^days`, days = 1/4 per tick; higher OM clears faster | `src/farmbench/engine/soil.ts#decayHerbicideCarryover`; `src/farmbench/engine/agronomy.ts` lines 1493–1497 | source-verified |
| Updated seedbank/carryover are written into the field record every tick | `src/farmbench/engine/agronomy.ts` lines 1554–1572, 1835–1838 | source-verified |
| Chemical completion mutates seedbank: sub-label/low efficacy +0.08×(1−eff+0.5); large-weed herbicide floors at 0.35; otherwise ×(1−0.5×eff) | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` lines 1186–1213 | source-verified |
| Mechanical completion uses `mechanicalSeedbankAfter`: ×(1−0.5×eff) on a pass, ×1.05 + 0.02 on a failed pass | `src/farmbench/engine/crop-operations.ts` lines 1795–1820; `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` | source-verified |
| Cover termination applies the residue-fate seedbank factor (legacy 0.85) | `src/farmbench/engine/crop-operations.ts` line 1517–1519; `src/farmbench/engine/soil.ts#residueFateWeedSeedbankFactor` | source-verified |
| `projectWeedSeedbank` is a pure advisory calculator and is wired to `get_field_status` `weedRisk`, not to settlement | `src/farmbench/engine/soil.ts#projectWeedSeedbank`; `src/farmbench/tools/registry/observability.ts#weedRiskView` lines 484–489 | source-verified; resolves prior `L-41-3` |
| The two advisory projections use incompatible fixed assumptions and neither matches live completion math | `observability.ts#weedRiskView` (escapes 1, controls 0); `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` (defaults escapes 1, controls 1) vs agronomy/crop-operations rates above | source-verified (L-41-4) |
| Field chemical state is invariant-bounded 0..1, resistance bounded 0..1 | `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` (lines 698–719) | source-verified |

## Complete trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | No mutation tool writes the bank directly. Reads: `get_field_status` (`fieldId(s)`, paging, `include_zones`), `get_observation`, `get_soil_report`. Mutation is indirect through `spray_field`, `start_work_order operation=weed`, `set_tillage_system`/cover tools. |
| Registration / availability predicate | `get_field_status` phase `'*'` in observability group; agronomy system runs in every phase with no tool prerequisite. |
| Handler | `createAgronomySystem` tick system; `advanceWeedSeedbank`/`decayHerbicideCarryover` pure helpers; `applySprayWorkOrderCore`/`applyFieldOperationCompletion` completion handlers. |
| Engine mutation | Per-tick incremental escape/decay plus completion-time multiplicative control; persisted on `field.weedSeedbank` and `field.herbicideCarryover`. |
| Scheduler / Night caller | `createStandardSystems` installs the system; the scheduler's completed-clock drives it. No Night-only gate on the seedbank update (it is per tick). |
| Persisted state / invariants | `FieldState.weedSeedbank?`, `FieldState.herbicideCarryover?`; `assertFieldChemicalState` rejects non-finite/out-of-bounds values; `fieldMoaResistance` bounded too. |
| Observation / alert | `weedRiskView` and `weedManagementAlerts` publish persisted values and explicitly advisory forecasts (`settlementInput: false`, `forecast: true`). |
| Ledger / NAV settlement | The bank itself posts nothing; control work posts through `weedCompletionCharges`/`settleAgronomyCharges`; quality effects reach `growingCropValueCents` via cumulative daily quality. |
| Exact source symbol | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`, `#projectWeedSeedbank`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `#weededRecently`, `#AGRONOMY_TICKS_PER_DAY`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`, `#applyFieldOperationCompletion`; `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` |
| Evidence class | source-verified; runtime not re-probed |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | Data are exposed through registered reads; the projection is an advisory field with no competing settlement path. |
| Reachable | Pass | Reads are phase `'*'`; mutation happens through the ordinary field-work tools at opening. |
| Executed | Pass (static) | Live Night/per-tick caller and completion handlers found for every helper; runtime not re-probed. |
| Effective | Pass | Seedbank and carryover are read by `fieldPestQuality`, planting carryover checks and quality; state writes are real. |
| Observable and recoverable | **Partial** | Persisted values are observable; the advisory projection can mislead (L-41-4). Enabling tools (`scout_field`, `get_crop_guide`) are registered. |
| Settled and durable | Pass (static) | Field fields persist across ticks and years; invariants bound them; no year reset was found. |
| Repeatable and economical | Pass (technical) | Deterministic per tick; charge dedupe verified in stage 4. Persona economics unverified. |

## Stage findings

- **L-41-4** (prior `F41-02`) — advisory projection assumptions disagree with live math and with the other advisory projection; see [findings-and-fixes.md](findings-and-fixes.md#l-41-4).
- **F41-04** — `advanceWeedSeedbank` control is flat per call while growth/cover are per day; see [findings-and-fixes.md](findings-and-fixes.md#f41-04).
- Prior **L-41-3** (`projectWeedSeedbank` unwired) is resolved: it is called by `weedRiskView` in `get_field_status`.
