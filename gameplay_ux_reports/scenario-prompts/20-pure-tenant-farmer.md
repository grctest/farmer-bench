# Pure tenant farmer (lease-only, zero owned acres) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/20-pure-tenant-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk lists parcels, lease files and obligations, the renewal wizard negotiates rent, and the grazing lease sheet publishes installments and notice days, but there is no tenancy header stating owned acres as zero, no lease board for crop leases, no tenant map, no crop-share settlement sheet, and NAV never separates leased possession from owned equity.

## What the prompt asks for

- An honest tenant opening: owned acres = 0, current leases, remaining rent, NAV buckets, and a way to add acreage without buying land.
- A lease board comparing fixed, flex, crop-share and grazing terms on rent, share, term and notice, with installments and a Settle/Give notice/Renegotiate/End verb set.
- Normal farming on leased ground: planting, irrigation, harvest and work orders with no hidden owned-land gate.
- Rent settled on the payable wall, crop-share settled at the shared price, flex rent labelled as an estimate until it settles.
- Notice windows, renewal, renegotiation and a clean exit that releases fields and parcels.
- An acreage checklist: reports matching planted history, grants, and program payments.
- A season recap that reconciles rent, inputs, labour, sales and a tenant NAV, with leased land at possession value.
- Tenant-specific empty states, map treatment, warnings and journal lines.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tenancy header (leased, owned = 0, rent due, notice countdown) | partial | partial | no | `land-desk.tsx:240-249` StatStrip counts leased/owned rows, not acres; lease files show acres, rent, term end and notice `land-desk.tsx:452-496` |
| Take a lease without buying land | partial | yes | no | `create_lease` exists server-side `tools/registry/leases.ts:398`; the frontend catalog only offers `lease-pasture` `action-catalog.ts:372-379` and has no `create_lease` entry |
| Compare fixed / flex / crop-share / grazing terms | partial | partial | no | `leasePlan` prints acres, rent, term end, days left and crop share `lease-plan.ts:239-248`; no structure comparison; the grazing sheet is separate `animals-desk.tsx:2536-2686` |
| Farm leased acres like owned ground | yes | yes | partial | Field actions are ownership-agnostic (`plant`, `harvest`, `irrigate`, `start_work_order`); no owned-land gate appears in the crop path |
| Rent installments on the payable wall | partial | partial | no | Grazing installments `animals-desk.tsx:2619-2624`; generic obligations `finance-plan.ts:969-1018` and Finance desk `finance-desk.tsx:720,1544` carry no lease-rent bucket |
| Crop-share settlement at the shared price | no | partial | no | `settle_crop_share` exists server-side `tools/registry/leases.ts:1604`; no frontend action; `leasePlan` only lists a share field `lease-plan.ts:243-248` |
| Notice window, renewal and renegotiation | partial | yes | no | Renewal wizard `lease-renewal-wizard.tsx:125-169`; negotiation room `lease-renewal-wizard.tsx:207-366`; grazing verbs Give notice/Renegotiate/End `animals-desk.tsx:2500-2502` |
| Termination releases fields and parcel | partial | yes | no | `terminate_lease` `action-catalog.ts:1431-1436`; no preview of released fields, and `language.ts:170` only explains an unknown lease |
| Acreage report matches planted history | partial | partial | no | `file-acreage` `action-catalog.ts:1513-1518`; spot check `programs-desk.tsx:217-268`; no field-level filed-vs-planted diff |
| Grants and program payments | partial | partial | no | Programs desk applications/certifications `programs-desk.tsx:428-558`; application wizard `program-application-wizard.tsx:177-181`; NAV delta `programs-desk.tsx:376-425` |
| Season recap with tenant NAV | partial | partial | no | Settled Cash/Debt/Operating line/NAV `season-recap.ts:167-172`; grazing rent is an annual estimate `season-recap.ts:206-216`; no rent-by-structure or possession/equity split |
| Tenant map (lease pattern, never owned fill) | no | n/a | no | `farm-board.tsx:17-41` colours fields by crop hash only; the board is a card grid `farm-board.tsx:483-488`, with no tenure pattern |
| Journal/inbox links to the lease result | yes | partial | no | Inbox entity links `journal-panel.tsx:368-464`; lease explanation copy `language.ts:242` |
| Tutorial for the tenant path | no | n/a | n/a | Objectives are generic plant/tend/harvest/sell/chore/release/scout/bees/pond `tutorial.ts:97-173`; no lease objective |
| Keyboard, units, non-colour, reduced motion | partial | partial | n/a | Buttons are native and the dialog traps focus `action-dialog.tsx:137,262-263`; badges are words; reduced motion `global.css:216`; the map has no table alternative |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `land-desk.tsx:240-249` shows "Leased / owned" as a count of records; a 640-acre lease and a 40-acre lease look identical, and nothing states owned acres as zero.
- `land-desk.tsx:455-456` has only "No lease agreements reported." There is no "Take your first lease" entry, and the only guided lease flow is grazing (`animals-desk.tsx:2536-2686`) or renewal of an existing file (`lease-renewal-wizard.tsx:125`).
- `create_lease` (`tools/registry/leases.ts:398`) and `settle_crop_share` (`tools/registry/leases.ts:1604`) are engine tools with no Guided Farm action, so the zero-owned-acre opening and the share settlement are unreachable from the dashboard.
- Lease installments are modelled (`engine/lease-engine.ts:41` fixes installment days at 1 and 215) and published for grazing leases (`protocol.ts:1811-1813`), but crop lease rows only show a single rent badge (`land-desk.tsx:474-478`) and no per-installment dates.
- `finance-plan.ts:969-1018` builds obligations generically from deadlines; there is no "remaining lease obligation" bucket, no rent grouping, and no paid/unpaid state per installment.
- `finance-plan.ts:373-425` treats any key containing "land" or "equity" as an asset. A leased parcel valued at possession would enter NAV indistinguishably from owned land; `season-recap.ts:167-172` repeats NAV without a possession/equity split.
- There is no crop-share settlement sheet: no shared price, landlord/tenant split, deduction lines or posted receipt. `settle_negotiated_lease` (`action-catalog.ts:1447-1452`) settles a negotiated rent, not a share.
- The tenant map does not exist: `farm-board.tsx` draws crop colour cards, and no parcel ever shows a lease pattern or lease id.
- `programs-desk.tsx:217-268` shows one spot-check block from record fields; there is no field-by-field acreage mismatch view even though `ACREAGE_SPOT_CHECK_FAILED` is explained (`language.ts:111-112`).
- `glossary.ts:477-486` defines fee simple and crop share, but flex rent, installment, notice window and holdover are undefined.
- The AI cockpit is a raw log (`AIScreen.tsx:790-806`) and `decision-trace-panel.tsx:107-155` groups calls by round and domain, not by lease, so a rejected rent or notice call has no tenancy context.

## Proposed UX

- **Tenancy header (Land desk, always visible):** three settled chips - "Leased 640 ac · 4 leases", "Owned 0 ac", "Remaining rent $48,000 · 2 installments" - plus a notice strip "Notice for L-12 closes in 9 days" and "Tenant NAV $310,000". Leased acres sum by structure with a small breakdown popover; owned acres render an explicit em-dash with "0 - nothing owned" rather than hiding.
- **Lease board:** one row per lease: parcel id, structure badge (Fixed / Flex / Crop-share / Grazing) with an icon, rent or share basis, next installment (amount, date, paid/unpaid), notice countdown, renewal state, and four verbs. Expanding a row reveals every installment with its date and funding source, plus the term and any conservation duty.
- **Take a lease flow:** empty state -> "Take your first lease" -> parcel picker with rent/acre, acres, soil class and structure tabs -> side-by-side term comparison (rent today, share %, notice date, fields that will materialize) -> cash preview -> confirm. This wires `create_lease`; no down payment is implied.
- **Tenant map:** leased parcels drawn with a hatched outline and a lease-id label; a field from a leased parcel carries a small lease chip. An owned fill is never used. A "Table" toggle lists field, acres, lease and notice day, mirroring the map.
- **Rent wall (Finance desk):** a "Lease rent" group above payroll, tax and loan items. Each installment is a row: lease, structure, amount, due date, paid/unpaid, and a single Pay verb that opens the settlement form. Flex rent rows carry an "estimate until trigger" chip.
- **Share settlement sheet:** opened from the lease row. Shows the shared price and its source, landlord share, tenant share, deduction lines and net; all but the posted receipt are labelled estimates. After posting, the receipt reconciles to the shared price.
- **Acres checklist:** a per-crop table of filed acres vs planted acres by field, with a difference column and a correction link; below it, grant applications and program payments with due dates and evidence.
- **Season recap:** add a tenancy block - rent by structure, inputs, labour, program payments, remaining obligation and tenant NAV - with a footnote "rented parcels are shown at possession value, not owned equity".
- **Primary flow:** Land desk -> tenancy header -> lease board -> Take a lease -> compare terms -> preview -> confirm -> map shows fields -> plant -> harvest -> rent wall -> Pay installment -> share sheet -> acres checklist -> recap.
- **Empty state:** "No leases yet. The Land desk lists parcels for fixed, flex, crop-share and grazing terms; no down payment is needed."

## Data and server needs

- Add frontend catalog entries for `create_lease` and `settle_crop_share` (`tools/registry/leases.ts:398,1604`) with typed fields; the engine already owns rent bands and term arithmetic (`engine/lease-engine.ts:97-120`).
- Publish rent installments for every lease in the land slice (grazing already has `installments` in `protocol.ts:1811-1813`); add a deadline per installment with `enablingTool` so `obligationRows` can render a Pay verb (`finance-plan.ts:969-1018`).
- Split NAV buckets into leased possession and owned equity at the projection, not in the UI; `assetLiabilityBuckets` currently buckets by label only (`finance-plan.ts:363-425`).
- Publish the filed-vs-planted acreage reconciliation per crop and field, plus the spot-check risk note, instead of only a single spot-check record block (`programs-desk.tsx:217-268`).
- Expose the notice and renewal deadline rows for crop leases with their ids so the header countdown and the `leaseDeadline` lookup can find them (`animals-desk.tsx:2510-2534`).
- Keep `redactSeeds`; acres, rent, share and notice fields must survive redaction.

## Accessibility

- Keyboard path: Land desk -> lease row (native button, `land-desk.tsx:286-299`) -> board -> verb -> dialog -> preview -> confirm; `useFocusTrap` restores focus to the invoking control (`hooks/use-focus-trap.ts:38-41`, used at `action-dialog.tsx:137`).
- Lease structure and status never rely on colour: badge word + icon + row pattern, following the existing alert-word pattern.
- Units everywhere with tabular figures: acres, $/acre, % share, bu, and dates written out ("notice by day 185"), not raw day numbers.
- The tenant map needs a table alternative listing each field and its lease; the board cannot be read otherwise by a screen reader.
- Reduced motion (`global.css:216`) must leave the notice countdown as text, and rent count-ups must land on the settled value.
- 8th-grade copy; add flex rent, installment, notice window and holdover to the glossary used by `glossary.ts:477-486`.

## Player mental model and learnability

- **Prerequisites:** land can be rented; rent is paid on a schedule; a lease has terms and an end; crops still cost inputs.
- **Likely misconception:** that a lease is only rent, and that leased land counts toward net worth like owned land. The board must show term, share and notice, and the NAV view must say "possession, not equity"; the recap is the correction.
- **First success:** planting and harvesting one leased field, then clearing the first rent installment.
- **Teaching order:** fixed lease -> first installment -> notice date -> plant/harvest -> flex or share settlement -> renewal or exit -> acreage report.
- **Safe practice:** practice mode; any lease can be previewed with all terms before signing; renewal is previewed; nothing terminates without a confirmation.

## Usability risks

- **The notice date is missed and the lease silently renews** - prevention: a notice countdown on the header and every lease row; recovery: a renewal card naming the new term and the next window.
- **Remaining rent is double-counted in NAV or forgotten as a liability** - prevention: one bucket labelled "remaining lease obligation" in the NAV breakdown; recovery: the recap reconciles it to paid installments.
- **Leased land is mistaken for owned equity** - prevention: the map hatch and the NAV label "leased possession - not owned"; recovery: the recap shows the split.
- **A crop-share settlement is assumed to match last year** - prevention: the sheet shows the period price and both shares as estimates before posting; recovery: the receipt reconciles to the shared price.
- **A disabled lease verb with no visible reason** - prevention: a row whose Settle is unavailable (no shared price yet) says why on the row, not in a tooltip; recovery: it links to the price source or the waiting period.

## Emotional experience and pacing

- **Before:** resolve - no land, but a plan and a lease list.
- **During:** the focused care of a renter: dates, shares, a field that must be planted while the window is open.
- **After:** satisfaction when rent clears and the harvest sells; quiet pride at keeping the acres.
- **Peak and ending:** a positive tenant margin after rent is the peak; renewing the first lease is the ending. Remove the feeling of being a second-class farmer: tenancy must read as a strategy with its own metrics, not a lesser ownership.

## Juice and feedback moments

- **Lease signed** (level 2): the lease row slides onto the board and the parcel draws with its field count; reduced motion: static row and map; sound: a pen scratch, opt-in.
- **Rent installment cleared** (level 2): the wall row folds away and the remaining-rent number ticks down to the settled value; reduced motion: final value; sound: a soft coin, opt-in.
- **Share settlement posted** (level 2): the two share columns meet at the posted receipt; reduced motion: final receipt; sound: none.
- **Renewal secured** (level 3): the row stamps "Renewed" and the notice countdown resets to the next term; reduced motion: static stamp; sound: one warm chime, opt-in.

## Open questions

- Should the tenant opening be a dedicated scenario, or a choice inside a normal farm start?
- How should the shared price for crop-share settlement be explained before the first settlement?
- Does the tenant persona need landlord characters at all, or are terms enough for the learning goal?
- Should owned acres = 0 be a hard lock, or a starting state the player may leave by buying land later?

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
- [ ] No raw lease, parcel or tool id appears on the Land desk; ids live only in a disclosure or hover title.

## Core dependencies (out of scope)

- Lease structures, rent formulas, term arithmetic, installments, notice and renewal dates, and field materialization are engine rules (`engine/lease-engine.ts:41-120`, `engine/leases.ts:21-30`); the UI displays them.
- Crop-share and flex settlement prices come from engine market state, not from the player or the UI.
- The Night order for rent, the NAV treatment of leased land, and acreage program keys and spot checks are engine authority.
- Any value the engine does not publish (for example a projected renewal rent) keeps an honest unavailable state instead of a UI estimate.
