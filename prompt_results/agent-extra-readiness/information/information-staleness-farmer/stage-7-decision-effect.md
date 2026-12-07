# Stage 7: Decision effect

Does refreshing a stale item change a work order or settled outcome?

- Stage gate: Effective + Settled/durable
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Expired imagery cannot be prescribed | Pass | `imagery.ts:274-283` returns `PRECONDITION_FAILED` with `enablingTool: order_imagery` |
| Fresh imagery changes real state | Pass | `imagery.ts:308-315` writes per-zone variable irrigation multipliers via `setVariableIrrigation` |
| Prescription is priced | Pass | `imagery.ts:317-333` posts a 45,000c labour/cash entry (`PRESCRIPTION_COST_CENTS`) |
| Advice feeds a work-order gate | Pass | advice reads retained in `adviceReads`; spray/equipment paths read them (`info-state.ts:173-217`) |
| Advice expiry removes it from gates | Pass | `activeAdviceReads` filters expired reads (`info-state.ts:240-253`) |

## Trace

- Tool/schema: `apply_imagery_prescription`, downstream spray/plant tools.
- Registration/availability: `tools/registry/imagery.ts:57`; `phase: M/A/E`.
- Handler: `applyImageryPrescription`.
- Engine mutation: `setVariableIrrigation` then a ledger entry.
- Scheduler/Night caller: variable irrigation is consumed by irrigation ticks; the prescription itself is a same-turn mutation.
- Persisted state/invariants: per-zone irrigation factors persist on the field.
- Observation/alert: subsequent `get_imagery_status` shows the new order and `fresh`.
- Ledger/NAV: cash credit, labour debit.
- Source symbol: `src/farmbench/engine/imagery.ts:264`
- Evidence class: source-verified

## What works

Staleness is not cosmetic: an expired reading is refused at the mutation boundary, and a fresh one changes a persisted agronomic input. Refreshing therefore changes a downstream decision.

## What is broken or missing for an AI agent

Nothing material. The prescription requires pre-existing management zones, and the refusal names `soil_test` with `samplingMode: precision_grid`, which is a correct, actionable redirect.
