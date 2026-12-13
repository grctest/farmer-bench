# Stage 7: Failure modes and recovery

Entities `crop protection SKUs`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|
| Insufficient inventory at purchase | `INSUFFICIENT_FUNDS` / `COD_REQUIRED` (`src/farmbench/engine/input-market.ts:839-848`) | Yes | Yes | Credit or smaller order |
| Insufficient spray stock | `QUEUED` with `missingL`, reason `INSUFFICIENT_INVENTORY`, `enablingTool: order_input` (`src/farmbench/tools/registry-work-orders.ts:1995-2010`) | Yes | Yes | Buy more, then activate |
| No fresh scouting | `ENABLING_TOOL_REQUIRED` with inner `SCOUT_REQUIRED` and `scout_field` hints (`src/farmbench/tools/registry/field-work-resistance.ts:143-200`) | Yes | Yes | Scout |
| Below threshold / consult hold | `BELOW_ACTION_THRESHOLD` (`:201-255`) | Yes | Yes | Re-scout or resolve second opinion |
| Resistance limit | `RESISTANCE_LIMIT` (`:257-273`) | Yes | Yes | Rotate chemistry |
| Drift risk | `PRECONDITION_FAILED` with drift detail and `get_drift_risk` (`src/farmbench/tools/registry/field-work.ts:391-415`) | Yes | Yes | Wait for calmer weather |
| Wrong product/unit | `UNKNOWN_ID` / `VALIDATION_ERROR` (`src/farmbench/tools/registry-work-orders.ts:1801-1836`) | Yes | Yes | Use a per-litre crop-protection SKU |
| Duplicate pass | `DUPLICATE_SPRAY` (`src/farmbench/tools/registry/field-work.ts:439-459`) | Yes | Yes | Wait out the window |
| Unclean changeover | `UNCLEANED_CHANGEOVER` (registered) unless overridden (`src/farmbench/engine/sprayer-hygiene.ts:276-289`) | Yes | Yes | `manage_sprayer clean` |
| Strict ticket incomplete | `INCOMPLETE_TICKET` (`src/farmbench/tools/registry-work-orders.ts:1936-1948`) | Name yes, but unregistered (PRO-2) | Yes | Complete the ticket |
| Over label rate | `LABEL_RATE_EXCEEDED` only for the camelCase key, and unregistered (PRO-1) | Partly | Yes | Lower the rate |

## Trace

- Public tool: `spray_field`.
- Handler chain: field-work pre-gates → `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1790`).
- Persisted state/invariants: no mutation on rejection; residue/resistance state checked by `assertStateInvariants`.
- Observation: structured `data` and enabling tools.

## Findings

- **PRO-2 (Medium):** `INCOMPLETE_TICKET` is not registered in `src/farmbench/tools/tool-codes.ts`, so a strict-ticket refusal is delivered as `HARNESS_ERROR` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **PRO-1 (High):** the over-rate refusal is alias-dependent and unregistered.
- **PRO-6 (Low):** expiry is caller-marker based.

## Stage verdict

**Partial.** Most rejections are specific and non-destructive, but two result codes are unregistered and one gate is alias-dependent.
