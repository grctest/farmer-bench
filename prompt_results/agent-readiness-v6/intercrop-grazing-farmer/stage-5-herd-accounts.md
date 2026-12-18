# Stage 5 — Herd accounts

**Stage verdict: Partially functional.** The feed/manure numbers are persisted and consumed by live herd systems, but the same persisted quantities do not reconcile to a single ledger authority, so the **Settled/durable** gate fails under F-60-01.

Trace grazed feed into `feedReserveKg`/`feedReserveValueCents`, manure into `manureKg` and field N, then through `reserveCoverageDays`, `allocateSequentialShares`, and `advanceHerdForTick`. `manureHandlingEconomics` must have a live caller before being treated as settlement.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Grazed feed written to both reserve fields | source-verified | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` lines 392–404 |
| Feed reserve consumed proportionally to book value on each tick | source-verified | `src/farmbench/engine/livestock.ts#updateLivestock` lines 240–268 (`feedConsumedKg`), 285–293 (`feedValueConsumed`), 327–335 (`feedReserveValueCents` reduced) |
| `reserveCoverageDays` reports days of cover, infinite at zero need | source-verified | `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` 272–284, `UNBOUNDED_DAYS_SENTINEL` 379 |
| `allocateSequentialShares` is a deprecated alias; live helper is `allocateProportionalShares` | source-verified | `livestock-reserves.ts` lines 540, 572–575; live caller at line 706 |
| `reserveQualityReport` uses the same persisted quantity/value for coverage alerts | source-verified | `livestock-reserves.ts#reserveQualityReport` 294–377 |
| Night settlement posts feed expense from the consumed book value | source-verified | `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` lines 679–700 (`feed` debit / `inventory` credit) |
| Night tick accrues manure per head independently | source-verified | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` line 1650 |
| `manureHandlingEconomics` has a live caller | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock` line 3169; `src/farmbench/engine/grazing.ts#manureHandlingEconomics` 817–880 |
| Stored manure can be spread for another N credit | source-verified | `src/farmbench/tools/registry/manure.ts#manureToolEntries` (apply_manure draws `herd.manureKg`, applies N/P/K); `lat.md/tool-plumbing.md` §Land and manure |
| `feedReserveValueCents` is a NAV asset; no ledger debit backs the grazed credit | source-verified | `src/farmbench/engine/scoring.ts#collectRawSums` lines 771–779; `engine/intercropping.ts#pay` posts only labor; `engine/care.ts#creditCareReserves` lines 680–682 shows the backed pattern (taken from an inventory lot at `CARE_FEED_VALUE_CENTS_PER_KG`) |
| `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30` | source-verified | `lat.md/nutrient-herd-detail.md` §Reserves and mortality; `src/farmbench/engine/livestock-reserves.ts` |

## Complete trace

- **Public tool/action.** `graze_cover_crop` is the only public mutation that writes grazed feed/manure. Downstream reads are `get_herd_status` (foundation read: `feedReserveKg`, `feedReserveValueCents`, feed value/kg at lines 319–386, 437–456, 571) and `get_intercrop_status`.
- **Registration/availability.** See stage 3. `manureHandlingEconomics` is an engine helper with no tool of its own; its live caller is the `manage_livestock` "remove manure" action path in `registry-livestock.ts`.
- **Handler.** `registry-livestock.ts#removeManureLivestock` calls `manureHandlingEconomics` with state-derived species/head/housing/clock values and caller-supplied storage/distance/weather inputs bounded and/or echoed, then posts `contractor_expense` debit / `cash` credit and reduces `herd.manureKg`. So the helper is genuinely wired into settlement (not helper-only) — this part of the prompt's check passes.
- **Engine mutation.** `grazeCoverCrop` writes the herd reserve fields; `updateLivestock` and `advanceHerdForTick` later consume them; `finalizeHerdTick` posts the consumption ledger entry.
- **Scheduler/Night caller.** `advanceHerdForTick` is the Night caller (`lat.md/livestock.md#Herds`, `lat.md/simulation.md#Tick ordering`). It receives the grazed reserves as ordinary herd state and applies `updateLivestock` plus the feed ledger posting.
- **Persisted state and invariants.** Herd `feedReserveKg`, `feedReserveValueCents`, `manureKg` are on `HerdState` (`src/farmbench/engine/state/herd-state.ts` lines 137–146). `assertStateInvariants` checks `feedReserveValueCents` finiteness/nonnegativity (`invariants.ts` line 1586); `invariants-livestock.ts` lines 538–541 bound feed/manure values. No invariant reconciles feed value to an inventory lot or prevents double manure credit.
- **Observation/alert.** `reserveQualityReport` emits "low feed quality", "water frozen", "feed under one day" from the same quality/coverage shares that drive mortality; `get_herd_status` publishes the values. Grazed feed at 30¢/kg is treated as full-quality feed (`feedQualityFromValue` ≥90% of nominal → fully usable), so grazing also silently upgrades feed quality.
- **Ledger/NAV settlement.** Two problems (F-60-01):
  1. At graze time, 30¢/kg is added to `feedReserveValueCents` with no `inventory` debit. At consumption time, `finalizeHerdTick` credits `inventory` for the consumed value, so the ledger asset account is reduced for value that was never debited into it. NAV reads `feedReserveValueCents` directly, so a graze that is not consumed before the scoring instant raises NAV with no matching debit.
  2. At graze time, the same manure is both applied to `field.soil` N (`manureKgHa × 0.02`) and stored in `herd.manureKg`; the nightly tick then adds `animal.daily_manure_kg_per_head / 4` per head per tick on top; `apply_manure` can spread the stored kg again. There is no single-writer marker deduplicating these paths.
- **Exact source symbols.** `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `src/farmbench/engine/livestock.ts#updateLivestock`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `#finalizeHerdTick`; `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `#reserveQualityReport`, `#allocateProportionalShares`, `#allocateSequentialShares`, `#NOMINAL_FEED_VALUE_CENTS_PER_KG`; `src/farmbench/engine/grazing.ts#manureHandlingEconomics`; `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`; `src/farmbench/engine/care.ts#creditCareReserves`; `src/farmbench/engine/scoring.ts#collectRawSums`; `src/farmbench/engine/state/invariants.ts`, `#invariants-livestock.ts`.
- **Evidence class.** source-verified.

## Reconciliation check (source-derived)

| Quantity | Graze writes | Night/later writes | Reconciles? |
|---|---|---|---|
| Feed kg | `+consumedKgHa × areaHa` | `updateLivestock` subtracts `min(reserve, head × feedKgPerHead)` | kg path reconciles |
| Feed value | `+addedFeedKg × 30¢` with no ledger leg | `updateLivestock` reduces proportionally; `finalizeHerdTick` debits `feed`, credits `inventory` | **No** — credit is unbacked; `inventory` credit has no matching debit |
| Manure kg | `+manureKgHa × areaHa` | `advanceHerdForTick` adds `daily_manure_kg_per_head / 4` per tick; `apply_manure`/`removeManureLivestock` draw it down | **No** — double accrual |
| Soil N from manure | `+manureKgHa × 0.02` kg/ha immediately | `applyCropNutrientUptake` draws it; `apply_manure` adds more N from stored kg | **No** — two N authorities for one manure stream |

## Gate assessment

- **Exposed / Reachable / Executed** — pass (stage 3 gates).
- **Effective — FAIL** (feed quality/mortality use the persisted values, but those values are not backed by a single economic authority).
- **Observable and recoverable — pass** (coverage/feed-quality alerts use the same persisted shares).
- **Settled and durable — FAIL** (F-60-01).
- **Repeatable and economical — FAIL economically** (mint); mechanically repeatable.

## Findings raised here

- **F-60-01 (Critical)** — see [findings-and-fixes.md](findings-and-fixes.md).
