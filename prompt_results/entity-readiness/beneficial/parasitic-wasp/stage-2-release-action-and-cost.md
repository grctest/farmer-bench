# Stage 2 - Release action and cost

Verdict: **Fully functional** (source-verified; PW-02 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Exposed | One registry entry | `release_beneficials`, `field_work`, phase `M/A/E` | `src/farmbench/tools/registry/field-work.ts` (1721-1798) |
| Schema | Ids and aliases admitted | Keys `[action, beneficialId, beneficial_id, fieldId, field_id, lotId, lot_id]`; required alternatives | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (517-520), `#withRequiredArgs` (700-731); `src/farmbench/tools/input-schema-fallbacks.json` |
| Reachable | Phase gate only | No availability predicate | `field-work.ts` (1726); `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` (152) |
| Executed | Handler -> engine | Alias parse, product guard, duplicate guard, `releaseBeneficials` | `field-work.ts` (1729-1765) |
| Charged | 2,600c/acre | `max(1, round(acres * 2600))`; cash gate | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-178) |
| Ledger | Balanced pair | `crop_protection` debit / `cash` credit | `beneficials.ts` (189-201, 215-218) |
| Inventory | Lot consumed once | Matching lot decremented | `beneficials.ts` (159-171, 202, 224-233) |
| Cap | Six active | `RECORD_CAP_EXCEEDED` | `beneficials.ts` (152-158) |
| Record | Dated, targeted, 25-day window | `untilDay = min(365, day + 25)` | `beneficials.ts` (179-188); `src/farmbench/core/ids.ts` (259-263) |
| Result | Basis disclosed | `costCents`, `priceBasis`, `acres`, `releaseId`, `lotId`, `provenanceId`, `suppression` | `field-work.ts` (1774-1793) |
| Rejection | No mutation | Failures return input state before writes | `beneficials.ts` (144-178) |

## Trace

`release_beneficials` -> `releaseBeneficials` -> ledger + lot consumption -> field `beneficials`. Synchronous; no work order. Invariants re-validate after each tick (`src/farmbench/engine/tick.ts` 117).

## Findings

### PW-02 - Per-acre release band vs per-each input lot (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-175, 202); `src/farmbench/catalog/data/products/bee_supply.json` (96-109).
- Why: `acres * 2600c` plus a consumed 2,600c "each" lot; no offset, so one acre can pay twice.
- Fix: offset the charge by the lot, or price the lot per acre.
- Positive regression: one lot + 10 acres -> one charge, one decrement.
- Negative regression: no lot -> unchanged charge; rejection consumes nothing.

## Regression scenarios

- Positive: corn field with a stand and cash -> release recorded, cash falls by exactly `acres * 2600`.
- Negative: insufficient cash -> `INSUFFICIENT_FUNDS`, no release.
