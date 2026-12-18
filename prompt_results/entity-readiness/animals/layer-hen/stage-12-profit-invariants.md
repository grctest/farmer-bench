# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** for the economic result (no fixed-seed 365-day run was executed),
and **Functional with callers verified** for the settlement and invariant surfaces.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 12.1 | `runTick` is the engine entry the four-phase clock runs through | source-verified | `engine/tick.ts:83` | Confirmed |
| 12.2 | `buildObservation` is the single observation authority | source-verified | `engine/observe.ts` (`buildObservation`, `HerdDetailView`, `poultryNextActions` at `4481`) | Confirmed |
| 12.3 | `postLedgerEntry` is the double-entry writer | source-verified | `engine/ledger.ts`; used by buy, feed, vet, collect, sell, depopulate | Confirmed |
| 12.4 | `scoreFarmRun` includes livestock and apiary in NAV | source-verified | `engine/scoring.ts:56-57,68-69,797-805,895-897,954-978`; livestock haircut `0.85` (`1059-1060`) | Confirmed |
| 12.5 | `assertStateInvariants` covers livestock, poultry and manure | source-verified | `state/invariants.ts:162-201` | Confirmed |
| 12.6 | Herd, egg lots and spent-hen receivables are persisted across a tick and year boundary | source-verified (shape) | `HerdState`/`InventoryLotState` are part of `FarmState`; `persistence.md`/`persistence-formats.md` describe round-trip serialization | Confirmed in shape; not runtime-probed |
| 12.7 | A second cycle keeps molt/seasonality memory | source-verified (fields) | `PoultryBatchState.moltYearIndex/moltDay`, `photoPeriodHours`, `moltCount`, `HerdState.floorEgg*` are persisted and read back | Confirmed in shape; not runtime-probed |
| 12.8 | Guard path: over-cap purchase fails safely | source-verified | `HERD_CAPACITY_CAPS` check before mutation (`registry-livestock-sales.ts:1884-1897`) | Confirmed |
| 12.9 | Guard path: stale bedding has a consequence | source-verified | `care.ts:464-470` -> `livestock-tick.ts:566-603` | Confirmed |
| 12.10 | Guard path: HPAI fails safely and fully | source-verified | Natural HPAI clears after 14 days with no zone/depopulation/indemnity (LH-F1) | **High finding LH-F1** |
| 12.11 | Guard path: active-withdrawal sale is refused | source-verified | `livestock-sale-gate.ts:648-666` | Confirmed |
| 12.13 | A fixed-seed 365-day layer year can reach terminal state | not run | prohibited without operator authorization | **Not verified** |
| 12.14 | The laying enterprise is profitable | not run | source-derived arithmetic only (below) | **Not established** |

## Source-derived unit arithmetic (not a run, not a profitability claim)

From the catalog values (committed-artifact):

- Egg receipts at full lay: `0.85 eggs/hen/day / 12 * 320 cents` = **22.67 cents/hen-day**
  (range housing: `x1.12` = 25.39).
- Layer-ration cost: `0.11 kg/hen/day * 38 cents/kg` = **4.18 cents/hen-day**.
- Gross margin before labour, bedding, vet, housing, capital and mortality: about
  **18.5 cents/hen-day**, i.e. about 1,109 cents/day for 60 hens.
- Starter purchase: 60 head x 350 cents = 21,000 cents plus a 3-day feed reserve.

This says the published prices leave a large gross margin at full lay. It does not prove a
season, because lay multiplier, heat, mortality, shell downgrades, feed index and market
conditions all move it, and no seed was executed. Technical support and economic viability
are reported separately: the mechanic supports the enterprise; the economic result is
unproven.

## Trace

- **Public tools/actions** - `end_day` (phase advance), `get_observation`, `get_financial_summary`,
  `get_herd_status`, all livestock actions above.
- **Registration/availability** - phase-bound tools through `availableToolsForState`
  (`registry.ts:1054-1088`); `end_day` in the clock tool group.
- **Handler** - the tick systems assembled in `engine/systems.ts`; `runTick` (`tick.ts:83`).
- **Engine mutation** - one `FarmState` per tick: herds, inventory, ledger, notices,
  extended systems.
- **Scheduler/Night caller** - `runNightDomainPasses` (`labor-system.ts:520-559`) plus the
  livestock daily system.
- **Persisted state and invariants** - whole `FarmState`; `assertStateInvariants`.
- **Observation/alert** - `buildObservation` -> herd detail, poultry actions, alerts.
- **Ledger/NAV settlement** - `scoreFarmRun` NAV breakdown including `livestock` and `apiary`.
- **Exact source symbols** - `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`,
  `assertStateInvariants`.
- **Evidence class** - source-verified for existence and wiring; numeric outcomes not
  re-probed.
