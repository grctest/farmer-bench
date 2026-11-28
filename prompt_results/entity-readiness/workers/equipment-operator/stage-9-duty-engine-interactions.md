# Stage 9: Operator duties and engine interactions

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Planting/spray/harvest work orders | `fieldWorkToolEntries`, `scheduler` gate (`scheduler/index.ts:270`) | source-verified | qualified binding changes crop state via agronomy |
| Hauling changes inventory | `crop-haul.ts`, `harvest-logistics.ts` | source-verified | haul settlement moves lots |
| Machine setup/calibration | `checkMachineConfigure` (`machinery.ts`), `machinery-system.ts` calibration | source-verified | gate machine setup |
| Cold-start delay | `machinery-system.ts:320,1727` | source-verified | first job risk/cost (OPE-04) |
| Observation disclosure | `buildObservation` (`observe.ts:2714-2739`), `get_worker_exposure` | source-verified | skill/certs/specialty/fatigue/hours/wage/no-show/calibration/blocked work |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Field-work, scheduler, machinery and observation tools registered once. |
| Reachable | Qualified operator + work order + serviceable machine. |
| Executed | Dispatcher → handler → scheduler gate → engine mutation (crop/inventory/machinery). |
| Effective | Operator work changes field crop state and inventory; machine risk affects wear/loss. |
| Observable/recoverable | `get_action_capacity`/observation publish blocked bindings and enabling tools. |
| Settled/durable | Mutations persist in field/inventory/machinery state; runtime survival not probed. |
| Repeatable/economical | Deterministic bindings; no run executed. |

## Stage-specific trace

`operatorQualifiedForOperation` is the single binding authority for planting/spray/harvest/haul (`scheduler/index.ts:270-393`); machine calibration and cold-start effects are consumed downstream in `machinery-system.ts` (OPE-04). Observation publishes a readiness view per hand (role/skill/fatigue/certs) plus owner/crew capacity, so a blocked spray or haul binding has a visible reason and enabling tool.

## Stage findings and fixes

OPE-04 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a qualified operator completes a haul and inventory lots increase.
- Negative: a blocked spray binding reports which cert is missing and names `manage_workforce certify`.
- Probe status: **not run**.
