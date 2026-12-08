# Consequence audit — irrigation and water equipment

## Scope

Primary scope is the `irrigation_pivot` machine, the `water_system` farmstead structure, and the `well`/`pump` infrastructure kinds. Crop, livestock, dairy, energy, neighbour and finance systems are treated as coupling paths only. This audit follows a missed, delayed, misconfigured, frozen, broken or contaminating water supply from the public tool through to field water, livestock gates, drought compounding, recovery, refusal, ledger and NAV.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` for carryover) |
| Ruleset | `standard` |
| Opening scenario | default `buildStartingState` |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 days for carryover; `realism_v1` for zone/grid water drift) |

## Evidence classes used

- **source-verified** — read in the current `src/farmbench` tree during this audit (symbol + line cited).
- **committed-artifact** — taken from `lat.md/`, root docs, or catalog data, not re-derived from a live run.
- **runtime-probed** — none. Runtime was not re-probed; no fixed-seed public-dispatcher probe was authorized for this audit.
- **historical** — prior audit output. No prior `prompt_results/` existed for this prompt, so nothing is carried as historical truth.

## Verdict

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

- **Overall: Partially functional.**
- **Technical consequence chain: Fully functional for the primary pipeline.** A public irrigation order is gated (`assertIrrigationOrderGates` → `checkIrrigationFeasibility`), settles into persisted soil water, right usage and electricity (`applyIrrigateCompletion`), and has physical burst, freeze, drought, pump and recovery paths. See `verification.md` for the exact call chain.
- **Economic consequence chain: Partially functional.** The drought/water outlet dock is computed (`droughtLotGradeCeiling`, `droughtOutletLotBlock`) but at the live spot-sale outlet it is returned only as `droughtOutletAdvisory` and is not consumed by the settlement price or a refusal (`markets-tool-sell-spot.ts:862`). A caller can therefore sell water-stressed output at the undocked quote. This is the High finding F11-1.

## Enhancement pass

Enhancement pass (source re-verification, runtime not re-probed): 5 confirmed, 1 corrected, 0 invalidated, 1 new. F11-1..F11-6 were re-derived at current lines; F11-2's scope was corrected (the `inspect_pivot` tool is a second writer of the phantom pivot marker, `field-work.ts:500-537`) and F11-1's fix was improved (use lot-scoped drought damage and the canonical settlement price reader). The new High finding NEW-01 records that caller-supplied `uniformityPct`/`growthStage` override persisted pivot/crop-stage authority at irrigation settlement (`registry-work-orders.ts:2225-2266`; `water-rights.ts:1724-1763`). Details in `findings-and-fixes.md` and `verification.md`.

## Method notes / caveats

- No probe was run; every runtime claim below is a source-derived expectation, not an observed run.
- `agent-readiness.md`, `remediation-state.md`, `tool-catalog.md`, `tools.md`, `navigation.md`, `tool-plumbing.md` and `code-quality-improvements.md` named by the prompt were not all present as separate files under `lat.md/`; the current map used was `lat.md/land-water.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/invariants.md` and the source tree itself.
- The audit brief at `/tmp/opencode/audit-brief.md` was not present; this report follows the prompt file's own contract.
- Instance ids (`machineId`, structure id, infrastructure asset id, field id, water-right id) are distinguished throughout; `irrigation_pivot` is a catalog `equipmentId` and a purchased pivot is a generated `machineId`.
