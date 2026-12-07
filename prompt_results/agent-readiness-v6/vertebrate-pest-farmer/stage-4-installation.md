# Stage 4 - Installation

Install a wildlife control, post cash, prune expired controls and keep a bounded dated record.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `install_wildlife_control` at order 91.2 with an `advisoryOnly` extra arg. |
| Reachable | Pass | `M/A/E`, a real field, cash and (by default) an economic-payback decision. |
| Executed | Pass | Handler calls `installWildlifeControl`; engine posts the ledger. |
| Effective | Pass | Control record persists and feeds `controlEfficacy`/`wildlifeDamageRemainingForSpecies`. |
| Observable/recoverable | Pass | Duplicate, cap, cash and below-threshold refusals are specific. |
| Settled/durable | Pass | Ledger cash is derived from the posting; record is dated and expires. |
| Repeatable/economical | Partial | Payback is enforced by default, but it can be computed from hidden pressure when the sighting is stale. |

## Trace

- **Tool/schema:** `install_wildlife_control` (`M/A/E`, `field_work`), reads `fieldId`/`field_id`, `controlId`/`control_id`, optional `advisoryOnly` (`src/farmbench/tools/registry/wildlife.ts:118-143`).
- **Registration/availability:** order 91.2; no `available` predicate.
- **Handler:** validates control id, calls `installWildlifeControl` with `requireEconomicPayback: advisoryOnly !== true`, and enriches success with targets and decision data (`src/farmbench/tools/registry/wildlife.ts:127-157`).
- **Engine mutation:** rejects unknown field/product, duplicate active control, cap of 4 active controls, and insufficient cash. Cost is `max(1, round(acres * costCentsPerAcre))`. It computes a treatment decision, refuses below threshold unless advisory, posts `crop_protection`/cash, prunes expired controls, appends a dated record and returns the catalogue (`src/farmbench/engine/wildlife.ts:642-746`).
- **Scheduler/Night caller:** none; controls decay by elapsed clock, not by a Night mutation.
- **Persisted state/invariants:** `WildlifeControlRecord` (id, controlId, installed year/day); cap 4 (`src/farmbench/engine/wildlife.ts:138-142`).
- **Observation/alert:** install response includes `economicThreshold`, `preventableLossCentsPerAcre`, `netBenefitCentsPerAcre`, whole-field loss/benefit and `economicPaybackAdvisoryOnly` (`src/farmbench/engine/wildlife.ts:729-744`).
- **Ledger/NAV:** `crop_protection` debit, cash credit; `finance.cashCents` from `accountBalanceCents` (`src/farmbench/engine/wildlife.ts:696-727`).
- **Source symbol:** `src/farmbench/engine/wildlife.ts#installWildlifeControl`.
- **Evidence class:** source-verified.

## Stage result

Installation is live and guarded. Unique ids come from all retained controls, and expired controls are pruned before the cap check. The payback decision can use hidden pressure after a stale sighting (`src/farmbench/engine/wildlife.ts:672-683`), which is another facet of IC-62-1.
