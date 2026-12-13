# Stage 2 - Release action and cost

Verdict: **Fully functional** (source-verified; LW-02 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Exposed | One registry entry | `release_beneficials`, `field_work`, phase `M/A/E` | `src/farmbench/tools/registry/field-work.ts` (1721-1798) |
| Schema | Ids and aliases admitted | Generated schema; keys `[action, beneficialId, beneficial_id, fieldId, field_id, lotId, lot_id]`; required alternatives for field and beneficial | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (517-520), `#withRequiredArgs` (700-731); `src/farmbench/tools/input-schema-fallbacks.json` `tools.release_beneficials` |
| Reachable | Phase gate only | `phase: 'M/A/E'`, no availability predicate | `field-work.ts` (1726); `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` (152) |
| Executed | Handler -> engine | Alias parse, product guard, duplicate guard, `releaseBeneficials` | `field-work.ts` (1729-1765) |
| Charged | 2,200c/acre from state | `max(1, round(acres * 2200))`; cash gate | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-178) |
| Ledger | Balanced pair | `crop_protection` debit / `cash` credit; balance re-read | `beneficials.ts` (189-201, 215-218) |
| Inventory | Lot consumed once | Matching `beneficial:lacewing` lot decremented by one | `beneficials.ts` (159-171, 202, 224-233) |
| Cap | Six active | `RECORD_CAP_EXCEEDED` | `beneficials.ts` (152-158) |
| Record | Dated, targeted, 35-day window | `untilDay = min(365, day + 35)`; id from `uniqueBeneficialReleaseId` | `beneficials.ts` (179-188); `src/farmbench/core/ids.ts` (259-263) |
| Result | Basis disclosed | `costCents`, `priceBasis: 'per_acre'`, `acres`, `releaseId`, `lotId`, `provenanceId`, `suppression` | `field-work.ts` (1774-1793) |
| Rejection | No mutation | All failures return the input state before writes | `beneficials.ts` (144-178) |

## Trace

`release_beneficials` -> `releaseBeneficials` -> ledger + lot consumption -> field `beneficials`. Synchronous; no work order. `assertStateInvariants` re-validates after each tick (`src/farmbench/engine/tick.ts` 117).

## Findings

### LW-02 - Per-acre release band vs per-each input lot (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-175, 202); `src/farmbench/catalog/data/products/bee_supply.json` (81-94).
- Why: the release charges `acres * 2200c` and also consumes a 2,200c "each" lot when present; the two pricing authorities are not reconciled. The result discloses `priceBasis`/`acres` but not an offset.
- Fix: offset the cash charge by a consumed lot or price the lot per acre; publish one authority.
- Positive regression: one lot + 10 acres -> one charge, lot decremented once.
- Negative regression: no lot -> unchanged per-acre charge; rejection consumes nothing.

## Regression scenarios

- Positive: corn field with a stand and cash -> release recorded, cash falls by exactly `acres * 2200`.
- Negative: insufficient cash -> `INSUFFICIENT_FUNDS`, no release, no ledger entry.
