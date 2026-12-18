# Stage 9 — Profit, invariants and repeatability

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). Arithmetic below is **source-derived static arithmetic**; there is **no runtime-probed** run. **The economic verdict is not established.**

## Evidence matrix

| Gate | Result | Source symbol / line | Evidence class |
|---|---|---|---|
| Capital charge | Pass — 6,800,000¢ debited to equipment, credited from cash | `buildProcessingLine` `:759-775` | source-verified |
| Processing cost | Pass — 22 min/kg × 25¢/min and 540¢/kg, no `/60` error | `:1019-1024`; `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` `:398` | source-verified |
| Yield / output | Pass — `floor(kg × 0.72 × 1000)/1000` kg | `:1011-1018` | source-verified |
| Sale settlement | Pass — register 3,000¢/kg is engine authority, book value not a cap | `:206-214`; `market-sale-paths.ts:556-559`, `:694-698` | source-verified |
| NAV counts once | Pass — structure in `structures`, finished lot in `inventory` | `scoring.ts#collectRawSums` `:771-775`, `:790-796` | source-verified |
| Spoilage invariant | Pass — one haircut and balanced `losses`/`inventory` write-down | `:1225-1252` | source-verified |
| Tick persistence | Pass (static) — immutable state, invariants after tick | `tick.ts#runTick` `:98-119`; `invariants.ts:100`, `:158` | source-verified |
| Repeatability within a season | Pass (static) — multiple batches/day up to 90 kg and 24 active batches | `:955-974`; `activeProcessingBatches` `:721-731` | source-verified |
| Second season / 365-day terminal | **Not verifiable** — outside one horizon, not run | — | not probed |
| Entity profitability | **Not established** — static upper bound only | arithmetic below | source-verified arithmetic |
| Capital exit | **Partial** — recovery tool dead (F-02) | `structures.ts:73-83` | source-verified |

**Verdict: Not verifiable (economics and second-season repetition); technical support is present with the F-02/F-03 caveats.**

## Complete trace

- **Public tool/action + schema.** `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `sell_direct`/`sell_product`, `dispose_expired_finished_good` (stages 2-5, 7). Schemas admit their handler keys via recorded fallback keys plus `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199-1278`).
- **Registration / availability predicate.** Each is a single admitted, provider-visible registry entry; `sell_product` is additionally gated on value-added inventory/lines/batches in `availableToolsForState` (`registry.ts:1054-1078`).
- **Handler / engine mutation.** Build posts 6,800,000¢ and a NAV structure (`:759-783`); each batch consumes raw kg, posts labour+energy (`:1019-1024`, `:1086-1105`) and mints a kg finished lot valued at consumed book value + costs, **not** the register price (`:1032-1048`); sale posts cash/revenue via `sellSpotLot` (market-channels `:1258-1279`; markets `:251-274`); Night spoilage posts a cash-neutral write-down (`:1233-1252`); disposal posts remaining book value + `LOT_DISPOSAL_COST_CENTS` once-keyed (`:1326-1355`).
- **Scheduler/Night caller.** `advanceProcessingNight` runs on every Night (`labor-system.ts:533`) inside the canonical `labor` tick slot (`tick.ts:26-43`). `runTick` advances the clock, runs all systems in canonical order, always checks summary invariants, and checks the full invariant hub by default (`:98-119`).
- **Persisted state / invariants.** Lines/batches/capacity counters live in `extendedSystems.valueAdded`; lots and structures in `state.inventory`/`state.structures`. `assertValueAddedState` bounds lines ≤ 6, batches ≤ 24, checks unique ids, valid produced day and `batchSequence` (invariants-extra `:958-1009`); it is invoked by `assertStateInvariants` (`invariants.ts:100`, `:158`). Per-call idempotency at the transport layer is `dispatcher.ts#idempotencyKey` (`:922-940`); there is no domain batch key (F-03).
- **Observation / alert.** `get_value_added_status` and `valueAddedObservation` expose lines, batches, age, shelf-life remaining and register price (stage 7); spoilage and cure deadline notices key persisted event ids (`:1281-1303`).
- **Ledger / NAV settlement.** `collectRawSums` sums inventory lot `valueCents` (`:771-775`) and structures at basis (`:790-796`); `computeNav` applies haircuts (`:1032+`, `:892-951`). Cash is recomputed from the ledger after every build/batch/sale/disposal, so a double post cannot silently inflate cash.

## Static economics arithmetic (source-verified, not proof of profitability)

At full 90 kg/day utilisation, one curing batch per day, unpackaged:

| Quantity | Derivation | Value |
|---|---|---|
| Capital | `PROCESSING_LINES.curing.capitalCents` | 6,800,000¢ |
| Raw input consumed | capacity | 90 kg/day |
| Finished output | `90 × 0.72` | 64.8 kg/day |
| Labour | `90 kg × 22 min/kg × 25¢/min` | 49,500¢/day |
| Energy | `90 kg × 540¢/kg` | 48,600¢/day |
| Transformation cost | labour + energy | 98,100¢/day |
| Register gross | `64.8 kg × 3,000¢/kg` | 194,400¢/day |
| Gross minus transformation | 194,400 − 98,100 | 96,300¢/day |
| Naïve payback ceiling | 6,800,000 / 96,300 | ≈ 71 full-capacity days |

These figures are an **upper bound**, not a profitability result: the raw meat lot's book value is folded into the finished lot (`consumedValueCents`, `:1039-1048`) and must be recovered from the 194,400¢ gross; `sell_direct` further applies channel premium, standing, certification and delivery-miss terms (`market-channels.ts:1192-1278`); lots more than 90 days old lose 60% of book value (`:1225-1265`); and capacity is bounded at 90 kg/day with at most 24 active batches. The profile comment (`:48-55`) calls the price a provisional register "calibrated to recover the raw input plus labour/energy … leaving a modest margin"; that is a design intent (committed-artifact), not a measured season result. Neither generic reference profitability nor the adopted seed establishes entity profitability.

## Repeatability assessment

- Within one run, state updates are immutable spreads returned through the dispatcher, so lines, lots, batches and cash survive each tick; a second batch on the same day is allowed up to the 90 kg/day per-line counter and the 24-batch cap (`:955-974`). That is **source-verified technical support**, not a runtime replay.
- A second *season* would extend beyond the 365-day horizon adopted for this audit and was not run; terminal-state reachability without harness faults is therefore **not verifiable**.
- The capital exit needed to recover the 6,800,000¢ at end of run is blocked by F-02, so "repeat with recovered capital" is not currently supported through the public tool surface.
