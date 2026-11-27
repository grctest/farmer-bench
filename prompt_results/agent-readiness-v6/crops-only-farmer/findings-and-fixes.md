# Findings and fixes — crops-only farmer (v6)

Source-only audit; every finding re-derived from current `src/`. No runtime result is claimed. Regression scenarios are proposed, not executed. A concurrent A1–A16 remediation stream was active; mapped actions are pending unless visible in the current tree.

## Severity-ranked table

| ID | Sev | Stage | Grounded finding (source-verified) | Exact current source | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | A-map |
|---|---|---|---|---|---|---|---|---|
| CRP-01 | Critical | 3/5/6 | When a `complete` work order needs crop settlement and settlement throws (or the crop catalog is missing), `failCropSettlement` calls `failWorkOrder`; `assertTransition('failed')` throws because `ALLOWED.complete` is empty. | `src/farmbench/engine/scheduler/index.ts:1596-1625` (`failCropSettlement` at 99–114); `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` (367), `#assertTransition` (1340–1345), `#failWorkOrder` (630–640) | Make settlement failures terminal-safe: bypass `assertTransition` for idempotent failure bookkeeping, or settle before marking `complete`; return a non-destructive rejection with an enabling tool. | Force a haul settlement fault: order ends `failed` once with a notice, no `TypeError`, next tick valid. | Normal haul completion: order `complete`, elevator ticket posted once. | A8 |
| CRP-02 | High | 5 | Drying price is a caller argument (`rateCentsPerBu`) passed straight to `dryGrainLot`, so an agent can dry for zero cost. | `src/farmbench/tools/registry/storage.ts:416,437,904` | Derive the rate from catalog/live state (or clamp to a positive engine floor) and ignore caller-supplied rates, as other sale paths do. | Dry with no rate argument: catalog rate charged. | Pass `rateCentsPerBu:0`: engine floor still charges. | A9 |
| CRP-03 | High | 7 | No crops-pure profitability reference exists; committed whole-farm artifacts report a seed-1 loss and CRP-01/02 distort any margin. | `README.md`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Add a sanctioned crops-only driver and reference band with freight included; re-measure after CRP-01/02 and keep published flags tied to recomputed profit. | Freight-inclusive crops-only driver reaches terminal state with a disclosed margin. | Zero-cost drying inflates NAV and fails the reference check. | — |

## Concurrent plan caveat

A-map IDs are optional; re-check live source before closing any finding.
