# Stage 9 — Profit, invariants and repeatability (butter)

Verdict: **Not verifiable for a 365-day run; economic non-viability is source-verified.** All claims **source-verified** unless labelled.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Invariants survive next tick | Pass | `runTick` advances the clock, runs systems in `CANONICAL_SYSTEM_ORDER` and always calls `assertSummaryInvariants`; with `validate` default true it also calls `assertStateInvariants` (`tick.ts:83-119`); hub includes `assertValueAddedState` (`state/invariants.ts:100`, `:158`) | source-verified |
| Shelf life / cash across phase and year | Pass | Absolute day ordinals for expiry (`value-added-processing.ts:1202-1208`, `:637-639`); `cropYearDeadline` wraps notices to a valid crop-year day (`:331-340`); daily counter key `${yearIndex}-${day}` (`:955-959`) | source-verified |
| NAV includes line once | Pass | `buildProcessingLine` appends one structure sharing the line id (`:776-809`); `computeNav`/`collectRawSums` sum `state.structures` and `state.inventory` once (`scoring.ts:771-796`); forced-liquidation haircuts `inventory` 0.85 / `structures` 0.5 (`scoring.ts:1055-1057`) | source-verified |
| Ledger settles once | Pass | Build, processing, spoilage and disposal each post balanced entries; spoilage uses one ledger per settling night (`:1233-1252`); disposal uses `postOnceKeyedLedgerEntry` with `value-added-expired-disposal:<lotId>` (`:1348-1355`) | source-verified |
| Second cycle / stock persistence | Pass (static structure) | Lines persist in `valueAdded.lines`; batch ids use a monotonic `batchSequence` and are pruned only when output lots are gone; no code deletes a line on sale | source-verified |
| 365-day terminal state without harness faults | **Not verifiable** | No fixed-seed dispatcher probe was authorized or run; no `bun test` was run | not re-probed |
| Economic viability | **Fail** | Register realisation is below posted cost — see arithmetic below — F-06 | source-verified |

## Source-derived arithmetic (seed frame `3` / `standard` / 365 days, constants only)

- Constants: `PROCESSING_LINES.butter` — capital 4,500,000¢, capacity 180 kg raw/day, labour 9 min/kg, `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:398`), energy 260¢/kg, yield 0.045, price 9,500¢/kg (`:70-82`).
- Milk value basis: catalog `milk` base price 42¢/lb (`catalog/data/products/livestock.json:67-81`) ≈ 92.59¢/kg via `LB_PER_KG` (`:46`); `collect` books that value into the raw lot (`registry-livestock.ts:1772-1783`).
- **Per kg raw:** revenue = 0.045 × 9,500 = **427.5¢**; labour = 9 × 25 = **225¢**; energy = **260¢** → non-raw cost **485¢** > revenue before milk. **Impossibility:** the line cannot break even at any volume, even with free raw milk.
- **Per kg output:** book cost = (92.59 + 485) / 0.045 ≈ **12,835¢** vs register **9,500¢** → ≈ **3,335¢ loss/kg** on sale.
- **Full-capacity day:** 180 kg raw → 8.1 kg output → 76,950¢ revenue; labour 40,500¢ + energy 46,800¢ + milk ≈16,667¢ = ≈103,967¢ → **≈ −27,017¢/day**.
- **Best published direct premium** (`direct_csa` 22% at standing 100; `catalog/data/markets/markets.json:91`) → 11,590¢/kg, still below the ≈12,835¢/kg book cost (before channel labour).
- **Reachability of capital recovery:** with opening cash 10,000,000¢ (`scenario.ts#STARTING_CASH_CENTS:82`), the butter build leaves 5,500,000¢; at the above burn the line consumes capital rather than returning it. A dairy herd and parlor must also be bought (opening has only a layer herd and no parlor in `equipment.json#starting_fleet`), worsening economics; not a separate finding because the tool description discloses the prerequisite.
- These are **source-derived arithmetic**, not a runtime result. A committed artifact (`docs/reference/scripted-year-baseline.json`) is dated evidence and is not relied on for butter economics.

## Complete trace

- **Public tools:** `build_processing_line`, `process_value_added_batch`, `sell_direct`/`sell_product`, `dispose_expired_finished_good`, `get_value_added_status`.
- **Registration / availability:** single registrations (stages 1–8).
- **Engine mutation / Night:** capital posted at build, cost capitalised at processing, write-down at Night, cash at sale, write-off at disposal.
- **Persisted state / invariant:** `valueAdded` seam validated by `assertValueAddedState`; inventory/lot quantities are finite and non-negative under `assertInventorySeams`.
- **Observation / alert:** `get_value_added_status` and observation slices publish expected revenue as zero for spoiled stock.
- **Ledger / NAV:** both bases include the structure and finished lots exactly once; disposal is once-keyed.
- **Repeatability / economics:** technical repeatability is structurally supported; economic repeatability is refuted by the constants above. A second season's persistence was not runtime-probed.
