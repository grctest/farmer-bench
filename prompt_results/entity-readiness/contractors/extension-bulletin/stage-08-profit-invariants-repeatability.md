# Stage 8 — Profit, invariants, repeatability

## Stage verdict

**Partially functional.** Owner-hours and advice state survive the tick under invariants and the free read never posts cash, but no advice-led economic delta is measurable from source and a full-season repeat was not runtime-probed.

## Persona question

Does a fixed-seed year of free reads post once, keep invariants across tick/phase/year boundaries, and change profit? Can a second season repeat the lag and persistence path?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | phase-`*` `get_advice` `info-advice.ts:201-212` | source-verified |
| Registration / availability predicate | `availableToolsForState` `registry.ts:519-538` | source-verified |
| Handler | owner-hours `:514-524`; no fee posting `:481-484` | source-verified |
| Engine mutation | `chargeAdviceHours` `market-advice.ts:142-166`; wellbeing nightly consumption `labor-system.ts:363-371,485-489` | source-verified |
| Scheduler / Night caller | `advanceAdviceNight` `finance-system.ts:146`; `runTick`+invariants `tick.ts:99-104` | source-verified |
| Persisted state + invariants | `assertAdviceState` `invariants.ts:152`; `assertSensingMarketingWaterState` `invariants.ts:162`; ledger balance `invariants.ts:906` | source-verified |
| Observation / alert | `buildObservation` `observe.ts:2281-2290`; stale alert `observe-alerts.ts:1579-1601` | source-verified |
| Ledger / NAV settlement | no cash entry; `sell_spot` memo-only `markets-tool-sell-spot.ts:126-133,579-601`; `scoreFarmRun` `scoring.ts` has no advice bucket | source-verified |
| Persona seeds / horizon | `docs/reference/scripted-year-baseline.json` (`standard`, 365 days, seeds 1–3, `scripted_farm_year`) | committed-artifact |
| Exact source symbols | `runTick`, `assertStateInvariants`, `postLedgerEntry`, `scoreFarmRun`, `advanceAdviceNight` | source-verified |

## Full trace

**Settlement/durability.** For this source `visitCostCents <= 0`, so `state.ledger` is returned unchanged (`info-advice.ts:481-484`) — no cash mint and no double posting. The only state mutations are the 0.25 owner-hour charge and the retained/pending advice records. `runTick` calls `assertStateInvariants` every tick (`tick.ts:102-104`), which invokes `assertAdviceState` and the advice-read shape check (`invariants.ts:152,162`) and verifies the ledger stays balanced (`:906`). `assertStateInvariants` also runs on persisted reads (documented in `invariants.ts:1-10`). Year rollover resets the visit counter via `resetAdviceVisitsForYear` (`market-advice.ts:168-181`); `adviceReads` carry `expiresAt` and are filtered by `infoNotExpired` (`info-state.ts:239-253`).

**Repeatability.** A second cycle is structurally supported: `recordAdviceRead` replaces same-day ids, `makePendingAdviceRequest` creates a fresh `dueAt=current+3` per read, and the labor nightly pass resets `workedHoursToday` to 0 (`labor-system.ts:488`). **No fixed-seed 365-day dispatcher run with `get_advice` was executed**; the committed reference artifact's scripted driver contains no `get_advice` call. Second-season lag/persistence is therefore **source-verified for structure, not runtime-probed**.

**Economics separated.** Technical support is partially functional as above. Economic viability is **not verifiable**: 0.25 h per read does consume capacity/fatigue (stage 2), but the signal only annotates a sale memo and never changes price/quantity/NAV (`markets-tool-sell-spot.ts:579-601`), and `scoreFarmRun` has no advice bucket (`scoring.md#Optional NAV buckets...`). Neither a generic reference profit nor seed 1–3 establishes entity profitability *because of* extension bulletin advice.

## Positive and negative regression scenarios

- **Positive:** A fixed-seed two-season run with one `extension_bulletin` read per day must keep `assertStateInvariants` green, post zero advice fees, and produce one fresh signal per read that expires 3 days after its due day.
- **Negative:** Assert no ledger row mentions `Advice visit: extension_bulletin` (no fee), and changing the seed still yields a bounded `errorBand >= 0`; after EB-03 is fixed, a signal-led decision must show a positive/negative cash delta in a paired counterfactual.

## Stage findings

EB-03 (High — advisory-only economics, see stage 4). No new structural invariant defect found; 365-day repeatability **not runtime-probed**.
