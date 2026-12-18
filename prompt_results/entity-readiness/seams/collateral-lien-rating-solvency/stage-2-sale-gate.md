# Stage 2: Sale gate

Verdict: **Partial** · Evidence class: **source-verified** (no runtime probe)

Claim under test: `lienSaleGuard` returns the release requirement at every asset sale outlet, including aliases.

## Evidence matrix

| Gate | Result | Evidence (exact symbol / line) |
|---|---|---|
| Exposed | Pass | `SALE_REQUIRES_LIEN_RELEASE` is a registered code (`core/errors.ts:45`, `tools/tool-codes.ts:388`); `enablingTool` values `pay_off_lien`/`release_lien` are registered tools. |
| Reachable | Pass | A pledged lot id on `programsState.applications` (`collateral_pledge:<id>`) is reachable via `pledge_collateral`. |
| Executed | **Partial** | Shared guard `lender.ts#lienSaleGuard:844` → `#lienSaleDecision:856` is called by most outlets (call-site matrix below), but **not** by three community outlets (F-01). |
| Effective | Pass where used | `pledgedSaleAllowed` (`lender.ts:945`) refuses pledged-without-release with `SALE_REQUIRES_LIEN_RELEASE`; `lienSaleDecision` sets `enablingTool` to `release_lien` if `lender_payoff:` exists else `pay_off_lien` (`:867-869`). |
| Observable / recoverable | Pass | `lienSaleStatusForLot` (`:893`) publishes `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code`, `enablingTool`; the badge and the refusal share one decision. |
| Settled / durable | Pass | A refused sale returns before any ledger/inventory mutation; blocked forced-sale disposal also refuses (market-channels `:715`, `:766`). |
| Repeatable / economical | Pass | `pledgedSaleAllowed` allows any unpledged lot (`:949`); `LIEN_LOCK_MODE` stays `memo_only` (`engine/transaction-friction.ts:359-374`), so default-settlement liens alone never block. |

## Complete trace

- **Public tool / handler:** shared engine query `src/farmbench/engine/lender.ts#lienSaleStatusForLot` (`:893`), shared guard `#lienSaleGuard` (`:844`), fish alias `#fishLienSaleGuard` (`:924`).
- **Mutation / settlement:** none on the blocked path; on the allowed path each outlet performs its own balanced cash/inventory posting.
- **Night caller:** `market-system.ts:1561` uses `lienSaleGuard` for scheduled/forced market settlement; forced-sale disposal in `market-channels.ts:715/766` uses `lienSaleStatusForLot`.
- **Observation:** lot badge from `lienSaleStatusForLot`; enabling-tool hints normalized by `observe-alerts.ts:4435`.
- **Ledger effect:** no posting while blocked; `SALE_REQUIRES_LIEN_RELEASE` is classified as a registration code (`tools/tool-codes.ts:388`).
- **Invariant:** one decision (`lienSaleDecision`) backs both guard and query, so a badge cannot disagree with a refusal where the guard is actually called.

### Outlet call-site matrix (current source)

Covered (call `lienSaleGuard` or `lienSaleStatusForLot`):

| Outlet | Symbol |
|---|---|
| Spot (grain) | `tools/registry/markets-tool-sell-spot.ts:233`; `engine/markets.ts` sale path via `tools/registry/markets.ts:764` |
| Direct / contract / specialty | `tools/registry/markets-specialty.ts:947`; `engine/marketing-contracts.ts:1187` |
| Elevator / haul / logistics | `tools/registry/logistics.ts#...:1484` (`lienSaleStatusForLot`) |
| Finished goods / livestock product / forced disposal | `tools/registry/market-channels.ts:715, 766, 818, 1010` (`lienSaleStatusForLot`) |
| Perennial / orchard lots | `engine/perennial-blocks.ts:1182, 1353` |
| Machinery & auction | `tools/registry/machinery.ts:1489`; `machinery-auction.ts:192, 456` |
| Structures | `tools/registry/structures.ts:230` |
| Fish / aquaculture | `engine/animal-enterprises.ts:1559`; `crop-animal-expansion.ts:672` (`fishLienSaleGuard`) |
| Bulk manure lot | `tools/registry/manure.ts:90` |
| Energy / power export | `tools/registry/diversification.ts#powerExportLienBlock:88` |
| Lease-related asset sale | `tools/registry/leases.ts:1059` |
| Night forced market sale | `engine/market-system.ts:1561` |

**Not covered (F-01, High):**

| Outlet | Symbol | Gate actually used |
|---|---|---|
| `deliver_to_coop` | `tools/registry/community.ts:511`, settlement `:732` | `neighbourSaleBlock` (`:589`) + `buyerStandingBlock` + moisture/capacity only |
| `trade_with_neighbour` action `sell` | `tools/registry/community.ts:881`, sell branch `:987-1141` | `neighbourSaleBlock` (`:998`); `sellSpotLot` has no lien check |
| `donate` | `tools/registry/community.ts:1386`, inventory write `:1482` | `lotConsumptionBlock`/`neighbourSaleBlock` (`:1467-1470`); `donationOutletDecision` (`engine/community.ts:278`) has no lien check |

`engine/community.ts#neighbourSaleBlock:372` and `#donationOutletDecision:278` gate food-safety, residue, grade and traceability but never call `isCollateralPledged`/`lienSaleGuard`.

**Doc drift:** `lat.md/finance.md#Credit and debt#...#lienSaleStatusForLot` states "donation ... paths ask the query"; the source does not call it from `donate`. This is an intent-vs-reality mismatch, not a second independent defect.

Finding: **F-01 (High)** — see [findings-and-fixes.md](findings-and-fixes.md). Runtime behavior was not re-probed.
