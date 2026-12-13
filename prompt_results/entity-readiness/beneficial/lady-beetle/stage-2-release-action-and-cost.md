# Stage 2 - Release action and cost

Verdict: **Fully functional** (source-verified; LB-02 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Exposed | Exactly one registry entry | `release_beneficials`, domain `field_work`, action `release_beneficials`, phase `M/A/E` | `src/farmbench/tools/registry/field-work.ts` (1721-1798) |
| Schema | Field and beneficial id admitted, aliases included | Generated schema from `fallbackInputSchema` + `withRequiredArgs`; per-tool keys `[action, beneficialId, beneficial_id, fieldId, field_id, lotId, lot_id]`; required alternatives `[[fieldId, field_id], [beneficialId, beneficial_id]]` | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (517-520), `#withRequiredArgs` (700-731), `#TOOL_REGISTRY` (790-840); `src/farmbench/tools/input-schema-fallbacks.json` `tools.release_beneficials` |
| Reachable | Phase gate only; no domain prerequisite | `phase: 'M/A/E'`; no `available`/`prerequisite` predicate on the entry | `src/farmbench/tools/registry/field-work.ts` (1726); `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` (152) |
| Executed | Handler routes to the engine | `invoke` parses aliases, rejects unknown product and same-day duplicates, calls `releaseBeneficials` | `field-work.ts` (1729-1765) |
| Charged | Cost from persisted field state | `costCents = max(1, round(field.acres * 1800))`; `INSUFFICIENT_FUNDS` when `cashCents < costCents` | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-178) |
| Ledger | One balanced posting | Debit `crop_protection`, credit `cash`; `finance.cashCents` re-read from the ledger balance | `beneficials.ts` (189-201, 215-218); `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` |
| Inventory | Matching lot consumed exactly once | Lot found by `beneficial:<id>` (and optional `lotId`), one unit decremented; no lot leaves the cash-only path intact | `beneficials.ts` (159-171, 202, 224-233) |
| Cap | Six active releases per field | Active records counted with `isActiveBeneficialRelease`; `RECORD_CAP_EXCEEDED` at 6 | `beneficials.ts` (152-158) |
| Record | Dated release with target and window | `{ id, beneficialId, releasedYearIndex, releasedDay, untilDay: min(365, day + 30) }`; id from `uniqueBeneficialReleaseId` across all fields | `beneficials.ts` (179-188); `src/farmbench/core/ids.ts#uniqueBeneficialReleaseId` (259-263) |
| Result | Cost basis disclosed | Result data returns `costCents`, `priceBasis: 'per_acre'`, `acres`, `releaseId`, `lotId`, `provenanceId`, `suppression` | `field-work.ts` (1774-1793) |
| Rejected posts nothing | No mutation before any rejection | Every failure returns `{ state, code }` before the ledger or inventory write | `beneficials.ts` (144-178); `field-work.ts` (1737-1758) |

## Trace

`release_beneficials` -> `releaseBeneficials` -> `postLedgerEntry` + `consumeBeneficialLot` -> field `beneficials` array. The release is a synchronous field mutation; no work order or Night pass is required. `assertStateInvariants` runs after each tick (`src/farmbench/engine/tick.ts` 117) and re-validates the release list (`src/farmbench/engine/state/invariants-extra.ts` 468-496).

## Findings

### LB-02 - Per-acre release band vs per-each input lot (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-175, 202); `src/farmbench/catalog/data/products/bee_supply.json` (66-79); `src/farmbench/catalog/provisional.ts` (837-845).
- Why: the release charges `acres * 1800c`, but the same product id is sold as an "each" lot at 1800c. When a matching lot exists it is consumed and the full per-acre charge is still posted, so a 10-acre release with one lot pays 18,000c + 1,800c for the same band. The result now states `priceBasis: 'per_acre'` and `acres`, which mitigates the ambiguity but not the double charge.
- Fix: treat a consumed lot as payment (offset the cash charge, keep the per-acre band as fallback) or drop lot consumption; publish one pricing authority in the tool result.
- Positive regression: one matching lot + 10-acre field -> exactly one pricing authority charges, lot decremented once.
- Negative regression: no lot -> per-acre cash charge unchanged; a rejected release posts no cash and consumes no lot.

## Regression scenarios

- Positive: soybean field with a stand and cash >= acres * 1800 -> one release added, cash falls by exactly the charge, one ledger pair.
- Negative: cash below the charge -> `INSUFFICIENT_FUNDS`, no release, no ledger entry, lot untouched.
