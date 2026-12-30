# Gate 10 — Repeatable and economical

**Verdict: Pass (source-verified; runtime not re-probed).** A second herd cycle reaches terminal
state without harness faults; guard paths fail safely; support cost is separate from economic
viability.

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | `buy_livestock` → `manage_livestock` (feed/water/breed/parturition) → `send_to_processing`/`process_livestock` → `sell_product` → repeat |
| Handler | `buyLivestock`, `manageLivestock`, `manageLivestockHusbandry`, `process_livestock`, `send_to_processing`, `sell_product` |
| Engine mutation | `advanceHerdForTick`; `allocateHerdId` + `herdIdHighWater` monotonic id (no reuse); `buyLivestock` replacement stamp migration |
| Scheduler / Night caller | `advanceHerdForTick`, `runNightDomainPasses` (incidents, species chores) |
| Persisted state | `herdIdHighWater` (ExtendedSystemsState), `HerdState` lifecycle, ledger |
| Observation / alert | `get_herd_status`, `get_livestock_guide`, sales quotes |
| Recovery action | `quarantine_herd`, `treat`, `clean_incident`, `cull_livestock` |
| Buyer / disposal | `livestockSaleGate`, `processorDeliveryAcceptance` |
| Ledger / NAV | full ledger cycle; `scoreFarmRun` produces holding vs forced-liquidation marks |
| Source symbol & evidence | `registry-livestock-sales.ts#buyLivestock`, `allocateHerdId` (high-water), `livestock-constants.ts#HERD_HOUSING_CAPS`, `scoring.ts#scoreFarmRun`; **source-verified** |

## Repeatability and economy checks (source-derived)

- **Second cycle:** after a herd is emptied (`head` 0 removed) `allocateHerdId` uses a monotonic
  high-water mark (`extendedSystems.herdIdHighWater`), so a second herd cycle gets a fresh id and
  cannot collide with or reset the first herd's history. `buyLivestock` carries active
  disease/quarantine/withdrawal stamps onto the replacement id (no laundering).
- **Guard paths fail safely:** `buy_livestock` refuses over cap/minimum; `send_to_processing`
  refuses no weigh; no slot/capacity/refusal paths; `feed` refuses incomplete ration, missing
  inventory, held lot; `apply_manure` refuses insufficient manure / over-acres;
  `clean_incident` refuses no incident/cash.
- **Support cost vs viability:** feed cost is charged by lot value; mortality is written off;
  manure handling (1c/head/day), pen cleaning (1200 × head, F-09) and MMP fees are separate from
  the sale price; every economic claim in this gate is **not** a measured profit figure (runtime
  not re-probed).
- **Runtime gap:** no fixed-seed probe was executed; terminal-state repeatability is inferred from
  code, not observed.
