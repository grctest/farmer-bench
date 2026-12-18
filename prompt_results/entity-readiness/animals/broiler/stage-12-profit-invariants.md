# Stage 12 - Profit, invariants and repeatability

**Verdict: not verifiable** as a fixed-seed run (no run is authorized in this audit); the source-level invariant and settlement reads are clean, with one Medium finding on repeatability and two Low NAV/disposal caveats. Findings: **BR-18 (Medium), BR-21 (Low), BR-16 (Critical, year boundary), BR-14/BR-15 (Low, cross-referenced)**.

Run identity as in `README.md`; no run was executed. Runtime claims are explicitly not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | All mutation and read tools for the broiler loop are registered (stages 1-11). |
| Reachable | pass | From the canonical opening ($100,000 cash, 60 layers, 40 acres) an agent can buy a 300-2,500 broiler batch, feed, house, treat and sell. |
| Executed | pass (source) | Tick systems run livestock (slot 32) before labor (slot 36), so the Night pass re-derives broiler age from placement after the age increment. |
| Effective | partial | Growth reaches the 3.5 kg cap at ~day 57; the sale realizes value. But outlet choice dominates margin (BR-10) and the hatchery seam dies with a full sale (BR-18). |
| Observable | partial | Herd, ration, batch, welfare, cohort and NAV readouts exist; finish/late-sale alerts do not (BR-08), and year-end observation faults (BR-16). |
| Settled | pass (source) | `postLedgerEntry` rejects unbalanced postings; herd book value moves once through `removeHeadAndValue`; receivables collect on pickup; NAV sums `herd.valueCents` and `receivables` from the same ledger. |
| Repeatable | partial | Second cycle possible only with a keeper herd or a fresh purchase; the batch/phase functions themselves are reusable. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER` | source-verified | 16-slot canonical order; observation/scoring are reporting passes in the order list. |
| Registration/availability | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified | Phase + `available(state)` + prerequisite domain + livestock-only list. |
| Handler | the stage-1..11 handlers | source-verified | - |
| Engine mutation | `src/farmbench/engine/livestock.ts#createLivestockSystem` -> `advanceHerdForTick` -> `finalizeHerdTick` -> `advanceHerdDetail` | source-verified | Growth, mortality, feed consumption, detail table all in one herd pass. |
| Scheduler/Night caller | livestock tick, then labor Night passes (hatchery, poultry program, predation, species chores, herd work), then finance Night chain (manure, disposal, obligations) | source-verified | Order is part of run identity. |
| Persisted state/invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` -> `#assertLivestock`, `#assertPoultryState` | source-verified | `runTick` asserts summary invariants every tick and the full hub on the Night-close/validate cadence. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Broiler heat-window fault at year end (BR-16). |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` (`profitCents = terminal NAV - opening NAV`) | source-verified | One clue: `environmentalQualityBreakdown.herdConditionCents` can mark a live_sale_only batch up 20% before sale (BR-21). |

## Source-derived season economics (no run; catalog prices, grade A, 57-day finish)

| Line | Cents/head | Basis |
|---|---|---|
| Chick | -400 | `purchase_price_cents_per_head` |
| Feed | -313 to -317 | 6.27 kg at the 55/50/45c/kg phase blend |
| Bedding/chores/vet | -0+ | per action |
| Processor revenue (grade A) | +722 | `send_to_processing` |
| `process_livestock` lot / live cull revenue | +1,003 / +1,005 | live-lb basis |
| Processor margin before mortality | ~+5 to +9 | not profitable once mortality/grade dock |
| Live/lot margin before mortality | ~+286 to +292 | driven by BR-10 |

The processor path is roughly break-even at catalog prices and turns negative at any mortality or a B/C grade; the live/lot path is profitable because of the weight-basis drift. This is arithmetic, not a fixed-seed result.

## Findings

- **BR-18 (Medium)** - hatchery state destroyed by a full sale.
- **BR-21 (Low)** - condition-based NAV uplift on an unrealized meat batch (only for a herd present in the opening state).
- **BR-16 (Critical)** - year-end observation harness fault (see stage 4).

## Notes

- Guard paths read safely at source: out-of-range batch (`BATCH_BELOW_MINIMUM`/`HOUSING_CAP_EXCEEDED`), wrong-phase ration (partial), HPAI (`QUARANTINE_BLOCK`), active-withdrawal sale (`WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`), immature processing (`IMMATURE_BATCH`), deadstock (`DEADSTOCK_NOT_SALEABLE`).
- A batch and its receivable are persisted in state (`livestock`, `scheduled`, `receivables`) and are read by the next tick and the next year's NAV, but no fixed-seed run was performed to prove it end to end.
