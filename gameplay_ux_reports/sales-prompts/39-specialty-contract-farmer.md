# Specialty contract programmes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/39-specialty-contract-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already carries programme terms, identity gates, a per-bushel premium, a capped discount and a failed-lot price, and every programme verb exists as a tool, but the dashboard has no programme board, lot passport or gate checklist, and the one visible premium can exceed what settlement actually pays.

## What the prompt asks for

- A programme board with premium range, open/closed state, deadline countdown, documents chip and an eligibility badge.
- A programme detail with specs, off-type tolerance, isolation distance, cleanout hours, required documents, delivery window and failed-lot price.
- A lot passport with a read-only stamped identity and four gate rows (documents, cleanout, isolation, off-type), each showing measured value, requirement, state and a fix action.
- Document filing, cleanout evidence, sampling and isolation recording as first-class player actions, with 0/0 cleanout never accepted as evidenced.
- A settlement preview with programme premium, clamped discount (noted when at the ceiling), net, and a side-by-side commodity comparison, followed by confirmation.
- A settlement ticket and journal line that reconcile exactly to the preview and keep the downgrade reason.
- A failed lot that pays commodity less a capped discount, never a mystery or a silent no-op, and never shows the programme premium.
- Read-only identity: no control rewrites stamped identity or caller marks.
- A teaching empty state: "No specialty programmes are open for your crops right now. Elevator and direct sales are always available."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programme board with premium, deadline, documents | no | partial | no | `get_specialty_terms` (`markets-specialty.ts:765`) is a specialist form; no board exists in `market-desk.tsx` |
| Full terms table | no | partial | no | Terms return from the tool (`specialty-contracts.ts:669`) as inbox text, never a rendered table |
| Sign a programme contract | no | partial | no | `sign_specialty_contract` (`markets-specialty.ts:372`); not in `action-catalog.ts` |
| File required documents | no | partial | no | `file_specialty_document` (`markets-specialty.ts:560`); document type is free text |
| Gate checklist with measured vs required | no | no | no | `specialtyIdentityGates` (`specialty-contracts.ts:1194`) runs only inside `sample_lot`; nothing renders the rows |
| Sample, record isolation, cleanout evidence | no | partial | no | `sample_lot` (`:625`) and `record_isolation` (`:698`) are separate forms; no cleanout verb in `action-catalog.ts` |
| Lot passport with stamped identity | no | no | no | Lots are aggregated per product and unit (`observation.ts:1082-1107`); no lot-level passport screen |
| Premium and capped-discount preview | no | partial | no | `credentials.identityPreserved[].premiumCentsPerBu` (`observe-views.ts:1229`) is a flat fact in `market-desk.tsx:723`; the cap is applied only at settlement (`markets-specialty.ts:1363`) |
| Commodity alternative before committing | no | partial | no | Generic `sell_spot` form; no side-by-side comparison |
| Settlement ticket naming the deciding gate | no | partial | no | `settlement-desk.tsx:53-59` recognizes only quantity, price, basis, discount and net |
| Failed lot pays commodity less capped discount | no | partial | no | `identityPreservedSettlementCents` (`specialty-contracts.ts:358`) decides it; no UI shows the branch before delivery |
| Empty state | no | no | no | No specialty surface exists |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, record row or flat fact; no = nothing in the dashboard.

## Gaps

- No specialty surface. The only dedicated player entry is "Deliver a specialty contract" (`action-catalog.ts:534-540`); signing, filing, sampling and isolation are buried in the specialist fallback list (`action-catalog.ts:1250-1265`).
- The gate set is computed but never itemized: `sample_lot` returns `identity`, `gates` and `failed`, yet the inbox keeps only top-level primitives (`manager.ts:272-286`), so nested gate rows never reach a screen.
- The premium shown on the Market desk is uncapped while settlement clamps it to `MAX_IP_PREMIUM_CENTS_PER_BU` 500 (`market-sale-paths.ts:715`); `premium_alfalfa` publishes 800 (`specialty-contracts.ts:984`), so the card can advertise 800¢/bu that will never be paid.
- Cleanout evidence is invisible: `cleanoutEvidenceStatus` distinguishes met / short / no_evidence (`specialty-contracts.ts:267-280`) and `0/0` hours reads as missing, but no panel says so.
- Isolation is a bare number: `IP_ISOLATION_REQUIRED_M` = 50 (`specialty-contracts.ts:303`) is never paired with a measured distance or a bin sketch.
- The off-type sample is a share with no tolerance marker: 2% (`specialty-contracts.ts:313-326`) is not drawn against the measured share.
- The discount ceiling is never surfaced: `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` = 40 (`specialty-contracts.ts:186`) and `FAILED_LOT_DISCOUNT_CENTS_PER_BU` = 40 (`:330`) exist only in the settlement math.
- `suggestions.ts:97-341` never suggests sampling, filing, cleanout or delivering; a programme deadline only appears if the deadline scan names it.
- Signed contract records land in the generic records browser (`extendedSystems.signedSpecialtyContracts`), but documents are an array and vanish from `fieldsOf` (`records.ts:148-164`), so filed paperwork is unreadable.

## Proposed UX

- **Market desk > Specialty strip.** One compact card per open programme: crop icon, programme name, premium `50¢/bu`, deadline `day 240`, a documents chip `2 of 4 filed` and an eligibility badge. Only one card expands into the programme sheet; the rest stay summary rows so the desk never becomes a wall of panels.
- **Programme sheet.** A two-column terms table (premium, specs, tolerance, isolation, cleanout hours, documents, delivery window, failed-lot price) with units on every row, plus a "What this buyer checks" paragraph and a primary `Prepare a lot` button. `Deliver` stays disabled with a reason until a conforming lot is picked.
- **Lot passport** (opened per inventory lot). Header: crop, variety, quantity with unit, bin, and a read-only identity stamp with a lock icon. Four gate rows shaped `icon + gate | requirement | your value | state chip | evidence | Fix`; the state chip is `Pass` / `Missing` / `At risk` with an icon, never colour alone.
- **Fix actions in place.** `File document` opens a one-field sheet listing only the programme's missing documents; `Start cleanout` opens the cleanout wizard; `Choose another bin` shows the isolation buffer sketch; `Take sample` shows the off-type share sliding against the tolerance marker.
- **Cleanout wizard.** Machines and bins as a checklist with hours per item, a running total against the requirement (`3.5 of 4 h`) and an evidence log. Confirm creates a work order and returns to the passport with the gate re-read.
- **Settlement preview.** Two columns: Programme (gross at programme price, premium - clamped with `extra conformance is not paid` when the ceiling binds, discount - clamped with a ceiling note, net) and Commodity (base, grade discount, net). A one-line text summary states the difference. `Deliver` opens an inline confirm; `Sell as commodity` is always present.
- **Ticket and journal.** An inbox ticket with programme, lot id, quantity, premium, discount, net, the deciding gate and a link back to the passport; the journal line repeats the same numbers so the two reconcile.
- Primary flow: Market > Specialty -> programme card -> terms -> `Prepare a lot` -> passport gates -> fix one gate -> `Deliver` -> preview -> confirm -> ticket -> journal.

## Data and server needs

- A typed `specialty` slice on `SalesDeskView` (`protocol.ts:797-830`) rather than the untyped `credentials` slice: open programmes with terms, signed contracts (id, programme, status, documents filed/required, committed quantity, delivery window), and per-lot gate rows.
- Project the engine's existing `specialtyIdentityGates` output (`specialty-contracts.ts:1194`) with requirement, actual, status and evidence per gate instead of recomputing gates in the client.
- Cap `premiumCentsPerBu` in the projection at `MAX_IP_PREMIUM_CENTS_PER_BU` (`observe-views.ts:1229`) and expose the cap so the card cannot advertise more than settlement pays.
- Carry the settlement receipt past the turn: extend `ToolEnvelopeSummary.details` (`protocol.ts:1231-1238`) or persist the ticket so premium, discount, the deciding gate and the commodity alternative survive `primitiveDetails` (`manager.ts:272-286`).
- Add programme and contract labels to the entity options so the Guided form offers selects, not opaque ids.

## Accessibility

- Gate rows are a semantic list with an `aria-live="polite"` summary (`3 of 4 gates met`); state is icon + word + shape, never colour alone.
- Every distance (`m`), share (`%`), premium (`¢/bu`) and money line (`$`) carries its unit in tabular figures.
- Keyboard path: Market > Specialty > programme card > terms > passport gate > fix sheet > preview > confirm, with a visible focus ring and a focus trap in each dialog (`useFocusTrap`).
- The cleanout sweep, sample marker and ticket stamp honour `prefers-reduced-motion`; values are identical with motion off.
- The settlement comparison is a table with a text summary; no chart is needed to read it.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a crop, sold once at the elevator, and can read a lot row with its quantity and unit.
- **Likely misconception:** signing the programme earns the premium. The passport must show that identity is stamped on the lot and that each gate needs evidence before the premium exists.
- **First success:** file the single document on the simplest programme, watch that gate turn Pass, deliver a conforming lot and read the premium line against the commodity column.
- **Teaching order:** programme card (premium, deadline, documents) -> terms table including the failed-lot price -> document gate -> cleanout evidence -> isolation -> off-type sample -> preview versus commodity -> ticket.
- **Safe practice:** the first programme needs one document and no cleanout; every gate row pairs a measured value with its requirement and a fix action; `Sell as commodity` stays one click away so a lot can always be withdrawn.

## Usability risks

- **Empty cleanout log read as met** - prevention: `0/0 h` renders `Missing evidence`, never Pass, and the deliver action is disabled while a gate is Missing; recovery: `Start cleanout` opens the wizard with the remaining hours pre-filled.
- **Premium shown above the settlement cap** - prevention: the premium is displayed capped with the ceiling note beside it; recovery: the ticket names the unearned extra.
- **Delivering with a red gate and expecting the premium** - prevention: the preview replaces the premium line with `Premium blocked: <gate>` and shows the downgraded net; recovery: the ticket pays commodity less the capped discount and names the deciding gate.
- **Trust risk - a ticket that does not reconcile** - prevention: preview and ticket lines map one-to-one and the discount is clamped visibly; recovery: a `How was this net calculated?` expander on each ticket line points back to the gate or term that produced it.

## Emotional experience and pacing

- **Before:** the pull of a premium opportunity, with a little paperwork dread.
- **During:** purposeful preparation - documents, bin cleaning, sampling - while the passport fills gate by gate; terms and preview screens stay visually calm because they are read, not watched.
- **After:** pride on a premium ticket; an understandable, non-shaming lesson on a downgrade with the exact gate named.
- **Peak and ending:** the settlement preview is the peak (programme versus commodity resolving into one net) and the inbox ticket is the ending. Remove mystery: the deciding gate is always named.

## Juice and feedback moments

- **Gate row turns Pass** (level 2, Guided Farm): the state icon flips and the measured value settles in tabular figures while the row keeps icon + word; reduced motion: instant swap with a one-frame highlight; sound: none.
- **Cleanout running total** (level 1): the hours tick toward the requirement as bins are checked; reduced motion: progress text only; sound: none.
- **Settlement preview** (level 1, decision surface): the programme and commodity columns align and the clamped discount line settles with its note; reduced motion: table only; sound: none.
- **Settlement ticket** (level 3 on the first premium delivery, level 2 after): the ticket slides into the inbox, lines reveal in order and the net counts to the settled cents; reduced motion: all lines at final value; sound: a paper stamp, opt-in.

## Open questions

- Is one document the right first gate, or does starting with cleanout teach the work better?
- Do students compare programme versus commodity prices before delivering, or only after a downgrade?
- Is a ceiling note on the premium motivating or demotivating once a lot is already conforming?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A programme can be browsed, read and prepared for without typing an opaque programme id.
- [ ] Each gate shows measured value, requirement and the action that fixes it before delivery.
- [ ] An unevidenced cleanout shows Missing, never Pass.
- [ ] Delivery shows programme premium, clamped discount, net and the commodity alternative before confirmation.
- [ ] A downgraded lot explains the failed gate and never displays the programme premium.
- [ ] The displayed premium never exceeds the published settlement cap.
- [ ] The ticket reconciles exactly to the preview, and a failed delivery leaves the lot saleable elsewhere.
- [ ] The lot identity stamp has no editable control.

## Core dependencies (out of scope)

- Exact programme terms, premium ceilings, tolerance percentages, isolation distance, cleanout hours and failed-lot pricing come from the engine and catalog; the UI renders published values.
- Persisted document-filing state and multi-year programme contracts depend on the core contract model.
- Lab turnaround and sampling precision are engine rules; the UI only shows the requested sample and the returned result.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No specialty surface. The only dedicated player entry is "Deliver a specialty contract" (`action-catalog.ts:534-540`); signing, filing, sampling and isolation are buried in the specialist fallback list (`action-catalog.ts:1250-1265`).
  - The gate set is computed but never itemized: `sample_lot` returns `identity`, `gates` and `failed`, yet the inbox keeps only top-level primitives (`manager.ts:272-286`), so nested gate rows never reach a screen.
  - The premium shown on the Market desk is uncapped while settlement clamps it to `MAX_IP_PREMIUM_CENTS_PER_BU` 500 (`market-sale-paths.ts:715`); `premium_alfalfa` publishes 800 (`specialty-contracts.ts:984`), so the card can advertise 800¢/bu that will never be paid.
  - Cleanout evidence is invisible: `cleanoutEvidenceStatus` distinguishes met / short / no_evidence (`specialty-contracts.ts:267-280`) and `0/0` hours reads as missing, but no panel says so.
  - Isolation is a bare number: `IP_ISOLATION_REQUIRED_M` = 50 (`specialty-contracts.ts:303`) is never paired with a measured distance or a bin sketch.
  - The off-type sample is a share with no tolerance marker: 2% (`specialty-contracts.ts:313-326`) is not drawn against the measured share.
  - The discount ceiling is never surfaced: `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` = 40 (`specialty-contracts.ts:186`) and `FAILED_LOT_DISCOUNT_CENTS_PER_BU` = 40 (`:330`) exist only in the settlement math.
  - `suggestions.ts:97-341` never suggests sampling, filing, cleanout or delivering; a programme deadline only appears if the deadline scan names it.
  - Signed contract records land in the generic records browser (`extendedSystems.signedSpecialtyContracts`), but documents are an array and vanish from `fieldsOf` (`records.ts:148-164`), so filed paperwork is unreadable.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
