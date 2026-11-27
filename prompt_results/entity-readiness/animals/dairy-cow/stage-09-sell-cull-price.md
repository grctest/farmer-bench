# Stage 9 — When to sell or cull, and price by grade

**Verdict: Partially functional.** Shared sale gate and no caller price override; dairy-specific cull triggers are missing. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `cullClassForHerd` dairy falls to default `open_cow` branch | `src/farmbench/engine/livestock-cohorts.ts:1383-1491` (default `:1480-1490`) | source-verified |
| No mastitis/screen/2190-day aged-cow cull in that function | `livestock-cohorts.ts:1480-1490` (absence) | source-verified |
| All outlets use `livestockSaleGate` | `livestock-sale-gate.ts:274`; callers stage 8 source matrix | source-verified |
| Caller `grade`/`gradeMultiplier` ignored | `src/farmbench/tools/registry/markets.ts:1284-1287` | source-verified |
| `transportWelfare` applies to cull/calf haul | `livestock-welfare.ts:320-366`, `livestock-processing.ts:827-840` | source-verified |

## Full trace

- **Public tool / exact schema.** Milk sale, `sell_livestock`, `send_to_processing`; grade/price not caller-controlled.
- **Handler / engine mutation.** Gate blocks withdrawal/temperature/SCC/quarantine/deadstock; accepted sale posts cash once.
- **Night caller.** Night settlement consumes persisted lots.
- **State + invariants.** Herd condition/health/SCC/mastitis/screen drive eligibility; deadstock blocked.
- **Observation / alert.** Specific rejection codes with enabling tools.
- **Ledger / NAV.** Cash and inventory write-down.
- **Exact source symbols.** `cullClassForHerd` `livestock-cohorts.ts:1383`; `livestockSaleGate` `livestock-sale-gate.ts:274`; `transportWelfare` `livestock-welfare.ts:320`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **DC-03 (Medium):** no dairy-specific cull class for chronic mastitis, failed antibiotic screen, low production or 2190-day age; `open_cow` only uses breeding status/daysOpen/condition.
- Beef-calf and cull-cow prices are distinct catalog products (`CULL_PRODUCT_BY_SPECIES.dairy_cow='cull-cow'`, `animals.json:121`). Pass.
