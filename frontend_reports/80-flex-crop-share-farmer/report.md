# The flex and crop-share lease farmer

## Verdict

Needs core work - most lease mechanics are reachable through More tools and Manual forms (create, bid, renegotiate, settle share, lease pasture, give notice, terminate), but `decide_rent_renegotiation` still has no `decision` field in its exported schema, no Guided lease card groups the terms, and the open lease findings remain in core.

## Player loop

Read lease status, auction windows and upcoming obligations; choose a parcel and terms (fixed, flex or 50/50 crop-share, or pasture by acre/AUM); pay installments; respond to renegotiation; give notice before the notice day or terminate; settle the crop share; repeat at renewal.

## Required actions

- Orientation: `get_lease_status`, `get_land_auctions`, `get_observation`, `get_upcoming_obligations`
- Terms/acquisition: `create_lease` (`parcelId`, optional `acres`, `annualRentCentsPerAcre`, `structure`, `leaseId`), `bid_on_land_auction`
- Rent/renegotiation: `request_rent_renegotiation`, `decide_rent_renegotiation`, installment settlement via Night
- Notices/renewal: `give_lease_notice` (`leaseId`, `filedDay`), `terminate_lease` (`leaseId`)
- Share/flex: `settle_crop_share` (`leaseId`, structure-derived inputs)
- Pasture: `lease_pasture` (`acres` + `rateCentsPerAcre` or `animalUnitMonths` + `rateCentsPerAum`)

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Lease status | Partial (More tools) | Yes | Automated | No lease list, term sheet or installment calendar |
| Land auctions | Partial (More tools) | Yes | Automated | No auction window or parcel detail card |
| Upcoming obligations | No | Yes / Deadlines card | Automated | Rent days are not grouped by lease |
| Create lease / bid | Partial (More tools) | Yes; parcel picker when records carry parcels, lease id typed | Automated | No term comparison or payment preview |
| Request renegotiation | Partial (More tools) | Yes | Automated | No trigger explanation or offer history |
| Decide renegotiation | Partial (More tools), incomplete | No | Partial | Exported schema has no `decision`/`answer` key |
| Give notice / terminate | Partial (More tools) | Yes; `leaseId` text field now required | Automated | No lease entity option or notice countdown |
| Settle crop share | Partial (More tools) | Yes, many economics fields | Automated | Caller-supplied bushels/price/share; no computed preview |
| Lease pasture | Partial (More tools) | Yes | Automated | No AUM/acre conversion helper |

## Critical gaps

- Guided Farm has no lease action beyond generic More tools entries; the entire persona still has no lease card.
- `decide_rent_renegotiation` cannot be completed from a schema-driven form: the handler reads `decision`/`answer` (`src/farmbench/tools/registry/land-auctions.ts:746-757`) but neither key is in the fallback/common surface. The earlier `leaseId` omission for notice/terminate is fixed by `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:495-496`).
- `parcelId` and `leaseId` are free text in forms. Records now lists lease agreements (collected under kind `agreement`), so ids are discoverable, but `leaseId` has no entity option because entity keys are derived from record kind (`entity-options.ts:69-94`).
- There is no term-sheet comparison: fixed vs flex vs 50/50 share, and pasture per acre vs AUM, are entered blind with no projected rent, share split or notice date.
- Notice and renewal deadlines are only visible if the observation projects them into the Deadlines card; there is no per-lease calendar or "notice must be filed by" warning.
- `settle_crop_share` trusts caller bushels, price, share and input cost with no engine-derived preview or reconciliation against the lease structure.
- The AI cockpit cannot be configured with a lease strategy.

## Recommended UX

- Add a Leases card: each lease with structure, acres, annual rent, installments paid/due, notice day, renewal day, share schedule, and actions (Notice, Terminate, Renegotiate, Decide, Settle share).
- Add a lease term-sheet wizard that compares fixed/flex/share and acre/AUM pasture with projected payments and restrictions before commit.
- Add parcel/lease pickers backed by new `TurnContext` projections, and map `agreement` records to `leaseId` so the existing Records data becomes a picker.
- Add a notice countdown and a confirmation that explains the renewal consequence.
- Show a crop-share settlement preview computed from the structure before the player submits.
- Add an expert "extra arguments" editor in Manual as a stopgap for schema gaps (paired with a core schema fix).

## Priority

P1: Leases card and lease/parcel pickers. P1: a `decision` field for `decide_rent_renegotiation`. P2: term-sheet comparison and notice countdown. P3: share-settlement preview and expert args editor.

## Acceptance script

1. Start a farm with land and open Manual; run `get_lease_status` and `get_land_auctions`.
2. Create a fixed lease from the auction or `create_lease`; confirm rent, start/end days and notice day are readable.
3. Advance to the rent installment day; confirm cash falls exactly once.
4. Request a rent renegotiation; confirm the request is recorded. Attempt to accept/refuse it from the UI; confirm no decision field is offered.
5. Attempt `give_lease_notice` from the UI; confirm `leaseId` is now a required text field (Records can supply the id).
6. Settle a crop share with explicit bushels/price/share; confirm the ledger split and that caller economics cannot mint value.
7. Lease pasture by AUM and by acres; confirm the conversion and rent. Record that Guided Farm has no lease card.

## Core dependencies (out of scope)

- Lease F1 remains open: notice keys omit `yearIndex`, so a year-0 notice is read as timely at the year-1 renewal. F2-F4 add id reuse, flex amount and shortfall-receivable gaps.
- Provider schema gap: `decide_rent_renegotiation` needs `decision`/`answer` in its fallback arg keys; otherwise the UI cannot issue it.
- Rent installment days, flex trigger math and share settlement are engine rules.

## Post-pass update
- **What changed since the first pass:** More tools exposes the lease and auction tools, notice/terminate now get a required `leaseId` property from the registry, Records lists lease-agreement ids, entity pickers come from records, and both creation forms accept a seed. **The verdict did not move**: deciding a renegotiation is still not expressible, and there is still no lease card or term sheet.
- **What still blocks it:** *Frontend-fixable:* Leases card, term-sheet wizard, `leaseId`/`parcelId` entity mapping, notice countdown, share-settlement preview, expert args editor. *Core dependencies:* a `decision` key on `decide_rent_renegotiation`, the F1 notice-year bug, F2-F4, and engine rent/share rules.
