# Stage 2 — Terms and acquisition

**Stage verdict: Partially functional (persona-critical failure).** Fixed cash
rent and per-acre/per-AUM pasture terms are live: catalog eligibility, materialized
parcel/field, engine-derived rent, and duplicate guards all work. But the
`flex` and `crop_share` structures that define this persona cannot be selected
through the public tool surface because `create_lease`'s exported schema omits
`structure` (FCS-C2). `bid_on_land_auction` calls the internal
`settleLeaseAuction` helper correctly and creates only fixed leases. No seed was
probed.

## Public surface and exact schema

| Tool / action | Registry entry | Phase / domain | Exported schema (introspected current) | Evidence class |
|---|---|---|---|---|
| `create_lease` (`action:'create'`) | `leasesToolEntries` order 28 | `M/A/E` / `leases` | generated, 404 props incl. `parcel_id`, `leaseId`, `acres`, `annualRentCentsPerAcre`, `landlord_id`, `structure_id`, `action`, `dry_run`; **no `structure`, no `managerId`** | source-verified (+ `docs/reference/tools/leases.json` committed-artifact) |
| `bid_on_land_auction` | `landAuctionsToolEntries` order 107 | `M/A/E` / `leases` | generated, 404 props incl. `auction_id`, `bidCents`, `bidCentsPerAcre`, `bid` | source-verified (+ `docs/reference/tools/leases-8.json` committed-artifact) |
| `settleLeaseAuction` | internal helper in `lease-engine.ts#settleLeaseAuction` | n/a (not a tool) | pure inputs; caller is `bid_on_land_auction:429` | source-verified |

## Complete trace

- **Registration / availability:** `registry.ts#TOOL_REGISTRY` (844–905),
  `#availableToolsForState` (1054–1088) — both tools are M/A/E with no
  prerequisite, so reachable from the opening state. `hasLeaseBindingAuthority`
  (`registry-types.ts:24–28`) treats an omitted `managerId` as the owner, so the
  schema omission does not block owner callers.
- **Handler (`create_lease`):** `leases.ts#create_lease` (386–525) checks owner
  authority, catalog parcel (`UNKNOWN_PARCEL`), `ALREADY_HELD`, acres within
  parcel acres, landlord id from catalog/default `NAMED_LANDLORD_ID`, structure
  against `LEASE_STRUCTURES` (447–455), and calls
  `nextLeaseSequenceId(agreements,'LEASE')` (457–459) plus
  `leaseIdentityConflict` (460–470). Rent is **always** derived from
  `catalogLeaseRentPerAcreCents(...)` (427–430); a caller
  `annualRentCentsPerAcre` is echoed in `ignoredArgs` (520–523). It appends the
  agreement, a `tenure:'leased'` parcel, and a plantable field with fresh soil
  (482–513). It does **not** schedule a flex/crop-share settlement and stores no
  start day.
- **Handler (`bid_on_land_auction`):** `land-auctions.ts:304–572` resolves the
  catalog definition, refuses won/withdrawn lots (`AUCTION_CLOSED`) and held
  parcels (`ALREADY_HELD`), checks the auction window (`auctionWindowCode`),
  derives the engine reserve, rejects bids below it, and calls
  `settleLeaseAuction` (429). A rent/renewal win creates
  `createLeaseAgreement({structure:'fixed', source:'auction'})` (513–521),
  parcel, field and a `status:'won'` lot; a sale win is out of persona scope.
- **Engine mutation:** `lease-engine.ts#createLeaseAgreement` (236–298) builds
  `annualRentCents`, two installments via `splitLeaseRent` (306–320), day-185
  notice/renewal, and optional structure/parcel/landlord/source fields.
  `#leaseIdentityConflict` (186–216) and `#nextLeaseSequenceId` (219–232) are the
  identity gates; `#leaseAuctionReserveCentsPerAcre` (791–813) and
  `#neighbourAuctionBids` (842–891) price auctions from persisted/catalog truth.
- **Scheduler / Night caller:** none at acquisition; rent starts on the next
  day-1/day-215 Night pass (`obligations-night.ts#leaseRentNight`).
- **Persisted state / invariants:** `state.leases.agreements`,
  `state.land.parcels` (`land-state.ts#LandParcelState` 17–25), `state.fields`,
  `state.landAuctions.lots`; `assertStateInvariants` enforces unique lease id /
  active leased parcel / leased field (1417–1434) and positive fixed/grazing
  installments (1453–1477).
- **Observation / alert:** auction reserve, neighbour bids, window code and
  `daysUntilClose` are returned by `get_land_auctions` (228–271); the new lease
  appears in `get_lease_status`.
- **Ledger / NAV:** `create_lease` posts no cash; `bid_on_land_auction` sale
  branch books closing costs, rent branch posts none at win. NAV sees the new
  leased parcel through `computeNav` and the rent liability through
  `scoring.ts#contractedLeaseRentCents` (1523–1547).
- **Exact source symbols:** `src/farmbench/tools/registry/leases.ts#create_lease`,
  `#catalogLeaseRentPerAcreCents`; `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction`;
  `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#leaseIdentityConflict`,
  `#nextLeaseSequenceId`, `#settleLeaseAuction`; `src/farmbench/engine/parcel-transfers.ts`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | One entry each; phases correct; **schema omits `structure`** | **Fail (FCS-C2)** |
| Reachable | Catalog parcels/auctions visible; owner authority default; acres/landlord validated | Pass |
| Executed | Handlers append agreement/parcel/field and call `settleLeaseAuction` | Pass |
| Effective | Fixed/grazing terms persisted; flex/crop-share unreachable | **Fail (FCS-C2)** |
| Observable / recoverable | `UNKNOWN_PARCEL`, `ALREADY_HELD`, `DUPLICATE_LEASE_ID`, `AUCTION_BELOW_RESERVE`, `AUCTION_OUTBID`, `AUCTION_CLOSED` with suggested bids | Pass |
| Settled / durable | Invariants guard ids/parcel/field; no cash at creation; rent liability in NAV | Pass (see FCS-H1 for late creation) |
| Repeatable / economical | Idempotence via identity guards; no seed profitability claimed | Pass technically; economic result not verifiable |

## Persona-specific notes

- `settle_negotiated_lease` (`leases.ts:617–626`) and `bid_on_land_auction`
  (`land-auctions.ts:517`) both hard-code `structure:'fixed'`; `lease_pasture`
  hard-codes `'grazing'`. No other live creator assigns `flex`/`crop_share`.
- `createLeaseAgreement` already supports all four structures, so the engine is
  not the blocker — the exported schema and the domain arg-surface are (FCS-C2,
  FCS-L4).
- All lease/auction pricing is state/catalog-derived; no caller bid, rent or
  reserve key mints value (`bidCents` is gated by the engine reserve and
  neighbour bids; caller `priceCents`/`purchasePriceCents`/`salePriceCents` are
  echoed as ignored at `land-auctions.ts:381–385`).
