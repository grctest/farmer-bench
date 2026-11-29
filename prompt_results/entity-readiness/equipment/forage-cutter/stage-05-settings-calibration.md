# Stage 5 — Settings, calibration: best and worst (Forage cutter/mower)

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `calibrate_machine` — schema {machineId, kind, workerId}
- **Registration & availability predicate:** `registry/machinery-logistics.ts#calibrateToolEntry`; `calibrationKindsForMachine` (`:64-103`) gates kinds
- **Handler:** calibrate tool handler (`:107+`)
- **Engine mutation:** `engine/machinery-system.ts#applyCalibrationConsequences` (`:972`, private) on overdue breach
- **Scheduler / Night caller:** Night `createMachinerySystem` (`:218`) applies calibration consequences
- **Persisted state & invariants:** `machine.calibrationDays`, worker-hours accrue through labour path
- **Observation / alert:** stale setting disclosed through status/observation
- **Ledger / NAV settlement:** worker-hour pay posted through labour path; no separate cash line
- **Exact source symbols:** `calibration.ts#CALIBRATION_KINDS` (`:45`), `#CALIBRATION_INTERVAL_DAYS` (`:82`), `machinery-logistics.ts#calibrationKindsForMachine`
- **Entity-specific reality at this stage:** `mower` calibration applies to `mow_forage` only; `rake_forage` is uncalibrated (FORAGE-02).

## Evidence matrix

| Gate | Current-source determination | Evidence class |
|---|---|---|
| Exposed | exactly one registry entry, provider-visible, correct phase/domain | source-verified |
| Reachable | prerequisites, cash/capacity and enabling tools are state-derived | source-verified |
| Executed | code path traced through handler → engine → scheduler | source-verified (runtime not re-probed) |
| Effective | intended crop/economic/risk variable is mutated from persisted truth | source-verified |
| Observable & recoverable | status/observation discloses state and next enabling tool; refusals non-destructive | source-verified |
| Settled & durable | ledger/NAV post once; invariants hold post-invoke and across ticks | source-verified |
| Repeatable & economical | second-cycle persistence is structural; no single seed proves profitability | source-derived / not re-probed |

## Findings open at this stage

### FORAGE-02 — Low: Mower calibration consequence applies to `mow_forage` but not `rake_forage`

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyCalibrationConsequences` checks `order.operation === 'mow_forage'` before reducing windrow quality (`engine/machinery-system.ts:1118-1145`); `rake_forage` is not calibrated. `CALIBRATION_KINDS` includes `mower` (`engine/calibration.ts:45-58`), so no bogus planter/sprayer/combine interval is invented. Re-verified source-verified.

**Fix:** Extend the calibration branch to `rake_forage`, or document that the windrow-width setting affects the cut only.

- **Positive regression:** An overdue mower cut lowers windrow quality; a calibrated cut does not.
- **Negative regression:** Raking an existing windrow never changes its rain-hit count or early-cut timestamp.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
