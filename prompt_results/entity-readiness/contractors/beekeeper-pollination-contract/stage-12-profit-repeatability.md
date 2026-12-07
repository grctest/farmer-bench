# Stage 12 — Profit and repeatability

**Gate verdict: Not verifiable (economic) / Fully functional (technical repeatability, source-verified).**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Second year offers | Pass | `yearIndex` advances and one-contract-per-year rule holds (`registry-apiary-contracts.ts:154-162`). |
| Fresh offers with new `yearIndex` | Pass | Same code path; settled contracts still occupy the year (`159-161`). |
| Guard paths fail safely | Pass | See stage 5 / stage 8 codes. |
| Profit reconciled | Not verifiable | No runtime probe; fee is quality-scaled (BK-2) and pollination gain is bounded by `+15%·sensitivity` (`bees.py` equivalent `bees.ts:711-714`). |

## Trace

- **Tool / schema:** `offers` / `accept_contract` across years.
- **Handler / engine:** year bump in offer generation.
- **Scheduler / Night:** settlement per contract year.
- **Persisted state / invariants:** one accepted contract per `yearIndex`.
- **Observation / alert:** `inspect_contracts` shows settled history.
- **Ledger / NAV:** see stage 10.
- **Source symbols:** `pollinationOffers`, `pollinationFactor`.
- **Evidence class:** source-verified for mechanics; economic result not
  established.

## Notes

Source arithmetic can show the per-hive fee against the bounded yield gain but
cannot establish a profitable seed. Neither the scripted reference nor one seed
would prove entity profitability. Reported as not verifiable.
