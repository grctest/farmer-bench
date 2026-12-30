# Gate 6 — Observable and actionable

**Verdict: Partially functional.** Most conditions have a readout with an enabling tool
(`buyerStanding`, `namedDeadlines`, blacklist/standstill alerts, `get_food_safety_status`,
`forcedWindowDeadline`, wet-holding notices). The per-lot `saleableLots` readout omits the
hold/quarantine/refusal block and defaults `enablingTool` to `sell_spot` (F7); the six
unregistered codes (F1) additionally hide the reason behind a harness error.

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `get_observation`, `get_food_safety_status`, `get_elevator_matrix`, `get_market_standing`, `get_processor_queue`, `get_inventory`, `get_nav_breakdown`, `get_livestock_status` (read tools) |
| Registration / availability predicate | `observe.ts#observeToolEntries` / `observability.ts`; phase `'*'` for read tools |
| Handler | `observe.ts#buildObservation`; `observe-views.ts` saleable-lot projection; `w3-read-tools.ts#get_food_safety_status`; `observe-alerts.ts` domain alerts |
| Engine mutation | Read-only (no state change) — asserted read-only except `get_observation` returning `stateHash`/`navCents` from existing seams |
| Scheduler / Night caller | Notifications written by Night passes (`DELIVERY_WINDOW_MISSED`, `WET_HOLDING_LIMIT`, storage/queue) are surfaced through `buildObservation` |
| Persisted state | `notices[]`, `alerts`, `deadlines`, `sales.saleableLots`, `buyerStanding`, `contracts`, `storage` slice |
| Observation / alert | `buyerStanding.counterparties[].{blacklisted, blacklistCause, enablingTool}`; `blacklist` alert naming `get_market_standing`; `biosecurity:standstill` alert; `sales.saleableLots` grade/moisture/mycotoxin/traceability/lien fields; `get_food_safety_status` herd withdrawal ticks and lot hold; `forcedWindowDeadline` |
| Recovery action | `enablingTool` strings validated by `validateRegisteredToolReference`; e.g. `appeal_contract_default`, `get_market_standing`, `get_food_safety_status`, `manage_storage`, `manage_livestock action:inspect`, `pay_off_lien`/`release_lien` |
| Buyer / disposal gate | Read tools reflect the same gates; no mutation |
| Ledger / NAV settlement | Observation reports `navCents`/`stateHash` from the session snapshot; no posting |
| Exact source symbol(s) | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`; `src/farmbench/engine/observe-views.ts` saleable-lot builder; `src/farmbench/tools/registry/w3-read-tools.ts` `get_food_safety_status` |
| Evidence class | `source-verified` |

## Gaps (actionable)

- **F7:** `observe-views.ts` saleable-lot projection computes `sellable` from
  `byproductSaleGate` only. It does not run `lotConsumptionBlock`/`sharedOutletLotBlock`,
  and its `enablingTool` is `sell_spot` even when the lot is quarantined, held, or has a
  persisted refusal / unsound grade. The per-lot cause/severity/ID are not disclosed in
  that slice (separate alerts and `get_food_safety_status` cover some cases).
- **F1:** when a refusal code is emitted but unregistered, the agent sees `HARNESS_ERROR`
  instead of the code and `enablingTool`; the data payload retains some detail, but the
  envelope classification is wrong.
- `get_food_safety_status` only lists lots whose product requires a residue test; a
  grain lot with `quarantined: true` or a dormant `refusalReason` is not in its `lots[]`
  (though other alerts may surface it).

Outcome: **Partially functional**.
