# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional (technical); economic viability Not verifiable.** A fixed-seed year can reach terminal state by source inspection and invariants are enforced, but there is no dairy-specific fixed-seed driver or reference NAV, and several advertised mechanics do not reach economics. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| 1460 ticks/year, four phases, canonical system order with livestock | clock/tick | `src/farmbench/engine/clock.ts#PHASE_WINDOWS`; `src/farmbench/engine/tick.ts:26-43`; `src/farmbench/engine/systems.ts:144,185` | source-verified |
| Purchases/facilities/TMR/water/milking labour/treatments/genetics/calf/manure post to ledger | handlers | `registry-livestock-sales.ts:1245`; `registry-livestock.ts:917`; `animal-care.ts:267,1264`; `manure.ts:555` | source-verified |
| Graded milk (components/SCC), calves, culls, manure settle in ledger/NAV | sale + scoring | `registry-livestock-sales.ts:745-795`; `scoring.ts:387-394,469-488` | source-verified |
| Second lactation: 245 dry-off, 283 gestation, 60 dry, Wood curve and mastitis memory persist across ticks/year | tick | `livestock-tick.ts:660-725,1127-1155`; `calibrated-livestock.ts:228-235,143-157` | source-verified |
| Guard paths fail safely (over-capacity, missing TMR, hot tank, mastitis, withdrawal/HPAI, dead cow) | gates/invariants | `registry-livestock-sales.ts:1156-1191`; `livestock-husbandry.ts:204-215`; `livestock-sale-gate.ts:236-338` | source-verified |
| Published 365-day reference is profitable on seed 3 only, for a crop-and-layer script | reference prose | `README.md:3-5,48`; `CHANGELOG.md:3-9` | committed-artifact |
| No dairy-specific fixed-seed 365-day driver or reference NAV | reference inspection | DC-13 | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | Full cow-season tool set: `buy_livestock`, `buy_machine`/`buy_automation`, `manage_livestock` (feed/water/collect/treat/breed/set_milking/shelter/colostrum), `manage_dairy`, `manage_water`, `husbandry_task`, `apply_manure`, `sell_product`, `cull_livestock`, `manage_livestock_depth`, `manage_advanced_reproduction`. Schemas generated from `TOOL_ARG_KEYS_BY_NAME` + `COMMON_TOOL_ARG_KEYS` + aliases. | `livestock.ts:8-55`; `animal-care.ts:219,629,1233`; `manure.ts:647`; `input-schema-fallbacks.ts:422-449,574-590` |
| Registration / availability predicate | Single registration per name; phase M/A/E; livestock-dependent tools filtered by `availableToolsForState` via `prerequisite:'livestock'` or `LIVESTOCK_ONLY_TOOLS`; duplicates throw at construction. | `registry.ts:380-441,485-517` |
| Handler | Handlers mutate herd/tank/inventory/ledger synchronously; no dairy chore uses a work order (DC-02); all sale outlets share `livestockSaleGate`. | as cited in stages 1–11 |
| Engine mutation | `createLivestockSystem` → `advanceHerdForTick` each tick; Night detail/disease passes; ledger postings; snapshots persist state. | `livestock.ts:332,510`; `tick.ts:26-43`; `persistence.md` |
| Scheduler / Night caller | Livestock system in `CANONICAL_SYSTEM_ORDER` (`tick.ts:32`); Night finance passes settle payables/transfers (`finance-night.md`); scheduler handles field work only. | `tick.ts:26-43`; `finance-night.md:7-34`; `scheduler/work-orders.ts:16-39` |
| Persisted state + invariants | `assertStateInvariants` runs every tick and on snapshot read: schemaVersion, 12 id collections, non-negative safe-integer sweep, ledger cash = `finance.cashCents`, term loans, per-domain livestock/manure checks. | `invariants.ts:11,811,910-915`; `invariants-livestock.ts:262-279`; `manure-invariants.ts` |
| Observation / alert | `buildObservation` publishes herds, opportunities (4-slice), deadlines, notices, NAV; `get_herd_status`/`get_dairy_status`/`get_action_capacity` for state; enabling tools on rejections. | `src/farmbench/engine/observe.ts`; `tools.md:19-24`; `foundation.ts:363-486` |
| Ledger / NAV settlement | Double-entry `postLedgerEntry`; `scoreFarmRun` returns both bases; herd value + condition delta + receivables; terminal payout forced-liquidation only. | `ledger.ts`; `scoring.ts:387-394,469-488,1148-...`; `lat.md/scoring.md:7-19` |
| Exact source symbols | `runTick`, `createStandardSystems`, `createLivestockSystem`, `advanceHerdForTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `terminalSettlementPayout`, `bankruptcyReason` | as cited above |
| Evidence class | `source-verified`; reference figures `committed-artifact`; no `runtime-probed` evidence | — |

## Gate notes

- **Exposed/Reachable/Executed PASS**: the full cow-season tool set is registered and reachable (subject to the schema gaps in DC-06).
- **Effective PARTIAL**: most variables reach cash/NAV; genetics (DC-01), chore wages (DC-02), antibiotic screen (DC-03), HPAI hold (DC-04) and lot grade (DC-12) do not.
- **Observable/recoverable PASS**: status tools, notices, enabling tools and deadlines.
- **Settled/durable PASS**: ledger balanced, invariants enforced, state persists; NAV includes herd assets.
- **Repeatable/economical PARTIAL**: source inspection supports repeat cycles and safe guard failures; **no fixed-seed 365-day dairy run was executed** and no dairy profitability figure is published, so economic viability is **Not verifiable** (DC-13).

Runtime behaviour was **not re-probed**; no seed was run, so no runtime success is claimed for any gate.
