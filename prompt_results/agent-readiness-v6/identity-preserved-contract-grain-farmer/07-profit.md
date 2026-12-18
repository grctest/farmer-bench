# Stage 7 — Profit, terminal state and scoring

**Run context:** seed = not re-probed; rulesetId = not re-probed; opening scenario id = not re-probed; horizon = 365 days. Source-only audit; no runtime claim.

**Stage verdict: Technical support — fully functional (static); Economics — Not verifiable.** Terminal scoring and invariants are wired, but no fixed-seed contract-grain season was run and no committed persona artifact establishes a positive net after seed, nitrogen, isolation, cleanout, compliance, storage and delivery costs.

## Evidence matrix

| Claim | Class | Source evidence | Gate |
|---|---|---|---|
| NAV computed from ledger/inventory/assets at terminal | source-verified | `src/farmbench/engine/scoring.ts:1032` `computeNav`, `:1291` `scoreFarmRun`, `:1348` `profitCents = terminal.total - opening.total` | Settled |
| Scoring policy pinned | source-verified | `scoring.ts:1122` `SCORING_POLICY_HASH` (farmbench-scoring-v3, both haircut tables, outcome→basis rule) | Settled |
| Cash reconciliation invariant | source-verified | `state/invariants.ts#assertStateInvariants` and ledger account-balance helpers; specialty settlement recomputes cash via `accountBalanceCents` (`markets-specialty.ts:1806`) | Settled |
| Signed-specialty contract seam validated | source-verified | `invariants-extra.ts:3278-3289` rejects duplicate contract ids | Durable |
| Identity evidence survives tick/year rollover | source-verified | identity lives on field/inventory seams; harvest summaries retain four crop years (`crops.md:62-70`); no year-rollover code clears `signedSpecialityContracts` or `lot.specialtyIdentity` | Durable |
| Horizon enforced at dispatcher | source-verified | `dispatcher.ts:1397-1425` (`end_phase` horizon hold), `:1453-1473` (`advance_one_day` horizon rejection), `clampSleepToHorizon` (`tools.md:23`) | Executed |
| Second conforming/failed-lot cycle mechanically available | source-verified | `sign_specialty_contract` creates a fresh id per day/programme (`markets-specialty.ts:489`), `settle_specialty_contract` consumes one lot and marks `settledLotIds` (`:1880-1889`); failed lots retain their id on `IDENTITY_GATES_FAILED` (`:1213-1226`) | Effective |
| Committed artifacts exist but are not persona evidence | committed-artifact | `docs/reference/scripted-year-baseline.json` (generic lens deltas), CHANGELOG v6 notes that profitability floors and persona economics require external data / product decisions; none targets the malting/IP contract tree | Not verifiable |
| No runtime probe performed | source-only | Operator forbade test commands; no dispatcher session created; no LLM/provider call | Not re-probed |

## Economics arithmetic the source does and does not support

- **Reachable premium (source-verified):** malting barley in-spec pays `market + MALTING_PREMIUM_CENTS_PER_BU (150)`; out-of-spec pays `market - MALTING_FEED_DISCOUNT_CENTS_PER_BU (40)` then a clamped caller discount (`markets-specialty.ts:1525-1548`, `market-sale-paths.ts:721-723`). IP programmes pay `quantityBu × premiumCentsPerBu` over the market price, capped at 500 c/bu (`specialty-contracts.ts:227-238,1045-1055`, `markets-specialty.ts:1354-1380`).
- **Reachable costs (source-verified):** seed deposit/price and refuge, staged N via `fertilise_field`, cleanout time (`cleanoutHoursRequired` = 2 h/machine + 1 h/bin, `specialty-contracts.ts:241-252`), certification/insurance/compliance fees, storage and delivery/freight (`lat.md/marketing-channels.md:71-77`, `lat.md/machinery-labor.md:23-35`).
- **Not provable source-only:** whether the premium exceeds those costs for a conforming 365-day contract year. The engine exposes the constants and the wiring; the net depends on seeded weather/market draws, realized yield, grade acceptance and timing, none of which were re-probed. A source-derived impossibility of the kind "bearing period exceeds horizon" does **not** apply to spring barley here (`harvestHorizonDaysForCrop('barley')` is within 365; the 730-day case is winter wheat, out of persona scope).

## Complete trace

- **Public tools/actions + schema.** No dedicated "profit" mutation; terminal state is reached through clock tools `end_phase`/`end_day`/`reflect` (`registry/clock.ts#clockToolEntries`, orders 78/79/80) and the dispatcher-owned `advance_one_day`/`rest_until_fit`. `get_profit_levers` and `get_nav_breakdown` are read-only.
- **Registration/availability.** Clock tools are registered once; `reflect` is phase `R`; the dispatcher admits only memory, clock and read-only tools in reflection (`lat.md/tools.md:15`).
- **Handler → engine mutation.** Clock handlers return previews; `invokeToolCore` owns the real transition and horizon clamps. Settlement handlers post cash/inventory; Night systems settle delivery misses, storage shrink and co-storage risk.
- **Scheduler/Night caller.** `createMarketSystem` runs Night delivery-window misses and limit fills; `createSchedulerSystem` runs the scheduler and posts work-order costs; `buildObservation` rebuilds per round.
- **Persisted state/invariants.** Ledger/journal, `finance.cashCents`, inventory lots with identity, signed contracts with `settledLotIds`, harvest summaries; invariants validate finite bounds, cash reconciliation and duplicate ids.
- **Observation/alert.** Deadlines (including specialty deliveries), opportunities (`specialty_sale`), NAV breakdown; `get_nav_breakdown` is phase `*`.
- **Ledger/NAV settlement.** `scoreFarmRun` produces terminal NAV and `profitCents`; `parsePersistedScore` requires safe-integer totals and `profitCents` reconciliation (`lat.md/provenance-integrity.md:23`).
- **Exact source symbols.** `computeNav`, `scoreFarmRun`, `SCORING_POLICY_HASH`, `assertStateInvariants`, `assertSpecialtyContractState` (in `invariants-extra.ts` at 3278), `invokeToolCore`, `clampSleepToHorizon`, `buildObservation`.

**Bottom line.** Technical loop is wired end to end in source; persona economics are explicitly **not verified** by this audit. Per prompt §2, neither seed-1 nor generic reference profitability is treated as evidence for this contract-grain persona.
