# Stage 3: Application mechanics

Entity `lime`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `apply_lime` hand-written schema admits `tonsPerAcre|rateTonsPerAcre|rate_t_ac|tons_per_acre` (0,10], `spreaderId`, `incorporationPlanned`, `acres`, field id aliases ([[../../../src/farmbench/tools/registry/field-work.ts]]:596-620); required groups at [[../../../src/farmbench/tools/registry.ts]]:295-298. | source-verified |
| Reachable | Requires an owned spreader with the `fertilize` capability and the `lime_spreader_kit` option ([[../../../src/farmbench/tools/registry-work-order-lime.ts]]:142-165); pH must be below 7 (166-172). | source-verified |
| Executed | Work order `lime_soil` activates or queues (registry-work-order-lime.ts:177-193); completion routes to `applyLimeWorkOrder` ([[../../../src/farmbench/engine/crop-completion.ts]]:1689). | source-verified |
| pH mutation | `applyLime` moves pH toward 6.8 by `shift = min(1, tonsPerAcre/2)` ([[../../../src/farmbench/engine/soil.ts]]:719-731); the work order applies the treated-acre share ([[../../../src/farmbench/engine/crop-operations.ts]]:700-709). | source-verified |
| Quality read | `phQualityFactor` is consumed in agronomy quality ([[../../../src/farmbench/engine/agronomy.ts]]:2012) and nutrient demand ([[../../../src/farmbench/engine/nutrient-demand.ts]]:760). | source-verified |
| Surface vs incorporated | A surface pass (omitted/false `incorporationPlanned`) books 30% now and waits; a tillage pass adds a bounded 0.2 shift and flips the stamp to `incorporated` (crop-operations.ts:694-709, 1838-1876). | source-verified |
| Lag | There is **no time lag**: pH changes synchronously at completion. | source-verified |

## Trace

- Public action: `apply_lime` (field-work.ts:590).
- Handler: `createLimeWorkOrder` (registry-work-order-lime.ts:27).
- Engine mutation: `applyLime` (soil.ts:719) inside `applyLimeWorkOrder` (crop-operations.ts:639).
- Ledger: fertilizer debit / inventory credit for the ton value (crop-operations.ts:710-729).
- Observation: `expectedPhDelta` is disclosed before the tons are spent (registry-work-order-lime.ts:198-224).

## Findings

- **L-2 (Medium):** the documented "lag" is not implemented as a lag. pH moves immediately; the only deferred credit is the surface-incorporation split.

## Stage verdict

**Partial.** Application is real and priced, but the lag premise is not met.
