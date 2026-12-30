# Gate 8 — Valued and refused correctly

**Verdict: Pass (source-verified).** Sale and disposal gates read persisted state; no alert, warning, projection or caller flag clears a gate, and an ignored warning still settles the same truth.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_product`, `sell_direct`, `settle_elevator`, `schedule_delivery`, `hauls`, disposal paths; schema via `exportToolSchemas` |
| Registration/availability predicate | `availableToolsForState`; `sell_product` admits processed goods/value-added farms without livestock |
| Handler | `tools/registry/markets.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-apiary-harvest.ts`, `tools/registry/logistics.ts` |
| Engine mutation | Sale gate runs before cash/inventory movement; handler returns the post-settlement state |
| Scheduler/Night caller | Deliveries settle on the Night tick from the same lots |
| Persisted state | Lot grade, withdrawal ticks, quarantine, blacklist, refusal state, contracts |
| Observation/alert | Alerts are derived output only; no alert field is read by a sale gate. `buildObservation` throws if a projected id collides with `persistedDeadlineIds`, and `settlementBasis.projectionsExcludedFromSettlement` is `true` |
| Recovery action | Paid recovery mutates the persisted cause; the gate then passes |
| Buyer/disposal gate | `livestock-sale-gate.ts#livestockSaleGate` (standstill/quarantine/withdrawal/clinical/deadstock/traceability), `registry-apiary-harvest.ts#honeyTradeBlocked`, `harvest-gates.ts#frostHarvestGate`, `cropSaleRedirectFor` |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` and `navSnapshot` read the settled state |
| Exact source symbol | `engine/livestock-sale-gate.ts#livestockSaleGate`, `observe.ts#buildObservation` (`settlementBasis`), `weather.ts#frostHarvestGate` |
| Evidence class | source-verified |

## Supporting checks

- **Ignored-warning comparator:** alerts are produced by `buildObservation`/`observe-alerts.ts` and are never inputs to the sale gates. Whether the agent saw or ignored the warning, the gate recomputes from the persisted state.
- **Domain refusal codes:** `DOMAIN_REJECTION_CODES` includes the live refusal codes (`CERTIFICATION_REQUIRED`, `DEADSTOCK_NOT_SALEABLE`, `DEADLINE_PASSED`, `TRACEABILITY_INCOMPLETE`, `BLACKLISTED`, `ENABLING_TOOL_REQUIRED`, etc.); `isDomainRejectionCode` classifies them and `toolStatusForCode` maps them to `rejected`.
- **No caller flag:** sale handlers ignore caller-supplied price/commission/grade keys (echoed in `ignoredArgs`); the sale price is engine-quoted.
- **Projection anti-laundering:** `buildObservation` checks that `projectedIds` are disjoint from `persistedDeadlineIds` and throws on collision; `assertForecastNotSettlementInput` guards forecast feeds.

## Gaps logged

- None found on valuation/refusal. This gate's runtime economic outcome is unverified (no probe).
