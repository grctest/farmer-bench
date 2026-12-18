# Stage 8 — Profit, invariants and repeatability (`seed-*` / variety ids)

Persona: seed `1`, `realism_v1`, canonical opening `standard`, 365-day horizon.
Evidence class: **source-verified** for mechanisms; **committed-artifact** for the
reference lens file; runtime explicitly **not re-probed**.

**Stage result: Not verifiable.** Source establishes the mechanics of purchase,
application, settlement and invariant enforcement, and source arithmetic proves
the catalog identity/coverage facts. It cannot establish that a fixed-seed 365-day
seed-selection provider run reaches terminal state, and no paired
careful-vs-control variety-choice lens exists in the committed artifact (S-4).
Technical support and economics are therefore reported separately.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed / Reachable / Executed / Effective | Pass (support) | Stages 1–5 source traces; all handlers are live and gated. |
| Observable/recoverable | Pass | Stages 6–7 source traces. |
| Settled/durable | Pass | `runTick` always runs `assertSummaryInvariants`, then `assertStateInvariants` (unless benchmark opt-out); `assertLedger` ties cash to ledger; NAV includes inventory, prepaid and growing crops. |
| Repeatable | Pass (support) | New `PO-…`/`L-PO-…` ids per order, work-order-id once-key for seed consumption; no runtime second-season probe. |
| Economical | **Not evidenced** | No seed/variety lens in `docs/reference/scripted-year-baseline.json` (committed-artifact), no runtime probe authorized. |

## Complete trace

| Lane | Source-verified detail | Evidence class |
|---|---|---|
| Public tool/action + schema | Full loop: `order_input` → `get_input_market`/`get_inventory` → `plant_field` → `get_field_status`/`get_variety_ranking` → `harvest_field`/sale tools → `get_nav_breakdown`. | source-verified |
| Registration + availability | `registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#providerVisibleTools`, `#exportToolSchemas`; `TOOL_BY_NAME` throws on duplicate names at construction. | source-verified |
| Handler / engine mutation | `input-market.ts#placeInputOrder`/`#deliverDueInputOrders`/`#requireSeedInventoryForPlantOrder`/`#consumeSeedInventoryForPlantOrder`; `registry-work-order-planting.ts#createPlantingWorkOrder`; `crop-completion.ts#applyPlantCompletion`. | source-verified |
| Scheduler/Night caller | `engine/tick.ts#runTick` canonical system order (16 slots) with `scheduler` → `agronomy` → `markets` → `finance` → `scoring` → `observation`; `market-system.ts` delivers due inputs; `scheduler/index.ts` consumes seed at activation. | source-verified |
| Persisted state + invariants | `assertStateInvariants` hub (unique lot ids, non-negative quantities, ledger/cash equality, work orders, crop stands, scheduled items, etc.); `assertSummaryInvariants` on every tick; `postLedgerEntry` balanced and once-keyed. | source-verified |
| Observation/alert | `buildObservation` pendingInputs, seed shortage alerts, NAV breakdown; all settlement inputs persisted. | source-verified |
| Ledger/NAV settlement | `scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`, `#computeDetailedNav`: inventory, prepaidExpenses and growingCrops buckets; `FORCED_LIQUIDATION_HAIRCUTS.inventory = 0.85`, `prepaid = 1`; `terminalSettlementPosting` only on forced basis. | source-verified |
| Repeatability support | Each order/order-id and lot id is fresh; `inputMarketSeedConsumption.workOrderIds` makes consumption at-most-once; year rollover retains bounded history via invariants. | source-verified |

## Evidence matrix

| Claim | Exact source symbol / file | Evidence class | Verdict |
|---|---|---|---|
| Invariants run after every tick and survive tick/phase/year boundary | `engine/tick.ts#runTick` lines 83–119; `state/invariants.ts#assertStateInvariants` lines 127–204, `#assertLedger` 1233–1271 | source-verified | Pass |
| Cash, inventory and effect post once and reconcile | `engine/ledger.ts#postLedgerEntry` (onceKey + balanced); `input-market.ts#placeInputOrder`, `#deliverDueInputOrders`, `#consumeSeedInventoryForPlantOrder`; `assertLedger` | source-verified | Pass |
| NAV includes seed-related assets | `scoring.ts#computeNav` lines 771–984; `computeDetailedNav` lines 1382–1392; `growingCropValueCents` | source-verified | Pass |
| No paired variety-choice economic evidence | `docs/reference/scripted-year-baseline.json` `lensCounterfactuals` (no seed/variety lens id); `runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` (no seed/variety spec) | committed-artifact + source-verified | **S-4 (Low)** |
| Fixed-seed 365-day seed-selection run reaches terminal state | No authorized dispatcher probe | not re-probed | **Not verifiable** |
| Prior report's 'partially functional' verdict | `prompt_results/.../seed-and-varieties/README.md` (dated lead) | historical | Used as lead only |

## Technical-support vs economic results

- **Technical support (source-verified):** The seed/variety loop is wired end to end
  through registered tools, a live dispatcher path, persisted work orders/stands/lots,
  once-keyed settlement and invariant checks. One High trust-boundary defect (S-5)
  and two Medium mechanic/coverage defects (S-1, FLW-02) limit it.
- **Economic viability (not established):** No source-verified paired comparison shows
  that a better variety pays for its premium over a 365-day run. The committed
  reference artifact records lenses on seed `3`; this audit's persona uses seed `1`
  and did not execute any run.

## Findings touching this stage

S-4 (Low). Exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
