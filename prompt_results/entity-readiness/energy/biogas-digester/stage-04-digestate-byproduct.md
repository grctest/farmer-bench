# Stage 04 — Digestate byproduct — biogas digester

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: product ID `digestate`, 10 kg/head/season, 2¢/kg | `engine/diversified-enterprises.ts:287-289` |
| source-verified: integer lot minted at settlement | `engine/diversified-enterprises.ts:1015-1017,1052,1065-1073` |
| source-verified: `applyDigestate` consumes lot into soil once per field/day | `engine/diversified-enterprises.ts:1092-1201` |
| source-verified: `NO_DIGESTATE_INPUT` names `settle_biogas_revenue` | `engine/diversified-enterprises.ts:1129-1135` |
| source-verified: `byproductSaleGate` refuses digestate sale and names `apply_digestate` | `engine/diversified-enterprises.ts:298-322` |

## Full implementation trace

**Public tool/action.** `apply_digestate` via `tools/registry/diversification.ts` (invoke near `:456`), with field ID resolved from state.

**Registration/availability.** Phase `M/A/E`; handler requires an installed digester, a known field that is not an energy site, and an unspent digestate lot with positive quantity.

**Handler → engine mutation.** `settleBiogasRevenue` computes `digestateKg = max(1, head × 10)` and `digestateValueCents = kg × 2`, mints lot `DIGESTATE-<digester>-<year>` with integer quantity and value, and debits inventory / credits other_income. `applyDigestate` finds the first positive lot, consumes `min(lot.quantity, max(1, round(acres)))` kg via `consumeInventoryQuantity`, debits fertilizer / credits inventory for the consumed share, and writes `soil` via `applyNutrients`, residue and `lastDigestateDay/YearIndex`. Duplicate same-day application returns `ALREADY_APPLIED`.

**Scheduler/Night.** No separate Night mint; the lot is created synchronously by settlement and consumed synchronously by application.

**Persisted state/invariants.** Integer kg and cents; lot quantity monotonic downward; field stamps persist across ticks.

**Observation/alert.** `digesterStatus.digestateLots` publishes lot ID, kg and value (`diversification.ts:572-595`); rejection data names the next tool.

**Ledger/NAV/settlement.** Value is booked once to inventory at settlement and transferred to fertilizer at application — no double income.

## Conclusion

The byproduct is a real, integer, caller-proof lot consumed into persisted soil state. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
