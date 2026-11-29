# Stage 10 — Interaction with the crop and enterprise served (Stone picker)

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `create_work_order` → crop effect on completion — schema operation/field/crop/acres; completion reads persisted field state
- **Registration & availability predicate:** operation-gated work orders; crop scope checked at activation
- **Handler:** `engine/crop-operations.ts#applyFieldOperationCompletion`, `engine/crop-completion.ts#applyCropWorkOrderCompletion`
- **Engine mutation:** entity-specific crop/seam mutation (see identity note below)
- **Scheduler / Night caller:** Night executes queued order, then `runTick` persists the effect
- **Persisted state & invariants:** `state.fields[...]`; effect survives tick/phase boundary
- **Observation / alert:** `buildObservation` reports before/after risk where modelled
- **Ledger / NAV settlement:** yield/quality effect settles at harvest through persisted truth
- **Exact source symbols:** `crop-operations.ts#applyFieldOperationCompletion`, `crop-completion.ts#applyCropWorkOrderCompletion`, `timing-curves.ts#crustingEmergenceLossFraction`
- **Entity-specific reality at this stage:** stone removal lowers the field stone class toward the ceiling; harvest dockage consumes persisted stone (STONE-01, STONE-02).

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

### STONE-01 — Medium: Stone affects harvest dockage and damage, not `potatoBlightQuality` itself

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`potatoBlightQuality(pressure)` (`engine/crop-quality.ts:93`) is a blight-only curve. Stone is priced at settlement by `stoneBruiseDockagePct` × `stoneDockageSensitivityForCrop` (`engine/crop-completion-harvest.ts:616-617`, `engine/soil-grading.ts:228-246`) and by `stoneDamageProbability` (`crop-completion-harvest.ts:226`). The prompt's direct stone→blight link is indirect through persisted field state. Re-verified source-verified.

**Fix:** Document the indirect path in `lat.md/crops.md`, or add a stone term to `potatoBlightQuality` and update every caller and forecast together.

- **Positive regression:** Two fields with identical blight but different stone load settle at different dockage.
- **Negative regression:** A cleared field and a stony field with identical blight produce identical potatoBlightQuality output.

### STONE-02 — Low: Below-ceiling gate now exists, but is skipped when `stoneLoad` is undefined

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`createOperationWorkOrder` refuses `stone_pick` below the crop ceiling with `BELOW_STONE_CEILING` (`registry-work-orders.ts:349-360`), resolving the old 'consequence-free pass' claim for fields that publish a stone load. The guard is conditional on `field.stoneLoad !== undefined`; the completion branch can then trample a young stand on a field with no stone seam. Re-verified source-verified.

**Fix:** Refuse `stone_pick` when `field.stoneLoad === undefined` as well (`src/farmbench/tools/registry-work-orders.ts:351`), with the same enabling tool.

- **Positive regression:** Load 3 with potato ceiling 2 -> allowed; load 2 -> BELOW_STONE_CEILING; undefined load -> refused.
- **Negative regression:** A mature stand on an above-ceiling field loses exactly one stone class and no yield potential.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
