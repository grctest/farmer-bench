# Stage 8 - Profit, invariants and repeatability (`crp`)

Year reconciliation, state invariants, persistence and a second season.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**. All arithmetic is
source-derived from constants and committed catalog data, not executed.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Acquisition | `auction_crp_ready_sale`: reserve 6,300,000c, closes day 135 | `src/farmbench/catalog/data/land-auctions/auctions.json` | committed-artifact |
| Closing costs | 2% of price = 126,000c | `parcel-transfers.ts#parcelClosingCostsCents` (`:85-90`), `PARCEL_CLOSING_COST_PCT` (`:13`) | source-verified |
| Land NAV after purchase | `min(catalog quote 6,300,000, total paid)` = 6,300,000c | `registry/land-auctions.ts:584-615` | source-verified |
| Annual CRP rental | 35 acres x 26,750c = 936,250c (under the 5,000,000c cap) | `calibrated-finance.ts:388-394`, `:418-424` | source-verified |
| Participation fee | none | `enroll_crp` / `crpRentalNight` | source-verified |
| Programs-state invariant | applications unique non-empty strings; funds finite non-negative | `invariants-extra.ts#assertProgramsState` (`:1809-1851`), called `invariants.ts:147` | source-verified |
| Invariant on lease conservationRestriction | none beyond lease shape | `state/invariants-extra.ts` lease checks | source-verified |
| Invariant at dispatch / Night | state re-validated after mutation | `runner/dispatcher.ts:1540`; `engine/facade.ts:328-343` | source-verified |
| Year boundary | `crp:<parcel>` persists; `crp_paid:<year>` repeats each year | `transfers-night.ts:361-362`; `lat.md/information-programs.md:39` | source-verified |
| Unenroll | free, immediate, no clawback of prior years | `leases.ts:2277-2330` | source-verified |

## Year reconciliation (source-derived)

Buy `crp_ready_strip_35` at its 6,300,000c reserve: cash falls by 6,426,000c
(2% closing), land NAV rises by 6,300,000c, so NAV drops by only 126,000c. At the
day-275 sweep the farm receives 936,250c of government income, not sequestered.
That is a 14.6% annual return on the purchase price while keeping the land, and
it repeats every year because the parcel stays enrolled with no expiry.

The same parcel can be unenrolled at any time and the land sold, so the
"10-15-year commitment" costs nothing to exit. The program is economically
attractive in source arithmetic; actual seed-42 profitability is
**not re-probed**.

## Invariants

`assertProgramsState` validates the application list (unique, non-empty
strings; a bare `crp:` is rejected) and the funds map (finite, non-negative).
It does not validate lease conservation restrictions or the numeric markers
beyond the funds check. The dispatcher and Night re-validate the full state
after each mutation.

## Repeatability

The `crp:<parcel>` marker, the lease restriction and the parcel ownership
persist across the year boundary. The `crp_paid` marker is year-scoped, so the
same parcel is paid again in the next year without any new agent action. The
term being unpersisted, there is no expiry to exhaust. Runtime repeatability is
**not re-probed**.

## Technical support vs economic result

- **Technical support:** a full in-year loop exists (acquire, file acreage,
  enroll, receive rental), with partial gates (CR-02..CR-07).
- **Economic result:** attractive in source arithmetic and not bounded by any
  commitment; profitability is not established by this audit.
