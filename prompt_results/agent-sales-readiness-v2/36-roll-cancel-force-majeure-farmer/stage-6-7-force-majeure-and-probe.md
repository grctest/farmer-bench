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

The gate is real and fail-closed: caller `filed`/`inspectorSignoff`/`weatherRecord` booleans are ignored, and a claim with no recorded evidence returns `CLAIM_DENIED`. The problem is the evidence side: `fileForceMajeureRecord` (`marketing-contracts.ts:232`) has **no caller** and there is no registered `file_force_majeure` tool; `SAFETY_INSPECTION_DONE` / `safety_inspection_done:` have no writer (`rg`). With no way to produce the evidence, `claim_force_majeure` can never be granted in normal play (F36-1).

If granted, relief waives the shortfall buyback but still books the published shortfall-cancellation fee band as a reconciliation cost (`111-116`, `1010-1062`), so relief is not free.

## Stage 7 — Dispatcher probe

Not run: a dispatcher probe is not authorised by the audit brief. By source, roll and cancel mutate state and post cash; force-majeure mutates state only if evidence exists, which no public tool can create.
