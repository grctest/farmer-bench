# Gate 5 — Persistent

**Verdict: Pass for the stand, failed stands, seedbank, pathogen pressure, lot condition and debts. The unharvested-stand *marker* is not implemented, so there is nothing to persist for that payment.**

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `end_phase`/`end_day`/`advance_one_day` (clock), plus any read after the boundary (`get_field_status`, `get_inventory`). |
| Registration and availability predicate | Clock tools every phase; reads `*`. |
| Handler | Dispatcher phase cascade; observation readers. |
| Engine mutation | `clock.ts#advancePhase` increments `yearIndex` when day 365 closes (`clock.ts:99-131`); agronomy advances the stand with the new year index. No engine pass clears a winter-wheat stand at rollover. |
| Scheduler/Night caller | Day-365 Night runs market/finance year-end passes; the only stand-clearing day-365 code is perennial life expiry (`crop-completion.ts:1871-1879`), which is not the annual wheat path, and the flower cut-cycle renewal (`1883-1895`). |
| Persisted state | `cropStand` (annual), `zones[].cropStand`, `vernalizationHours`, `gddAccrued`, `stage`, `qualityHistory`, `shatterPct`, `weedSeedbank`, `compaction`, lot `storageQuality`/`donRiskPct`/`sproutDamagePct`/`wetHoldingHours`, `fieldHistory`, `ledger`, `finance.cashCents`. |
| Observation/alert | Field status after reload shows the same stage/vernalization; no alert is required for persistence. |
| Recovery action | None needed for persistence; recovery is the gate-7 topic. |
| Buyer/disposal gate | Lot truth persists to the sale after reload. |
| Ledger/NAV settlement | Snapshot reload re-validates through `assertStateInvariants`; NAV is recomputed from the same state (`persistence-formats.md` §Persisted JSON; `scoring.md`). |
| Exact source symbols | `advancePhase`, `parsePersistedState`, `assertStateInvariants`, `advanceCropStandTick`, `advanceZoneTick`. |
| Evidence class | source-verified; committed-artifact for the boundary contract. |

## Day-365 boundary evidence

- **No reset writer exists.** A search of `src/farmbench/engine` for `cropStand: undefined`/`cropStand = undefined`/`delete ... cropStand` returns nothing. The stand can be cleared only by harvest, termination, or the perennial life-expiry branch. An annual winter-wheat stand is untouched at rollover.
- **The clock rolls one year.** `advancePhase` on day 365 Night returns `{yearIndex + 1, day: 1, phase: 'morning'}` (`clock.ts:122-130`).
- **The stand tick handles the year change.** `advanceCropStandTick` carries `yearIndex` from the completed clock; `advanceStandDay`/`advanceStandDayWithClimate` derive the next year from `previous.day === 365` (`phenology.ts:626-648, 1266-1279`). `daysSincePlanting`, `harvestDelayDays` and `daysPastMaturityForStand` all use absolute ordinals, so a year-1 read is positive and correct.
- **Committed boundary contract.** `docs/reference/consequence-wheat-730d-baseline.json` records the expected diff across day 365: “no diff except the clock advance … zero new lots, zero new ledger postings, zero cash movement attributable to wheat”. It is a contract, not an executed trace (`notes` says “Boundary contract, not a full 730-day engine trace”). The paired test `tests/unit/wheat-730d-replay.test.ts` serializes boundary slices twice and reloads them; it does not run the engine across the boundary.
- **Failed stands persist.** A killed stand keeps `stage: 'failed'` plus `deathCause` in state; `advanceZoneTick` returns early for failed stands (`crop-zones.ts:724`), so it cannot silently recover.
- **Mature unharvested stands persist.** A mature stand is skipped by the kill gates (`crop-kill-gates.ts:148`), keeps accruing standing shatter, and remains until harvested or (on the zoned path) harvested late.
- **Lots persist.** Inventory lots with their storage records are part of `FarmState`; `parsePersistedState` retains `inventory`, and the invariant hub re-checks bounds on read (`persistence-formats.md:29-39`).
- **Debts persist.** The operating line, accounts payable and scheduled obligations are ledger/state fields that reload with the run; the terminal settlement reads them on both bases (`scoring.md`).

## Verdict

State persistence is structurally sound and source-verified. The unharvested marker that would record “a stand was left standing” is absent, so the persistence of that *consequence* is not implemented (finding F7), even though the stand itself persists.
