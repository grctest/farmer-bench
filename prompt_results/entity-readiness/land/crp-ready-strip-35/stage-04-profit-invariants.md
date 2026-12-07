# Stage 12: profit, invariants and repeatability

Entity `crp_ready_strip_35`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Settled | CRP rental posts once per year (`crpPaidKey`) | `src/farmbench/engine/finance/transfers-night.ts:322-323` | source-verified |
| Settled | Annual cap shared across enrolled parcels | `transfers-night.ts:329,404-409` | source-verified |
| Settled | Breach path fines / claws back / unenrolls | `transfers-night.ts:343-402` | source-verified |
| Settled | Land asset + mortgage liability in NAV | `src/farmbench/engine/scoring.ts:1223-1232,1281-1284` | source-verified |
| Gap | Mortgage never amortized, erased on sale | CRP-F01 | source-verified |

## Reconciliation (source arithmetic)

- 35 ac × 180,000¢ = 6,300,000¢ list; 2% closing = 126,000¢; total 6,426,000¢.
- CRP annual rental is read from `crpAnnualPaymentCents(35)`
  (`calibrated-finance.ts:418`) and capped by `CALIBRATED_PROGRAMS.crp.annualCapCents`.
- Financed at 20% down: 1,285,200¢ cash, 5,140,800¢ mortgage. Sale removes the
  mortgage from obligations (CRP-F01) while crediting net proceeds.

## Repeatability

- CRP enrollment is idempotent per year (`ALREADY_ENROLLED`, paid-key guard) and
  breach unenrolls, so a second cycle is structurally supported.
- Full 365-day run and second-season persistence were **not** executed.

## Verdict

- **Technical:** mostly functional; mortgage lifecycle is the durability defect.
- **Economic:** not established; the CRP rental is a real income stream but the
  parcel-level economics are not proven and the mortgage escape distorts them.
