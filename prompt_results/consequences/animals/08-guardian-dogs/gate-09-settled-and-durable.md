# Gate 9 — Settled and durable

**Verdict: Partially met** (source-verified; no runtime probe).

The settlement accounts and NAV rules are coherent and source-derived, and the ledger is part of the persisted state so snapshots/replay carry it. Two duplicate-settlement defects remain: same-phase repeated disposal/husbandry (M1) and interleaved species chores (M2). The incident-path bite liability is a once-per-day notice but is not a handling settlement (H1).

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | `buy_livestock`, `perform_species_chore`, `manage_predation` (`install`, `dispose`, `hygiene`), `manage_livestock` (`feed`, `water`, `treat`, `report_disease`, `depopulate`), `open_incident`, `rehome_livestock`, `euthanize_livestock`, `cull_livestock`. |
| Registration / availability predicate | As gates 1-2. |
| Handler | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `accountBalanceCents`, `createLedgerState`, `livestockWriteOffEntries`, `removeHeadAndValue`, `computeNav`, `forcedLiquidationNav`. |
| Engine mutation | Every paid action posts a balanced double-entry pair and refreshes `state.finance.cashCents` from the ledger (`accountBalanceCents(ledger, 'cash')`). |
| Scheduler / Night caller | `advancePredationNight` posts predation write-offs; `advanceHerdForTick`/`settleMortality` posts mortality; `advanceHerdIncidentsNight` posts the incident-path bite liability. |
| Persisted state | `state.ledger`, `state.finance.cashCents`, `HerdState.valueCents`, `state.notices` (idempotent notice ids where used). |
| Observation / alert | `get_finance`/`get_nav_breakdown` derive from the ledger; sale refusal codes name the blocking gate. |
| Recovery action | All paid recovery paths post their own ledger entries. |
| Buyer / disposal gate | As gates 1-2 and gate 8. |
| Ledger / NAV settlement | `postLedgerEntry` builds the ledger; NAV (`computeNav`) sums cash + livestock (`livestockNavValueCents`), inventory, structures, machinery, land, etc.; `forcedLiquidationNav` applies bucket haircuts (`livestock: 0.85`). |
| Exact source symbol | `postLedgerEntry` (`engine/ledger.ts`), `livestockWriteOffEntries` (`livestock-value.ts:448`), `livestockNavValueCents` (`zone-observability.ts:397`), `computeNav` (`scoring.ts:1141`), `forcedLiquidationNav` (`scoring.ts:1358`), `scoreFarmRun` (`scoring.ts:1408`). |
| Evidence class | source-verified |

## Settlement ledger map

| Event | Debit | Credit | Amount |
|---|---|---|---|
| Buy dog | `livestock` (+ `inventory` starter feed) | `cash` | 40,000 + starter feed (3 days × 0.5 kg × nominal feed value per kg) |
| `walk_guardian_dogs` | `labor` | `cash` | 800 |
| `repair_yard` | `labor` | `cash` | 12,000 |
| `water_yard` | `labor` | `cash` | 400 |
| Predator control | `repairs` | `cash` | 8,000-35,000 |
| Barn hygiene | `bedding` (CARE_EXPENSE_ACCOUNTS) | `cash` | 1,200 + bedding + clean |
| Disposal (`manage_predation`) | `veterinary` | `cash` | 400/600/1,800 |
| Predation kill | `losses` | `livestock` | removed book value |
| Mortality (not predation) | `losses` | `livestock` | removed value |
| Fire/spill incident bite liability (only if freshly walked) | `losses` | `cash` | 50,000 (cap 250,000) |
| Depopulation indemnity | `cash` | `gov_payments` | 50% of removed value |
| Rehome | `professional_fees` (+ `losses`) | `cash` (+ `livestock`) | caller `feeCents` (0 allowed) |

## Duplicate / replay settlement analysis

1. **M1 (same-phase repeated disposal).** `chooseDisposalMethod` checks `uncollectedCarcassCount > 0`, then calls `pay` (`veterinary`/`cash`) and `recordDisposalCareTask`. `recordCareTask` has `careTaskClaimedThisTick` → returns state unchanged on the second call in the same phase. Result: a second same-phase call pays again and clears no second carcass. The same pay-before-record pattern is in `husbandry_task` (`animal-care.ts:599-609`).
2. **M2 (interleaved species chores).** The guard compares only `detail.lastChoreId`; alternating `walk_guardian_dogs` and `water_yard` in the same phase re-posts both. There is no once-keyed ledger entry for these chores.
3. **Non-duplicate guards that do work:** `installPredatorControl` has a `MAX_PREDATOR_CONTROLS` cap and each install creates a distinct record; `checkBarnHygiene` records care tasks (so a same-phase repeat care record is refused, though the hygiene payment is not gated); `advancePredationNight` uses unique notice ids; `postGuardianDogLiability` is keyed by a per-day notice id.
4. **Replay:** all settlement is deterministic from state; `postLedgerEntry` is a pure reducer over `state.ledger`; there is no hidden cache. Replaying the same action on the same state produces the same ledger.
5. **NAV:** livestock NAV is derived, not stored. A bought dog with no opening record is priced by `noOpeningHerdNavCents`; for `guardian_dog` (no cull quote) it is `bookValue × bounded(healthFactor × (0.6 + ((condition−1)/4)×0.4) × maturity, 0, 1, 1)`. With default condition 3 and full health that is ~80% of book (≈32,000), so a purchase is not carried at par. Forced liquidation applies a further 0.85 livestock haircut.
6. **Durability:** the ledger and herd value are serialised in the snapshot; no year-boundary reset touches them (gate 5).
