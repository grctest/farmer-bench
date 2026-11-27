# Stage 3 — Payment

The agent needs the verified credit amount posted to cash or receivables at the engine quote, with no caller-supplied price able to mint cash. **Manual settlement is real and engine-authoritative; the leftover defect is a read view that keeps reporting paid credits as outstanding value.**

## What works

- `settle_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts:1469-1548`) requires a `verified` record (`:1486-1488`), rejects an already-settled record by `note` (`:1489-1491`), computes `paymentCents = ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0)` (`:1503-1506`) and posts a balanced `cash` debit / `other_income` credit (`:1510-1526`), writing `cashCents` back from the ledger (`:1531-1534`).
- `ecosystemCreditPaymentCents` (`src/farmbench/engine/ecosystem-markets.ts:551-559`) is the single price source; the tool reads only `recordId`, so a caller-supplied `priceCents` cannot affect the amount. [[lat.md/marketing-channels#Marketing channels#Ecosystem markets]]
- The verification step stores the same engine quote as `settlementQuoteCents` (`:273-276`, `:320-323`) for the auto path, so manual and auto prices agree.
- The committed `energy_biogas_ecosystem_credits` mechanic scenario shows `settle_ecosystem_credits: OK` with `targetAccount: cash` and `targetValueFlowCents: 1003150` in `docs/reference/scripted-year-baseline.json`, i.e. cash flow is measured, not merely displayed. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-02 — paid credits still show as NAV in the read tool.** `get_ecosystem_markets` computes each record's `navCents` with `ecosystemNavCents` (`advanced-systems.ts:190-202`), which checks only `status === 'verified'` (`ecosystem-markets.ts:562-570`). Manual settlement sets `note: 'credits settled'` but leaves `status: 'verified'` (`:1527`), so the tool keeps reporting `totalNavCents` after cash has been paid.
- No receivable path is exposed: credit payment is always immediate cash, so an agent cannot model delayed buyer payment or a receivable bucket for this channel (the scoring D2D receivable clawback applies only to deferred sale contracts, `src/farmbench/engine/scoring.ts#deferredSaleClawbackCents`).
- The `totalPendingClawbackCents` readout (`advanced-systems.ts:198-201,213-215`) is computed from `ecosystemPendingClawbackCents` (`ecosystem-markets.ts:626-637`) even for settled records whose note is set, which can overstate exposure after a sale.

## How to fix

1. Zero `navCents` (and add `settled: true`) for records with `note: 'credits settled'` in `get_ecosystem_markets`, mirroring the note-aware `ecosystemCreditsNavCents` already used by scoring (`ecosystem-markets.ts:385-403`).
2. Skip pending-clawback accrual for settled/cancelled records or label it as historical exposure.
3. Add an explicit `paymentCents`/`cashDeltaCents` field to the settlement result so the agent can reconcile the read view to the ledger without scraping it.

## Evidence

Source-verified: `advanced-systems.ts:1469-1548,190-215`; `ecosystem-markets.ts:551-570,626-637,273-276,320-323,385-403`; `docs/reference/scripted-year-baseline.json` `mechanicScenarios[energy_biogas_ecosystem_credits]`. [[lat.md/marketing-channels#Marketing channels#Ecosystem markets]] No fixed-seed probe result is available (F-09).
