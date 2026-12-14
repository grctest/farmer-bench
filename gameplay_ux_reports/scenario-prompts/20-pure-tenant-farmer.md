# Pure tenant farmer (lease-only, zero owned acres) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/20-pure-tenant-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk already lists lease files, parcels and rent deadlines and the engine carries installments, notice, renewal and crop-share settlement, but there is no Tenancy header, lease board with per-lease verbs, tenant map, share-settlement sheet, acres checklist or tenant-margin recap.

## What the prompt asks for

- Start honestly as a tenant: see owned acres as zero, what is leased, and how to add acreage without buying any.
- Compare fixed, flex, crop-share and grazing terms on rent, share, term and notice, and know which settles automatically.
- Farm leased acres normally: inputs, planting, irrigation, harvest and work orders with no hidden owned-land assumption.
- Pay and settle rent: every installment on the payable wall, crop-share settled at the shared price, flex rent estimated until it settles.
- Keep tenure alive: notice windows, renewal, renegotiation and a clean exit that releases fields and parcels.
- Comply and get paid: acreage reports matching planted history, grants and program payments.
- Prove the year: a recap reconciling rent, inputs, labor, sales and tenant NAV, with leased land shown as possession, never owned equity.
- Screens: Tenancy header, lease board, tenant map, rent wall, share-settlement sheet, acres checklist, season recap.
- Preview before commitment: rent per installment, share terms, notice date, field count materialized and the remaining-rent effect.
- Never hide: remaining rent is a liability, flex rent is an estimate until trigger, and the land is not owned.
- Failure states: missed notice auto-renewal, cash short, missing shared price, acreage mismatch, no water right - each with an explicit next action.
- Accessibility: keyboard path, no color-only structure or status, units, a map table alternative, reduced motion, explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tenancy header (leased acres, owned = 0, rent due, notice countdown) | partial | partial | partial | `land-desk.tsx:240-249` `StatStrip` shows Parcels, Acres, Leased / owned row counts and Lease obligations; `land-desk.tsx:163-166` counts tenure rows, never states owned acres |
| Lease board with structure, installments, renewal status and verbs | partial | partial | partial | `land-desk.tsx:444-488` lease files from `leaseFiles`; `land-plan.ts:18-25` `LeaseFile` carries acres, rent, term end and notice days but no installment schedule or per-lease verbs |
| Take a lease / grazing lease | partial | yes | partial | `create_lease` (`src/farmbench/tools/registry/leases.ts:398`) and `lease_pasture` (`:1331`) reachable by name; no curated verb in `action-catalog.ts` |
| Plant, irrigate and harvest leased fields normally | yes | yes | partial | `create_lease` materializes a leased parcel and plantable field (`leases.ts:497-533`); field tiles and crop actions are ownership-agnostic |
| Crop-share / flex settlement sheet | partial | yes | partial | `settle_crop_share` (`leases.ts:1604`); `lease-plan.ts:148` prints a "Crop share" line; no sheet showing shared price and both shares |
| Give notice / renegotiate / terminate | partial | yes | partial | `give_lease_notice` (`leases.ts:1979`), `terminate_lease` (`:2046`), `request_rent_renegotiation` (`land-auctions.ts:683`); `lease-renewal-wizard.tsx:11-15` is renewal-only with a 1/3/5-year term |
| Rent wall with dates, funding source and Pay | partial | partial | partial | `finance-desk.tsx:1020-1046` Obligations lists every deadline; `finance-desk.tsx:1073-1086` finance calendar marks capital calls and rent; no pay or funding-source choice |
| Tenant map with lease pattern and a table alternative | no | no | no | `farm-board.tsx:167-234` draws field tiles by crop and acres only; no parcel layer, lease pattern or table view |
| Acres checklist (report vs planted, spot check, grants, payments) | partial | partial | partial | `programs-desk.tsx:227-273` spot check with the hint "compare reported acres with on-the-ground evidence"; `program-plan.ts:407` `spotCheckStatus`; no planted-history comparison |
| Remaining-rent liability and leased possession vs owned equity | partial | partial | no | `finance-desk.tsx:773-806` NAV breakdown from `navBreakdown` (`finance-plan.ts:441`); rent sits in the engine obligations bucket, not a labelled UI bucket |
| Tenant season recap | partial | partial | no | `season-recap.ts:139-163` reports cash, debt, operating line, NAV and three estimates; no rent-by-structure or tenant margin |
| Preview with cash and field-count effect | partial | partial | partial | `lease-renewal-wizard.tsx:92-116` `PreviewPanel` from `leasePlan`; the action dialog previews generic `PreviewResult.details` |

Legend: yes = the requirement is directly supported; partial = the data or a fragment exists but the player-facing surface is incomplete; no = absent.

## Gaps

- `src/_astro/src/components/game/land-desk.tsx` has no Tenancy header: it never says "you own no land", never sums leased acres by structure, and shows `noticeDays` as a static term field rather than days remaining.
- No lease board: `LeaseFile` (`land-plan.ts:18-25`) drops installments, renewal status, structure, share basis and the landlord; each lease has no Settle, Give notice, Renegotiate or End verb.
- `src/_astro/src/game/action-catalog.ts` defines no lease action at all; `create_lease`, `settle_crop_share`, `give_lease_notice`, `terminate_lease` and `request_rent_renegotiation` are specialist tools reached by tool name.
- No share-settlement sheet. The engine derives structure and price (`leases.ts:1650-1710`), but nothing shows the shared price, landlord share, tenant share or deduction lines before posting.
- `farm-board.tsx` has no parcel or lease layer, so a tenant cannot see which field belongs to which lease; there is no table alternative either.
- Rent obligations appear as anonymous deadline rows (`finance-desk.tsx:1020-1046`); there is no Pay verb, no cash-short path to the operating line or a stored-lot sale, and no link from the row to its lease.
- No acreage checklist comparing filed acres to planted history field by field; `program-plan.ts` only reads what a program record reports.
- NAV shows one total (`finance-desk.tsx:773-806`). The lease-rent liability is memo-only in the engine (`observability.ts:1423,1433`) and no "leased possession - not owned" line exists.
- `terminate_lease` marks the agreement terminated and stops rent (`leases.ts:2046-2135`) but does not release the materialized field or parcel; a tenant can end up with an orphan field.
- `season-recap.ts` has no tenancy attribution, so a tenant cannot prove the year after rent.

## Proposed UX

- **Tenancy header (Land desk, always visible):** a two-row strip - "Owned 0 ac · Leased 320 ac" with a small lease icon, then "Rent due $12,400 in 18 d · Notice window closes day 185 · Remaining rent $24,800 · Tenant NAV $310,000". Every figure carries a unit and an estimate/settled tag.
- **Lease board:** one row per lease sorted by next deadline - `LEASE-1 · 160 ac · Fixed` with installment chips (`$6,200 · day 1 paid`, `$6,200 · day 215 due in 18 d`), a notice countdown, renewal status, and a verb row `Settle · Give notice · Renegotiate · End`.
- **Tenant map:** leased fields keep their crop fill but gain a hatched lease overlay and a `LEASE-1` corner tag; owned ground (none) would be solid. A "Table" toggle lists field, lease, acres, crop and tenure.
- **Rent wall (Finance desk):** a Rent section above the general obligations, grouped by lease, each row with due date, amount, funding source (`cash` or `operating line`) and Pay; a short-cash row offers "draw operating line" or "sell stored lot" explicitly.
- **Share settlement sheet:** a dialog showing the settlement period, the shared price with its source, landlord share, tenant share, deduction lines and the posted receipt; both shares are marked estimate until Night posts.
- **Acres checklist:** a row per acreage item - report status, filed vs planted acres per crop with a field-level mismatch list, spot-check risk, grant applications and program payments - each with due day, evidence and a correction link.
- **Tenant recap:** a section in the season recap with gross sales, rent by structure, inputs, labor, program payments, liabilities and tenant NAV, plus the line "rented parcels are possession value, not owned equity".
- **Primary flow:** Land desk -> Tenancy header -> lease board -> open lease -> review rent schedule, notice date and fields to materialize -> sign -> row and field appear -> plant the leased field -> harvest -> settle share -> pay the installment -> renewal or exit.

## Data and server needs

- A typed `tenancy` slice (or a typed `land` slice) under `DeskViews` (`protocol.ts:931-962`) with leases (structure, installments, paid flags, notice window, renewal status, share basis, remaining rent, landlord) and parcels with tenure and field ids.
- Type `DeskViews.finance` (`protocol.ts:934` is `unknown`) so rent obligations and funding sources are stable fields, not regex-mined from records.
- Project the lease engine's `get_lease_status` output (`leases.ts:1912-1978`): upcoming installments, notice filed day, notice status and pending settlements.
- Expose the lease-rent liability and leased-possession memo lines from `get_nav_breakdown` (`observability.ts:1395-1436`) into the finance desk so NAV can label them.
- Ensure field records keep `parcelId` (and a `leaseId`) so the map, lease board and acreage checklist join to one lease.
- Extend `PreviewResult.details` for lease signing and share settlement with rent schedule, notice date, field count and cash/NAV lines.
- Surface program payment receivables separately from cash so the tenant recap can show them.
- Keep `redactSeeds`; lease terms, rent amounts, parcel ids and field ids must survive redaction.

## Accessibility

- Keyboard path: Land tab -> lease row -> dialog -> confirm; `useFocusTrap` already covers the office and action dialogs (`office-dialog.tsx:305`), and focus returns to the invoking row.
- No color-only lease structure or status: each row carries a word plus an icon (`Fixed`, `Flex`, `Crop-share`, `Grazing`, `Notice due`, `Renewed`).
- Units everywhere: acres, $/acre, % share, bushels, and dates written out ("day 185, April 3").
- The tenant map has a table alternative listing field, lease, acres, crop and tenure.
- Reduced motion turns off map and count-up effects; rent and NAV values appear final at level 2 (`juice.ts:8-11`).
- 8th-grade copy; "crop-share", "flex", "installment" and "notice window" explained on first use through `glossary.ts` (Crop share already exists at `glossary.ts:360`).

## Player mental model and learnability

- **Prerequisites:** land can be rented; rent is paid on a schedule; a lease has terms and an end; crops still cost inputs.
- **Likely misconception:** that a lease is only rent, and that leased land counts toward net worth like owned land. The board must show term, share and notice, and NAV must label leased possession separately; the tenant recap is the correction.
- **First success:** planting and harvesting a leased field, then clearing the first rent installment.
- **Teaching order:** fixed lease -> rent installment -> notice date -> plant and harvest -> flex or share settlement -> renewal or exit -> acreage report.
- **Safe practice:** practice mode; a lease previews all terms before signing; renewal previews; termination needs a confirm that names the fields at stake.

## Usability risks

- **The notice date is missed and the lease auto-renews** - prevention: a countdown on the lease row and header plus a warning inside 30 days (`lease-plan.ts:166-177` already computes it); recovery: a renewal card with the new term, next window and renegotiation.
- **Remaining rent is double-counted in NAV or forgotten as a liability** - prevention: one bucket labelled "remaining lease obligation" in the NAV breakdown; recovery: the recap reconciles it to the paid installments.
- **Leased land is mistaken for owned equity** - prevention: the map hatch and the NAV label "leased possession - not owned"; recovery: the recap shows the distinction.
- **A crop-share settlement is assumed to match last year** - prevention: the sheet shows the period price and both shares as estimates before posting; recovery: the receipt reconciles to the shared price.

## Emotional experience and pacing

- **Before:** resolve - no land, but a plan and a lease list.
- **During:** the focused care of a renter: dates, shares, a field that must be planted while the window is open.
- **After:** satisfaction when rent clears and the harvest sells; the quiet pride of a tenant who kept their acres.
- **Peak and ending:** the season recap showing a positive tenant margin after rent is the peak; renewing the first lease is the ending. Remove the feeling of being a second-class farmer - tenancy is a strategy with its own metrics.

## Juice and feedback moments

- **Lease signed** (level 2): the lease row slides onto the board and the parcel draws with its field count; reduced motion: static row and map; sound: a pen scratch, opt-in.
- **Rent installment cleared** (level 2): the wall row folds away and the remaining-rent number ticks down to its settled value; reduced motion: final value; sound: a soft coin, opt-in.
- **Share settlement posted** (level 2): the two share columns meet at the posted receipt; reduced motion: final receipt; sound: none.
- **Renewal secured** (level 3): the row stamps "Renewed" and the notice countdown resets to the next term; reduced motion: static stamp; sound: one warm chime, opt-in.

## Open questions

- Should the tenant opening be a dedicated scenario, or a choice made inside a normal farm start?
- How should the shared price for crop-share settlement be explained before the first settlement?
- Does the tenant persona need landlord characters at all, or are terms enough for the learning goal?
- Should a terminated lease release its fields automatically, or keep them until the parcel is reassigned?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A zero-owned-acre run is possible from the opening, and the desk states owned acres as zero.
- [ ] Leased parcels materialize plantable fields with unique ids, and every field shows which lease it belongs to.
- [ ] Rent installments appear on the payable wall with dates and match the ledger.
- [ ] A crop-share settlement shows the shared price and both shares before posting.
- [ ] Notice windows are visible with days remaining, and a missed window is explained with its consequence.
- [ ] Remaining rent is a visible liability in NAV and leased land is never valued as owned.
- [ ] Termination releases fields and parcel consistently, with no orphaned field.
- [ ] An acreage report mismatch is shown field by field with a correction path.

## Core dependencies (out of scope)

- Lease structures, rent formulas, term arithmetic, installments, notice and renewal dates, and field materialization are engine rules (`lease-engine.ts`, `tools/registry/leases.ts`); the UI displays them.
- Crop-share and flex settlement prices come from engine market state (`leases.ts:1650-1710`), not from the player or the UI.
- The Night order for rent (`obligations-night.ts:350-460`), the NAV treatment of leased land (`scoring.ts:1550-1560`) and acreage program keys and spot checks are engine authority.
- Releasing fields and parcels on termination is engine work; the UI can only warn until it exists.
- Any value the engine does not publish (for example a projected renewal rent) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `src/_astro/src/components/game/land-desk.tsx` has no Tenancy header: it never says "you own no land", never sums leased acres by structure, and shows `noticeDays` as a static term field rather than days remaining.
  - No lease board: `LeaseFile` (`land-plan.ts:18-25`) drops installments, renewal status, structure, share basis and the landlord; each lease has no Settle, Give notice, Renegotiate or End verb.
  - `src/_astro/src/game/action-catalog.ts` defines no lease action at all; `create_lease`, `settle_crop_share`, `give_lease_notice`, `terminate_lease` and `request_rent_renegotiation` are specialist tools reached by tool name.
  - No share-settlement sheet. The engine derives structure and price (`leases.ts:1650-1710`), but nothing shows the shared price, landlord share, tenant share or deduction lines before posting.
  - `farm-board.tsx` has no parcel or lease layer, so a tenant cannot see which field belongs to which lease; there is no table alternative either.
  - Rent obligations appear as anonymous deadline rows (`finance-desk.tsx:1020-1046`); there is no Pay verb, no cash-short path to the operating line or a stored-lot sale, and no link from the row to its lease.
  - No acreage checklist comparing filed acres to planted history field by field; `program-plan.ts` only reads what a program record reports.
  - NAV shows one total (`finance-desk.tsx:773-806`). The lease-rent liability is memo-only in the engine (`observability.ts:1423,1433`) and no "leased possession - not owned" line exists.
  - `terminate_lease` marks the agreement terminated and stops rent (`leases.ts:2046-2135`) but does not release the materialized field or parcel; a tenant can end up with an orphan field.
  - `season-recap.ts` has no tenancy attribution, so a tenant cannot prove the year after rent.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
