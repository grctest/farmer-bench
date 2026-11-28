# Stage 9 — When to sell or cull, and price by quality

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Findings SH-07 (Low), SH-08 (Medium).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `cullClassForHerd` sheep branch: `lame_ewe` at BCS≤2, health<75 or disease | `engine/livestock-cohorts.ts:1468-1479` | source-verified |
| No aged-ewe cull at 2190 d | `livestock-cohorts.ts:1468-1479` vs `livestock-growth.ts:97` | source-verified |
| Market lamb ~55 kg; FCR 5 | `catalog/data/animals/animals.json`, `livestock-growth.ts:87-97` | source-verified |
| Every outlet routes through `livestockSaleGate` | `engine/livestock-sale-gate.ts:274`, `engine/markets.ts` | source-verified |
| Grade/price from persisted truth; no caller override incl. withdrawal | `livestock-processing.ts:738`, `markets.ts:1284-1287`, `livestock-cohorts.ts:678-710` | source-verified |

## Full trace

- **Public tool/schema:** `ship_livestock`/`sell_product` (spot, processor, contract); `cull_class` read.
- **Registration/availability:** all sale tools require a sale-gate pass; withdrawal/quarantine blocks.
- **Handler:** `cullClassForHerd` (`:1383`) derives class from persisted condition/health/disease; `saleGateForHerd` (`:1493`) applies withdrawal; `livestockSaleGate` (`:274`) enforces on every outlet.
- **Engine mutation:** cull removes head; sale debits inventory credits cash/receivable; no grade override.
- **Scheduler/Night:** settlement at Night (`engine/ledger.ts`, `engine/tick.ts:80`).
- **Persisted state/invariants:** lot grade/weight, head count; `state/invariants.ts:104`.
- **Observation/alert:** cull-ready and withdrawal alerts in `engine/observe-alerts.ts`.
- **Ledger/NAV:** price by graded lb (lamb 180¢ ref, wool 113¢ live at `animal-enterprises.ts:24`); cash once.
- **Exact symbols:** `cullClassForHerd` `livestock-cohorts.ts:1383`; `livestockSaleGate` `livestock-sale-gate.ts:274`; `processorDeliveryAcceptance` `livestock-processing.ts:738`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Cull eligibility from persisted truth (pass). Selling below market weight forfeits value (pass at source). Grade/price not caller-overridable (pass). Withdrawal sale blocked (pass). 2190-day aged-ewe cull absent (SH-08). Lamb price literal drift (SH-07).
