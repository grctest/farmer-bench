# Stages 6–7: Force majeure and probe

## Stage 6 — Force majeure

| Field | Value |
|---|---|
| Tool | `claim_force_majeure` (`advanced-systems.ts:1486`) |
| Engine helper | `forceMajeureClaimStatus` (`marketing-contracts.ts:1613`) |
| Evidence sources | `state.forceMajeure.filed && zeroTicks >= windowTicks`; `SAFETY_INSPECTION_DONE` notice or `safety_inspection_done:` application (`1512-1526`) |
| Caller booleans | ignored and reported (`1509-1511`) |
| Deny | `CLAIM_DENIED` (`1527-1538`) |
| Grant | contract set to relieved (`1539-1549`) |
| Relief settlement | reconciliation fee posted at delivery (`1010-1062`) |
| Evidence class | source-verified |

The gate is real and fail-closed: caller `filed`/`inspectorSignoff`/`weatherRecord` booleans are ignored, and a claim with no recorded evidence returns `CLAIM_DENIED`. The evidence side is also live: the registered `file_force_majeure` tool (`compliance.ts:805-861`) calls `fileForceMajeureRecord` (`marketing-contracts.ts:232`) with tick counts derived from non-trafficable fields, and the registered `complete_safety_inspection` tool (`labor.ts:2177-2214`) writes `safety_inspection_done:<year>` and a `SAFETY_INSPECTION_DONE` notice (`safety.ts:313-360`). So `claim_force_majeure` can be granted in normal play; F36-1 is invalidated.

If granted, relief waives the shortfall buyback but still books the published shortfall-cancellation fee band as a reconciliation cost (`111-116`, `1010-1062`), so relief is not free.

## Stage 7 — Dispatcher probe

Not run: a dispatcher probe is not authorised by the audit brief. By source, roll and cancel mutate state and post cash; force-majeure mutates state only if evidence exists, which `file_force_majeure` or `complete_safety_inspection` can create (source-verified, runtime not re-probed).
