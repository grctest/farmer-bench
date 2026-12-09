# Home place 40 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-01-home-place-40.md` against the current FarmBench dashboard.

## Verdict

Partially supported - lease, purchase, auction and field-improvement tools all exist and the parcel data reaches the session, but there is no parcel card, lease calendar, notice countdown, renegotiation status or auction board.

## What the prompt asks for

- Make the starting parcel feel like a place: acres, soil class, yard, shed, hopper and a lease with real terms.
- Teach tenure: rented vs owned changes what you pay and what counts in net worth.
- Put the lease calendar in front of the player: notice day, installment days and the renegotiation window.
- Make soil, crop history, zones and drainage visible and improvable.
- Let the player decide to improve, buy, renegotiate or let it go.
- Guided Farm: home parcel card on the farm map, `Lease` card in the Holdings panel, field drawer tabs for Soil, Water, History and Zones, Inbox lease notices, the auction board and a sale quote panel.
- Manual: `More tools` -> `Land` -> `Buy land` / `Sell land` / `Bid on auction` / `Request rent renegotiation`, plus lease and parcel forms.
- AI cockpit: a land agent view with the lease calendar, bids and the model's decisions with reasons.
- A lease panel, auction row, purchase quote, sale quote, holdings table and lease calendar, plus warnings and a season-end parcel summary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| View the parcel: acres, soil class, features, tenure, rent | partial | partial | partial | Parcel resale quotes are in the observation and lease records are in the Records directory, but the UI shows fields only; `holdings-card.tsx` has no land section and `farm-map.tsx` draws field tiles |
| View lease terms, installments and notice countdown | partial | partial | no | `get_lease_status` (`leases.ts`) is a read tool whose text lands in `inbox-card.tsx`; no calendar or countdown exists |
| Request or decide a rent renegotiation | partial | partial | partial | `request_rent_renegotiation`, `decide_rent_renegotiation` and `reopen_negotiation` exist but appear only as specialist forms |
| Give notice, renew or renegotiate | partial | partial | partial | `give_lease_notice`, `negotiate_lease` and `settle_negotiated_lease` exist as tools; no guided renewal flow |
| Bid at auction | partial | partial | partial | `get_land_auctions`, `get_auction_quote` and `bid_on_land_auction` exist; no auction board is rendered |
| Buy or sell with a full quote | partial | partial | partial | `buy_land`, `sell_land`, `pay_off_lien` and `release_lien` exist; `assetSales.parcels` in the observation has quote, basis and net cash, but no quote panel is rendered |
| Field drawer tabs (Soil, Water, History, Zones) | no | no | no | `selected-entity.tsx` shows one summary line; `get_management_zones`/`get_zone_detail` exist but have no view |
| Install tile and set zones | partial | partial | partial | `install_tile` and `define_management_zones` are specialist work-order forms with no map or zone editor |
| Lease notices surfaced in the Inbox | partial | partial | no | Engine deadlines render in `journal-panel.tsx` and `evidence-lists.tsx` as text rows; no notice-day banner or action |

## Gaps

- `src/_astro/src/game/view-model.ts` has no parcel or lease projection at all. `TurnContext` exposes fields, herds, machines, workers, housings and products, but no land block, even though `observation.ts` passes the observation through with `assetSales.parcels` and the Records directory already exposes lease records.
- `src/_astro/src/components/play/holdings-card.tsx` covers animals, equipment, workers, buildings and inventory only; land is missing from the one panel that claims to show "what is on the farm right now".
- `src/_astro/src/game/action-catalog.ts` has no land verbs; every land tool is a specialist row with a raw schema, and the `Land` grouping the prompt assumes does not exist.
- `src/_astro/src/components/play/farm-map.tsx` and `farm-board.tsx` draw fields, not parcels, so the "home parcel" has no visual identity.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show a purchase quote, sale quote or lease terms; preview is a dry-run summary.
- There is no lease calendar component anywhere in the app.
- The Records dialog is a flat id list: leases and listings are findable but not linked to fields or to actions.
- The AI cockpit has no land agent view.

## Proposed UX

- **Holdings > Land tab:** one parcel card per parcel - name, acres, soil class chip (`B - good`), feature chips (`Yard`, `Shed`, `Hopper`), tenure badge (`Leased`/`Owned`), rent or market value, mortgage balance and a soil-quality bar. Sortable columns for acres, soil class, rent, value and tenure.
- **Lease panel (parcel card):** landlord, rent per acre, installment days, notice-day countdown, lease type (cash, flex, crop share) and renegotiation status with its deadline. Actions: `Request renegotiation`, `Renew`, `Give notice`.
- **Lease calendar:** a year strip with notice day and installment days as labelled, keyboard-focusable buttons; hovering or focusing a date explains what happens.
- **Notice-day banner:** from 10 days before the notice day, `Lease notice due in 5 days - renew, renegotiate or roll over` with the three actions.
- **Renegotiation card:** current rent vs offered rent, the 14-day deadline, and what happens if it expires.
- **Auction board:** a table row per parcel - parcel, acres, soil class, reserve per acre, current bids, `Closes on Day N`, `Bid`. The bid dialog shows the reserve gap and the cash commitment before confirming.
- **Purchase quote:** price, closing costs, down payment, mortgage payment, monthly cash effect and net-worth change, with a confirm step.
- **Sale quote:** market value, lien payoff, net cash, capital gain and a tax line; `Release the lien` appears when needed.
- **Field drawer tabs:** Soil (pH, N, P, K, organic matter, compaction, stone), Water (available water, trafficability, tile, outlet), History (last four seasons), Zones (zone map plus per-zone yield potential). Data already exists in `FieldObservation`.
- **Season-end parcel summary:** rent paid, improvements, revenue and net-worth change.
- **Failure copy:** `You did not give notice by Day 185 - the lease rolls over`, `Your bid is below the reserve price` with the gap, `Not enough cash for the down payment`, `Release the lien before selling`, `No renegotiation request is pending`.
- **AI cockpit:** a land agent view with the lease calendar, bids and each model decision with its reasoning.

## Data and server needs

- Add a `land` block to `TurnContext` (`src/_elysia/app/src/protocol.ts`): parcels (id, acres, soil class, features, tenure, rent, value, mortgage), leases (landlord, terms, installments, notice day, renegotiation), auctions (reserve, bids, close day) and `assetSales` quotes. The observation already carries parcel resale quotes, and lease records exist in farm state; the server needs to project them into the context.
- Extend `PreviewResult.details` for `buy_land`, `sell_land`, `bid_on_land_auction`, `give_lease_notice` and rent renegotiation: cash effect, NAV change, deadline, reserve gap.
- Add zone summaries (id, acres, yield potential, history note) to the field projection, sourced from `get_management_zones` data or the field observation.
- Lease deadlines already appear in `TurnContext.deadlines`; ensure the notice day and installments carry `enablingTool` so the UI can link them.
- Add land verbs to `action-catalog.ts` (`View parcel`, `Buy land`, `Sell land`, `Bid at auction`, `Request renegotiation`, `Give notice`) with a `Land` verb group.
- `suggestions.ts` rules for `Notice day in 5 days`, `Renegotiation expires in 3 days`, `Installment due`.
- A parcel detail route is optional; embedding quotes in `SessionDetail` is enough for a first pass.

## Accessibility

- Soil class is a letter plus a word (`B - good`); tenure is text (`Leased` / `Owned`), never colour alone.
- Money shows as dollars with cents; rent as `$225.00/ac`.
- The lease calendar is keyboard-navigable with each date a labelled button.
- Tables collapse to cards on narrow screens.
- Reduced motion keeps the map static.
- Confirmation dialogs trap focus and return it to the invoking card.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between leased and owned ground and where each appears in net worth.
- [ ] The lease calendar shows notice day and installments before they arrive.
- [ ] Missing the notice day has a visible consequence and a next step.
- [ ] A renegotiation request shows its deadline and outcome.
- [ ] Soil, history, zones and drainage are visible and change after field work.
- [ ] Buy and sell quotes show all costs and post exactly once.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- Parcel catalog values, lease settlement, auction reserve and neighbour bids, soil simulation, drainage and NAV formulas are engine-owned.
- Whether a parcel can be bought at all is catalog state; the UI must not offer a purchase the catalog does not allow.
- Crop-share and flex lease settlement rules are engine rules.
- The soil-quality NAV adjustment is engine scoring.
