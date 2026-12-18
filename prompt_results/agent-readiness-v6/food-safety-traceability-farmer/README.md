# Food-safety and traceability farmer - agentic readiness audit

Persona prompt: `prompts/scenario-prompts/37-food-safety-traceability-farmer.md`.
Mode: **source-only audit**. No tests, check chain, dispatcher probe or live model provider was run
(operator constraint). Every runtime gate is therefore reported as *not re-probed*.

## Overall verdict

| Dimension | Result |
| --- | --- |
| Overall | **Partially functional** |
| Technical support | **Partially functional** - core livestock/product sale gates are wired and state-derived, but at least three advertised loops are dead or unreachable (honey sale, chain-audit credit, residue-failure recovery) and several gates disagree across outlets. |
| Economic result | **Not verifiable** - a 365-day fixed-seed run was not executed. Source arithmetic is reported where it is decisive; no profitability claim is made. |

A source-only audit can establish a defect or an impossibility; it cannot establish runtime success.
No claim in this folder is marked `runtime-probed`.

## Season parameters used for the plan

Recorded once here and repeated in every stage document so any future evidence stays comparable:

| Parameter | Value |
| --- | --- |
| Seed | `1` (the fixed-mode fallback seed; no run was executed) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` forces it) |
| Opening scenario | `standard` (canonical opening id; empty seed) |
| Horizon | 365 days / 1,460 ticks, `yearIndex` 0 |
| Difficulty / observability / perturbation / stance | `standard` / `full` / `baseline` / `pragmatist` (defaults) |
| Livestock detail / spatial | `individual` / 1 m cells, zones and grid enabled |

The planned season script is in [verification.md](verification.md). It is a plan, not a result.

## Evidence classes

Every material claim is tagged with one of:

- **source-verified** - read from the current source tree during this audit.
- **committed-artifact** - read from a committed document, test expectation or reference JSON.
- **historical** - a prior report's claim, cited for finding IDs only, never for current status.
- **runtime-probed** - *none in this folder* (prohibited by the operator).

## Deliverables

| File | Section-3 stage | Contents |
| --- | --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation | `get_food_safety_status`, `get_herd_status`, `get_observation`; what is visible and what is not |
| [02-treatment-discipline.md](02-treatment-discipline.md) | 2. Treatment discipline | `manage_livestock action=treat`, `recordTreatment`, dose/route/script/scope/withdrawal |
| [03-residue-testing.md](03-residue-testing.md) | 3. Residue testing | read-only status vs the buyer test in `sell_product`; seeded outcomes, fines, retries |
| [04-traceability.md](04-traceability.md) | 4. Traceability | `process_value_added_batch`, `get_value_added_status`, `file_log_entry`, lineage retention |
| [05-sale-gates.md](05-sale-gates.md) | 5. Sale gates | `sell_product`, `manage_livestock sell`, `send_to_processing`, processor queue, direct and finished-good sales, grain inspection |
| [06-evidence.md](06-evidence.md) | 6. Evidence | `record_chain_audit`, `get_chain_audit`, `verify_field`, `file_log_entry`, missing-record pricing |
| [07-profit.md](07-profit.md) | 7. Profit | settlement reconciliation, fines, inventory removal, receivables, cash, NAV; technical vs economic |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Ranked findings with exact fix symbols and positive/negative regression scenarios |
| [verification.md](verification.md) | - | What was verified, what could not be, and the planned 365-day verification script |

## Headline findings

Severity ranking uses the prompt's definitions (Critical / High / Medium / Low). Full detail and
fixes are in [findings-and-fixes.md](findings-and-fixes.md).

| ID | Severity | One-line |
| --- | --- | --- |
| FS-37-01 | Critical | Harvested honey is minted without lineage, so every honey cash outlet refuses `TRACEABILITY_INCOMPLETE`; `manage_bees action=sell_honey` has no handler. |
| FS-37-02 | High | `chainAuditReport.traceable` is unreachable (at most 5 of 32 duties can be evidenced), so the 5,000c clean-audit credit can never post and honey neighbour sales are permanently refused. |
| H-37-1 | High | Withdrawal matching falls back to the product's species table when source herd ids are omitted or incomplete; several readouts and gates pass incomplete lineage. |
| FS-37-03 | High | A failed residue test is permanent: no retest, no disposal path for raw lots, book value stays on NAV, and every retry docks buyer standing again. |
| FS-37-04 | High | `send_to_processing` skips the residue buyer test and lot food-safety hold that `manage_livestock action=processor_delivery` applies. |
| FS-37-05 | High | `treat` with an unlisted product accepts `withdrawalTicks: 0`, recorded as a zero-day withdrawal, so sale is unblocked. |
