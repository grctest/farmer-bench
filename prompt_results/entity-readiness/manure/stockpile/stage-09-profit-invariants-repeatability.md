# Stage 9 - Profit, invariants and repeatability

## Verdict: partially functional

Mass conservation, caps, NAV inclusion and condition-priced valuation are all
source-verified. A full profit reconciliation and a second-season replay were
not executed (no harness probe authorized), and the facility has no repair path,
so repeatability of NAV is one-directional (decay only).

## Evidence matrix

| Gate | Subject | Mechanism | Source | Evidence |
| --- | --- | --- | --- | --- |
| Settled | mass | `filled - applied - hauled - windrowFeed - clampLoss == sum(levels)` within 1 kg | `manure-invariants.ts:322-...` | source-verified |
| Settled | caps | facilities <= 12, windrows <= 12, hauls <= 24*(year+1) | `manure-invariants.ts:...` | source-verified |
| Settled | NAV asset | registration cost * condition / 100 added to `structures` | `scoring-nav-helpers.ts:58-70`; `scoring.ts:583-590` | source-verified |
| Settled | NAV liability | MMP filing fee exposure while records retained | `scoring-nav-helpers.ts:79-93` | source-verified |
| Partial | condition | -0.5 % every 30 days; no repair path for manure facilities | `structure-wear-night.ts:16,33-52` | source-verified |
| Not verified | profit | facility cost, hauling, fees/fines vs nutrients returned | n/a | not re-probed |

## Trace

- Ledger postings are balanced double entries (`pay()` posts a cost debit, a revenue credit and a net cash leg), and cash is recomputed from the ledger balance rather than adjusted blindly.
- Haul revenue is credited once and the resulting lot is `saleSettled`, so `sell_bulk_lot` cannot pay twice.
- Because condition only decays and `repair_structure` touches `state.structures` (not `manureStorage.facilities`), the stockpile's NAV monotonically declines; a second season cannot restore it -> SP-08.
- Economic viability is **not established**: source arithmetic suggests a positive per-haul margin at provisional prices, but that is not a fixed-seed 365-day result and is not claimed as profitability.
