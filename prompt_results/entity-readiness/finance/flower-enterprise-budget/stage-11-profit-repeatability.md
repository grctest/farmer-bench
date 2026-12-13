# Stage 11 - Profit, invariants and repeatability

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## No executed run

No fixed-seed 365-day flower year was executed (source-only rules). The persona is recorded
as **not executed**. No flower-specific committed artifact exists.

## Invariants and durability

- Ledger balance on every flower posting (florist settlement, direct sale, disposal,
  cut labour).
- Cash parity after each posting.
- `flowerDemand.settlements` keys are `year:crop:day` and unique by construction; the
  rollover snapshot pins keys/cull for the year boundary (`flowerDemandRolloverSnapshot`).
- Notice ids are event keys (`NOTICE-FLOWER-EXPIRY-<lot>`, `NOTICE-FLOWER-SETTLEMENT-<key>`),
  so a Night replay updates instead of duplicating (`recordNightNotice`).
- Inventory consumption is quantity-based; the cull downgrade preserves book value (FBE-10).
- `assertStateInvariants` covers the advanced-systems seam that holds `flowerDemand` and the
  ledger.

## Repeatability

- The demand cap is per year, so a second season gets a fresh cap and fresh settlement keys.
- The budget can be read for any year index.
- The same settlement cannot repeat on one day (once-key), but a new day starts a new record.

## Economics

- Technical support: partial (see findings).
- Economic viability: **not established**. The bunch gross (e.g. cut flowers 12,000 x
  650c = 7,800,000c/ac at the yield ceiling) is a catalog ceiling, not realised margin:
  labour, cooler capital, packing, cull, demand cap and the missing seed/fertility/hire costs
  determine the bottom line. No run or artifact proves a positive margin, and one seed would
  not establish it.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Balances/parity hold | `postLedgerEntry`; settlement branch | source-verified |
| Year-boundary snapshot | `flowerDemandRolloverSnapshot` | source-verified |
| Replay-stable notices | `recordNightNotice` keys | source-verified |
| No economics evidence | absence in `docs/reference` | source-verified (absence) |

## Verdict

Partially functional: state is durable and repeatable, but the margin is incomplete and the demand/lien gates are partial. Economics not established.
