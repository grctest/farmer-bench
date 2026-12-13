# Stage 7 - NAV, decommission and resale

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the 60% resale share, the decommission payable and the capacity factor reach NAV once, and does converting a field remove its crop NAV without double-counting the structure?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `convert_field_to_energy` (book), `retire_enterprise` target `energy` (discharge), `get_nav_breakdown` (read). |
| NAV | `computeNav`/`computeDetailedNav` (`src/farmbench/engine/scoring.ts`); structures sum `:824-830`; one condition write-down `:603-611`; obligations `:1575-1606`. |
| Resale | `DIVERSIFIED_RESALE_SHARE = 0.6` (`diversified-enterprises.ts:268`); wind structure at `round(1,400,000 x 0.6)` = 840,000c/acre (`:764`). |
| Disposal | `diversifiedDisposalProceedsCents` returns `resaleValueCents` once (`:425-432`). |
| Decommission | `round(capital x 0.1)` = 140,000c/acre booked to `accounts_payable` (`:723-740`); read once in obligations; discharged once by `retireDiversifiedEnterprise` (`:1436-1464`), refused if cash + proceeds cannot cover (`:1398-1412`). |
| Capacity factor | Used in generation (`:901`) and for automation uptime (`scoring.ts:1225-1236`) - not in structure NAV. |
| Crop NAV | Conversion requires an empty stand (`:651`); perennial/pond/enterprise NAV is not touched (EN-WIN-01). |
| Forced basis | `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5`; payable not haircut. |
| Observation | `get_nav_breakdown` bucket bases/labels. |
| Exact symbols | `computeNav`, `computeDetailedNav`, `outstandingObligationsCents`, `retireDiversifiedEnterprise`. |

## Trace

1. Conversion: cash -1,400,000; structure +840,000; payable +140,000 -> holding NAV -700,000c/acre.
2. NAV prices the structure's recorded resale basis and the payable once inside obligations; no energy bucket exists, so no double count.
3. Wear lowers condition; resale and write-down move together.
4. Retirement pays proceeds, discharges each asset's payable once, removes the structure and site and clears `energyUse`; at book value it is NAV-neutral.
5. Retirement is refused when the payable cannot be covered, so no unattributed payable survives.

## What holds

- Payable once into NAV, one discharge path.
- Structure is the site's NAV asset and cannot be sold separately while the site lives.
- Crop NAV cannot double-count (empty stand required).
- Disposal quote applies the condition once.

## Gaps

- Capacity factor not in NAV (EN-WIN-07).
- Non-crop NAV (perennial/pond/easement) persists after conversion (EN-WIN-01).
- `navDeltaCents` (-540,000c/acre) differs from the true holding NAV delta (-700,000c/acre) by the one-year revenue it treats as an asset (EN-WIN-06).

## Finding links

EN-WIN-01 (Medium), EN-WIN-06 (Low), EN-WIN-07 (Low).
