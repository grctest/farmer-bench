# Stage 2 — Application legality (beekeeper coordination)

**Status: working (warn, not hard block).** Pollinator restrictions are enforced by the label engine from live state but are advisory by design.

## Design intent

`lat.md/compliance-trade.md#Application label checks` says `checkApplicationLabel` is the single gate and that pollinator/drift cuts are advisory/priced rather than hard refusals (`lat.md/tool-domains.md#Work-order tools`).

## What works

- `pollinatorAllowed` (`src/farmbench/engine/application-constraints.ts:267-275`) returns false only when a bloom-restricted label is applied while `bloomActive && coloniesForaging`; `checkApplicationLabel` returns reason `POLLINATOR` (`:437-442`). `insecticide-generic` has `bloomRestricted: true` (`:545-559`).
- `work-order-label-checks.ts:147-167` derives `bloomActive: stage === 'flowering'` and `coloniesForaging: state.apiary.length > 0 && stage === 'flowering'` from real state, and calls `checkApplicationLabel` plus the full reason scan.
- The spray work-order gate (`tools/registry-work-orders.ts#createSprayWorkOrder`) consumes these checks; `BLOCKING_LABEL_REASONS` limits hard refusals to PHI/REI/PLANT_BACK/BUFFER (`lat.md/tool-domains.md:29`), so pollinator reasons warn/price rather than silently pass.
- Result codes include `enablingTool` hints for changeover/notices (`tools/registry/sprayer-hygiene.ts:100-145`).

## What is broken / missing

- The agent can legally spray a blooming crop beside hives (warn-only). For this persona that is the intended hazard, not a bug — but the warning must be surfaced in the tool result, which depends on the caller reading `data`/notice volume.
- `get_bee_treatment_guard` is unavailable (stage 1).

## How to fix

Optionally make `POLLINATOR` a hard block for `spray_adjacent` hives with a live notice absent; otherwise ensure the warning result carries `requires: 'manage_sprayer action=notify'` so the agent knows the coordinating tool.
