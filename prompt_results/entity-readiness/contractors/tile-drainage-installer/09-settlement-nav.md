# 09 — Settlement and ledger/NAV

**Stage verdict: Partially functional.** The charge posts exactly once and is balanced; the +2 is applied once; the tile state survives the tick and year boundary. The debit account is `structures` (capitalised) rather than `contractor_expense`, and the capitalised NAV basis (95,000¢/acre) does not reconcile to the 12,000–30,000¢/acre charge (F-01, High).

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Debit account | Tiling debits **`structures`** (not `contractor_expense`) in both immediate (`hire-contractor.ts`) and Night settlement (`coop-system.ts`) when `tileInstalled` is true | source-verified |
| Credit cash exactly once | `postLedgerEntry` posts one balanced entry `structures debit / cash credit` at `Math.round(ratePerAcre × acres)` | source-verified |
| Settlement charges the locked cost | `settleDueContractorBookings` posts `item.amountCents`; no rate recomputation | source-verified |
| Work-order completion does not charge again | The recorded `contractorOrder` is created `status: 'complete'`; the scheduler processes only proposed/queued/active/paused orders; no second posting path | source-verified |
| No charge without effect | Settlement defers/forfeits when `contractorTileInstallEffect` returns null; immediate path rejects before ledger | source-verified |
| +2 honouring once | `settleDueContractorBookings` applies `CONTRACTOR_BOOKING_SETTLE_STANDING = 2` after the effect; notice id and removal of the scheduled row guard replay | source-verified |
| `scoreFarmRun` counts the cash change | NAV includes `sums.cash` from the ledger; `scoreFarmRun` computes `terminal.total - opening.total` | source-verified |
| `scoreFarmRun` counts the durable tile asset | `collectRawSums` adds `fieldTileValueCents` to `structures`; `fieldTileValueCents = tile.installCostCentsPerAcre × acres × condition × effective/design`; holding basis applies no haircut, forced basis 0.5 | source-verified |
| Expense vs capitalisation consistency | Charge = `ratePerAcre × acres` (12,000–30,000¢/acre); asset basis = `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre = 95,000¢/acre` → NAV rises by ~65,000–83,000¢/acre on holding basis (F-01) | source-verified (arithmetic) |
| Ledger balance / invariants | `postLedgerEntry` requires balanced entries; `assertStateInvariants` / `assertSummaryInvariants` verify cash equals the ledger balance | source-verified |
| Survives tick and year boundary | Tile state lives in `fields[].drainage`; `ledger`/`finance.cashCents`/`reputation` are core state; no reset at day 365; `lastBlowoutYearIndex` prevents repeat blowout and clears by year comparison | source-verified |
| Fail-safe on insufficient cash | Immediate: `INSUFFICIENT_FUNDS` before effect/ledger and returns original state; booking: defers up to 3 days, then forfeits | source-verified |

## End-to-end trace

- **Tool/action + schema:** `hire_contractor` immediate returns `costCents`, `ratePerAcre`, `tileInstalled`, `tileWaterloggingRelief`; booked path returns `lockedCostCents`, `cancellationPenaltyCents`.
- **Registration/availability:** phase `M/A/E`, external labour.
- **Handler:** `hireContractorToolEntry.invoke`; `settleDueContractorBookings` at Night.
- **Engine mutation:** `postLedgerEntry` with `accountId: tileInstalled ? 'structures' : 'contractor_expense'`, `direction: 'debit'`; `cash` credit; `finance.cashCents = accountBalanceCents(ledger, 'cash')`; `adjustReputation(..., +2)`.
- **Scheduler/Night caller:** `runNightDomainPasses` → `settleDueContractorBookings`; scheduler does not re-settle terminal contractor orders.
- **Persisted state and invariants:** `ledger` (POST- sequence), `finance.cashCents`, `fields[].drainage`, `scheduled[]`, `notices[]`, `reputation`. `assertLedgerBalanced` and `assertStateInvariants` check the invariant.
- **Observation/alert:** `CONTRACTOR_BOOKING_SETTLED` notice includes settled cents and tile relief; `NAV`/`scoreFarmRun` shows `structures` and `fieldTileNavCents`.
- **Ledger/NAV:** balanced one-shot posting; holding NAV adds tile basis under `structures`.
- **Exact symbols:** `postLedgerEntry`, `accountBalanceCents`, `settleDueContractorBookings`, `contractorTileInstallEffect`, `DEFAULT_TILE_SYSTEM`, `fieldTileValueCents`, `collectRawSums`, `assembleNav`, `scoreFarmRun`, `assertStateInvariants`.

## Gaps in this stage

- **F-01 (High):** tile installation is debited at the custom-hire quote (12,000–30,000¢/acre) but capitalised into NAV at `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre` = 95,000¢/acre (condition 1, effective/design 1). The holding-basis NAV gain on each acre is ~65,000–83,000¢; even forced liquidation (0.5) yields 47,500¢/acre against a maximum 30,000¢ charge. This is an economically exploitable NAV mint and breaks the "reconcile the charge against the durable field value" premise.
- **Prompt/handler drift:** the prompt asks for a `contractor_expense` debit; the current implementation (and the committed regression) capitalises to `structures`. That is coherent for a durable asset, but the asset basis must match the price paid (fix F-01).
- F-03 (settled crew-day drawdown) and F-04 (install-year/geometry) also affect the durable field state reported by NAV and `get_drainage_status`.
