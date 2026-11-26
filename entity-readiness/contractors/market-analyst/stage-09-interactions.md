# Stage 9 — Interaction with fields, herds, machines, and staff

## Stage verdict

**Fully functional.** The analyst's paid read touches only marketing-adjacent state (cash/ledger, owner hours, advice visit count) and silently mutates no inventory, field, herd, machine or staff record. Its only labour dependency is the documented 0.25 owner-hours, not machine capacity.

## Persona question

Does advice avoid hidden field/herd/machine dependencies, avoid silently mutating inventory, and is any buyer-reputation guidance grounded in persisted standing?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source=market_analyst`; no field/herd/machine arguments | source-verified |
| Registration / availability predicate | no `prerequisite` on entry `info-advice.ts:44-54`; `availableToolsForState` `registry.ts:498-517` | source-verified |
| Handler | truth reads `state.market`, `state.fields` (read-only reduce), `state.finance.cashCents` `info-advice.ts:143-154`; writes only ledger/finance/wellbeing/infoNetwork `:205-252` | source-verified |
| Engine mutation | no inventory/field/herd/machine/labour write | source-verified |
| Scheduler / Night caller | none (`tick.ts:26-43`); owner hours feed capacity `capacity.ts:205` | source-verified |
| Persisted state + invariants | `assertStateInvariants` unchanged by advice; no cross-domain seam touched | source-verified |
| Observation / alert | standing grounded in `reputationReport` `reputation.ts:226-255` and `get_standing` `observe.ts:1127-1146`, but not in analyst read | source-verified |
| Ledger / NAV settlement | only the 50,000¢ fee posting `info-advice.ts:205-224` | source-verified |
| Exact source symbols | `marketPrice`, `cropStand.cumulativeQuality`, `adjustReputation`, `COUNTERPARTY` | source-verified |

## Full trace

**Public tool / action and exact schema.** `get_advice` accepts only `source`/`topic` aliases; no field id, herd id, machine id or worker id is involved.

**Registration/availability.** The entry declares neither `prerequisite` nor `available` (`info-advice.ts:44-54`), so `availableToolsForState` (`registry.ts:498-517`) does not hide it behind a herd/enterprise domain. The only prerequisites are inside the handler: cash and owner hours. No hidden labour or machine capacity gate exists.

**Handler.** The yield truth branch *reads* `state.fields` via `field.cropStand?.cumulativeQuality * field.acres` (`info-advice.ts:148-152`) but performs no write. The price branch reads `state.market`/`marketPrice` (`:143-146`). The default branch reads `state.finance.cashCents` (`:154`). Writes are confined to `ledger`, `finance.cashCents`, `extendedSystems.wellbeing.workedHoursToday`, `extendedSystems.infoNetwork.adviceVisits` (`:225-252`). **No inventory lot, field, cropStand, herd, machine or labour record is mutated** — the audit's "reading advice does not silently mutate inventory" check passes.

**Scheduler/Night.** No advice tick system (`tick.ts:26-43`). The owner-hour charge (`+0.25`) is visible to `capacityResourcesForState` via `workedHoursToday` (`capacity.ts:205`), so the labour effect is the documented one, not a hidden machine-capacity coupling. When `wellbeing` is absent the charge is skipped (MA-07), which is a drift rather than a cross-domain dependency.

**Persisted state/invariants.** The only persisted mutations are the ledger/cash/hours/visit counter described above. `assertStateInvariants` validates the cash/ledger equality (`invariants.ts:699-700`) and safe-integer cash (`:967-968`); both hold because cash is refreshed from the ledger (`info-advice.ts:232`).

**Observation / standing.** Buyer-reputation guidance is not delivered by this tool. Reputation is a separate, persisted graph: `COUNTERPARTY` keys (`reputation.ts:18-28`), `reputationBand` bands (`:43-58`), `reputationReport` (`:226-255`) and `get_standing` (`observe.ts:1127-1146`). These bands are grounded in real standing and feed real channel prices (`market-sale-paths.ts:129`, `markets.ts:615`), so any reputation guidance would be groundable — but the analyst does not expose it (MA-04/MA-05). This is the one partial caveat in an otherwise clean stage.

**Ledger/NAV.** Sole posting is the fee (`info-advice.ts:205-224`); no field/herd inventory value is re-marked.

## Positive and negative regression scenarios

- **Positive:** Snapshot all fields, herds, inventory lots, machines and workers; call `get_advice source=market_analyst topic=yield`; assert only `ledger`, `finance.cashCents`, `workedHoursToday` and `adviceVisits` differ, and `assertStateInvariants` passes on the next tick.
- **Negative:** Assert no `adjustReputation`/`recordSaleReputation` call is reachable from `get_advice` (standing-neutral — MA-05); assert `buyerTerms`/standing band in observation is unchanged by the purchase; after a fix, a buyer-reputation topic must read `reputationReport` rather than invent a band.

## Stage findings

No stage-9 wiring defect; the only caveat (no analyst-provided standing guidance) is tracked as MA-05 (Medium) in [findings-and-fixes.md](findings-and-fixes.md).
