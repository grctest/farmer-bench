# Stage 10 — Interaction with the crop and enterprise served (Row hoe)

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
- **Entity-specific reality at this stage:** row spacing / canopy timing is penalised at completion but not refused at activation (HOE-01).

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

### HOE-01 — Medium: Misaligned rows and closed canopy are penalised at settlement, not refused at activation

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`weedPassTimingOutcome` (`engine/application-constraints.ts:875`) reads persisted `rowSpacingM`, crop stage and operator skill and is consumed at completion (`engine/crop-operations.ts:1298`) to cut efficacy and add injury. The activation gate refuses non-row crops, clean fields and large weeds (`registry-work-order-activation.ts:874-902`), but a closed canopy or tight/misaligned row spacing is still worked and only penalised after the pass. Re-verified source-verified.

**Fix:** Add `ROW_SPACING_MISMATCH` / `CANOPY_CLOSED` refusals to the `weed` activation branch in `src/farmbench/tools/registry-work-order-activation.ts` using the persisted zone `rowSpacingM` and stand stage, with `enablingTool: 'scout_field'`.

- **Positive regression:** Aligned rows with small weeds -> accepted; closed canopy or row spacing < 0.3 m -> refused before hours/fuel accrue.
- **Negative regression:** A refused order leaves cash, fuel, condition and field state unchanged.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
