# Stage 10 — Interaction with the crop and enterprise served (Roller)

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
- **Entity-specific reality at this stage:** roll firms a seedbed inside the crusting window; `crustRain48hMm`/`crustLossPct` halve for a fit in-window roll and a single +2.5% leg settles; `crustingStandFactor` is a caller-free alias (ROLLER-R-02).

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

### ROLLER-R-02 — Low: `crustingStandFactor` is a deprecated, caller-free alias while the prompt cites it as part of the live loop

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`engine/timing-curves.ts:227` exports `crustingStandFactor`; a caller search finds no production caller. The live curve is `crustingEmergenceLossFraction`, read by crop-zones/observability. Rolling itself uses the persisted `crustRain48hMm`/`crustLossPct` seam (`engine/crop-operations.ts:1673-1751`), so this is spec drift, not a dead roll effect. Re-verified source-verified.

**Fix:** Point stage-10 prompt/lat references at `crustingEmergenceLossFraction`; keep the alias only for a published legacy caller, otherwise remove it and its `@lat` link.

- **Positive regression:** Observation and stand settlement both cite the one calibrated crusting curve.
- **Negative regression:** Removing the alias does not change any live crusting or roll consequence.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
