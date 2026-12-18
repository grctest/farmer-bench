# Stage 12 — Profit, invariants and repeatability (`planter_8row`)

**Stage verdict: Not verifiable.**

## What can be established from source (no execution)

| Item | Source | Evidence class | Result |
|---|---|---|---|
| Purchase/lease price flow, options, calibration, maintenance, repairs, lay-up all post through ledger | `buy_machine`/`lease_machine`, `calibrateToolEntry`, `runScheduledMaintenance`, `repair_machine`, `lay_up_machine` | source-verified | Wired |
| Planted acres come from 5 ac/h capacity and seed/consumption gates | `registry-work-orders.ts:696–707`, `scheduler/index.ts#runScheduler` | source-verified | Wired |
| Crop outcome reads persisted stand; NAV counts machinery resale + receivables | `crop-valuation.ts#growingCropValueCents`, `scoring.ts:780–783, 811`, `#scoreFarmRun` | source-verified | Wired |
| Condition, calibration date and field compaction are persisted fields that survive a tick/year boundary | `MachineState.condition`, `calibrationDays`, `FieldState.compaction` via `withRecomputedResale`, `applyPlantCompletion` | source-verified | Wired |
| Invariants run after each dispatcher invoke and each tick | `src/farmbench/runner/dispatcher.ts:1620`, `src/farmbench/engine/tick.ts#runTick` (default `validate: true`) | source-verified | Pass (prior "boundaries only" claim resolved) |
| Ledger postings balanced and once-keyed | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#repairLedgerOnceKey`, `#hasLedgerOnceKey` | source-verified | Pass |
| Terminal scoring / bankruptcy authority shared | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#bankruptcyReason`; `src/farmbench/engine/state/nav.ts#terminalNavCents` | source-verified | Pass |

## What cannot be established without execution

- **Technical support:** whether a fixed-seed 365-day run can plant fields, service/repair and lay up the planter, and reach terminal state without harness faults. **Not re-probed** — no dispatcher probe was authorized and tests were forbidden.
- **Economic viability:** no fixed-seed profit figure is claimed. Source arithmetic only shows the used-basis NAV drop (PL8-USED-NAV ≈ 553,500¢ below price paid) and the various posted costs; neither generic reference profitability nor one seed proves this entity profitable. The CHANGELOG's reference-year profit flags are **historical** committed artifacts, not proof of the current source's behavior for this planter.
- **Second-year repeatability:** field compaction and calibration persistence are source-wired, but a two-year replay was not executed. The zoned-path defect (PL8-ZONE-CAL) means the first-year stand consequence under test differs from the advertised whole-field arithmetic.
- **Guard paths:** `assertStateInvariants`, `postLedgerEntry` and `runTick` are reachable and source-correct; their behavior under a seeded multi-year run was not probed.

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| 365-day reconciliation of cash/NAV for this planter | — | none | Not verifiable (no run) |
| Second-year persistence of condition, calibration, compaction | persisted seams listed above | source-verified wiring only | Not verifiable end-to-end |
| `assertStateInvariants` / `postLedgerEntry` / `runTick` hold under a seeded year | source symbols above | source-verified | Wiring verified; runtime not probed |
| Entity profitability | — | none | Not established |

## Stage findings

- No new wiring defect unique to this stage. The open entity findings (PL8-ZONE-CAL, PL8-USED-NAV, PL8-NEW-CAL-DEBT, PL8-IMPL-WEIGHT-RATE, PL8-CAL-REPEAT) carry into any real season; their impact on profit is unquantified without a run.

Runtime behavior not re-probed.
