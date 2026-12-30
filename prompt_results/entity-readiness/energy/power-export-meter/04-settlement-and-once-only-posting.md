# 04 — Settlement and once-only posting

**Stage verdict: functional for once-only posting and lien gating; one Low code-specificity drift on duplicate settlement.**

## Evidence matrix — settlement and once-only posting

| Gate | Symbol / file | Evidence | Class |
|---|---|---|---|
| Cash posts once per meter credit | `settlePowerExport`, `power-system.ts:741-838`; `postLedgerEntry`, `ledger.ts:150-174` | Posts `cash` debit / `other_income` credit at `quote.creditCents` with once key `power-export-settlement:<yearIndex>:<creditSequence>` (`powerExportSettlementOnceKey`, `power-system.ts:731-737`) | source-verified |
| A replayed posting is a no-op | `postLedgerEntry` returns the ledger unchanged when `onceKey` exists (`ledger.ts:169-174`) | Cannot pay twice | source-verified |
| Second settlement call is refused | `settlePowerExport:784-801` | Returns `ALREADY_SETTLED` when `exportableKwh > 0` and the once key exists **or** `lastExportYearIndex === yearIndex && lastExportSequence >= creditSequence` | source-verified |
| Duplicate after a cleared meter | After a successful settlement `exportMeterKwh = 0`, so the `ALREADY_SETTLED` guard (which requires `exportableKwh > 0`) is skipped and the call falls to `NO_POWER_EXPORT` (`:803-812`) | Specific and non-destructive, but not `ALREADY_SETTLED` — **F-PE-06** | source-verified |
| No-meter rejection | `settlePowerExport:803-812` | `NO_POWER_EXPORT` with `enablingTool: 'settle_energy_contracts'` | source-verified |
| Lien gate on the export | `powerExportLienBlock`, `diversification.ts:83-97`; `lienSaleGuard`, `lender.ts:912-939` | Guards each converted energy-site id; returns `SALE_REQUIRES_LIEN_RELEASE` with `reason` and `enablingTool` (`pay_off_lien`/`release_lien`) before settlement | source-verified |
| Lien gate on the upstream contract | `energySettlementLienBlock`, `diversification.ts:100-121`; engine mirror at `diversified-enterprises.ts:1098-1118` | The engine itself fails closed; a registry cannot bypass it | source-verified |
| Year-end auto settlement | `settleEnergyAtYearEndNight`, `systems.ts:146-198` | Contracts settle, then `settlePowerExport` settles the meter; an outage leaves the meter intact (`exported.ok ? exported.state : result.state`) | source-verified |
| Settlement survives tick and year boundary | `assertLeverageState`, `invariants-extra.ts:420-460` | `lastExportYearIndex` paired with `lastExportDay`, sequence monotonic, meter bounded | source-verified |
| NAV / ledger reconciliation | `computeNav`, `scoring.ts:908-910`; `FORCED_LIQUIDATION_HAIRCUTS.receivables = 1` | Meter credit is a receivable at par until cashed | source-verified |

## Complete trace

- **Exposed**: `sell_power_export` (canonical) and `settle_power_export` (alias marker `aliasOf: 'sell_power_export'`), plus the shared `data.canonicalTool`/`aliasTool` marker.
- **Reachable**: phase `M/A/E`; no prerequisite; handler gate is the meter balance.
- **Executed**: dispatcher (`invokeTool`) → `validateToolArgs` → handler → `settlePowerExport` → `postLedgerEntry` with once key; state `finance.cashCents` recomputed from the ledger.
- **Effective**: cash and `other_income` move by `round(exportableKwh × 8)`; `exportMeterKwh` resets to 0; `exportedKwh` and `exportCreditTotalCents` accumulate; `lastExportSequence` records the paid credit sequence.
- **Observable**: success data returns `exportKwh`, `tariffCentsPerKwh`, `creditCents`, `accumulatedExportKwh`, `lastExportYearIndex`, `lastExportDay`; `get_power_status.exportQuote` shows the recurring balance and quote.
- **Settled/durable**: the ledger posting and the power state are in the same returned state; invariants validate them; the year-end Night pass does the same thing automatically.
- **Repeatable**: a new meter credit increments `exportCreditSequence`, so a fresh `(year, sequence)` once key is used and the next settlement succeeds.

## Findings

- **F-PE-06 (Low)** — duplicate settlement of an already-cleared meter reports `NO_POWER_EXPORT` (or the alias's `NOTHING_TO_SETTLE`) instead of `ALREADY_SETTLED`; money is still safe because the once-key is the true gate.
- **F-PE-08 (Low)** — the public tool maps the engine's `GRID_DOWN` to `PRECONDITION_FAILED` (`diversification.ts:158-164`), while `lat.md/machinery-labor.md` documents `GRID_DOWN`; the engine code is the accurate one.

