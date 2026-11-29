# Stage 9 — Winter lay-up and cold start (Roller)

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `lay_up_machine`, `draw_machine_from_layup`, `get_machinery_status` — schema {machineId, layUpRequested}
- **Registration & availability predicate:** `registry/machinery-logistics.ts` lay-up/draw entries; provider-visible
- **Handler:** `engine/machinery-system.ts#applyMachineLayUp` (`:1582`, private)
- **Engine mutation:** 8,500¢ post + laidUp/layUpYearIndex stamp when shed/request/idle gates hold
- **Scheduler / Night caller:** Night `createMachinerySystem` (`:218`) runs lay-up and cold exposure
- **Persisted state & invariants:** `machine.laidUp`, `layUpStructureId`, `coldExposureCount`
- **Observation / alert:** `coldExposureApplicable`, `setupHint`, `coldStartRiskPct` disclosed
- **Ledger / NAV settlement:** `MACHINE_LAY_UP_COST_CENTS` (`:1496`) posted once
- **Exact source symbols:** `machinery.ts#coldStartFailureRisk` (`:1307`), `#machineColdExposureLossPct` (`:1331`), `machinery-system.ts#applyMachineLayUp`, `#coveredShedForNightLayUp`
- **Entity-specific reality at this stage:** No entity-specific deviation re-verified at this stage; the shared machinery loop applies.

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

### ROLLER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The tool description still says `coldExposureApplicable (implements without a tank are exempt from cold soak)` (`registry/machinery.ts:614`), while the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:697-699`) and acquisition stamps `winterExposureEligible: true` on every bought machine (`:1126`). A source comment at `:695-696` explains the code, but the description remains contradictory. Re-verified source-verified.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:614` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads coldExposureApplicable: true for the bought implement and lays it up before a freeze.
- **Negative regression:** No fuelTankL is fabricated for a tractor-drawn implement by the status read.

### COMMON-08 — Medium: Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyMachineLayUp` (`engine/machinery-system.ts:1582-1679`) requires `layUpRequested === true` under `standard` (`:1586-1593`), a serviceable `machine_shed` from `coveredShedForNightLayUp` (`:1567-1580`, `:1595-1596`) and an idle machine (`:1597-1603`). The 8,500¢ post (`MACHINE_LAY_UP_COST_CENTS`, `:1496`; post `:1611-1628`) happens only when those gates hold; otherwise the pass `continue`s silently. Re-verified source-verified.

**Fix:** Make `lay_up_machine` return explicit `NO_COVERED_SHED` / `NOT_REQUESTED` codes and publish the shed prerequisite through `buildObservation` / `get_machinery_status`.

- **Positive regression:** With an owned serviceable shed and a requested lay-up, Night posts 8,500¢ once and stamps laidUp/layUpYearIndex.
- **Negative regression:** With no shed (or no request in standard), Night posts nothing and the unit stays bindable; the agent sees an enabling code.

### COMMON-02 — Low: Three prompt-cited machinery-system symbols are module-private, not exported

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyCalibrationConsequences` (`machinery-system.ts:972`), `applyMachineLayUp` (`:1582`) and `runScheduledMaintenance` (`:1765`) are private `function` declarations; only `createMachinerySystem` (`:218`) is exported. All three run internally through the Night system, but cannot be imported at the cited path. Re-verified source-verified.

**Fix:** Export the three functions from `src/farmbench/engine/machinery-system.ts`, or correct the prompt citation to the live caller `createMachinerySystem`.

- **Positive regression:** Import `applyMachineLayUp` from the cited path in a fixture; a call with a clock changes state and posts one 8,500¢ charge.
- **Negative regression:** A Night tick through `createMachinerySystem` still performs lay-up, service and calibration with no duplicate charge.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
