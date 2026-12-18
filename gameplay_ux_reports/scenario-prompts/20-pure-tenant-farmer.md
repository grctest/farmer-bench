# Pure tenant farmer (lease-only, zero owned acres) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/20-pure-tenant-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk is a real lease workspace: it renders parcels with tenure, rent/acre and expiry, lease files with acres, rent, term end and notice days, an obligations panel, a lease-obligation deadline list and a guided renewal wizard (`src/_astro/src/components/game/land-desk.tsx:368-498`, `:636-681`, `:236-260`), and `lease-plan.ts` composes crop-share, notice and renewal lines with plain-language warnings (`src/_astro/src/game/lease-plan.ts:219-271`). What is missing is the *tenant frame*: there is no opening state that says owned acres = 0, no tenant NAV that labels leased possession as not owned, no rent payable wall, no share settlement sheet, no notice countdown on a header, and no acres checklist. A repo-wide read finds no UI string for "leased possession", "tenant NAV" or "owned acres" - a genuine absence, not a stale citation.

## What the prompt asks for

- A Land desk with a Tenancy header: leased acres, owned acres = 0, rent due, notice countdown and tenant NAV.
- A lease board with one row per lease: parcel, structure, basis, installments with dates, notice countdown, renewal status and a Settle/Notice/Renegotiate/End verb set.
- Lease terms compared across fixed, flex, crop-share and grazing, with which settle automatically and which need scheduling.
- Farming leased fields normally - no hidden owned-land assumption blocking planting, irrigation or harvest.
- Rent installments on the payable wall; crop-share settled with the shared price; flex rent labelled an estimate until trigger.
- Notice windows, renewal, renegotiation and clean exit with fields/parcels released consistently.
- Acreage reports matched to planted history, grants and program payments collected once.
- A season recap reconciling rent, inputs, labor, sales and tenant NAV, with leased land at possession value and a "not owned equity" note.
- In-dialog receipts for signing, clearing rent and settling a share, with a repeat action.
- Accessibility: keyboard path with focus trap/restore, pattern + icon + word, written-out units, map table alternative, reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the tenant frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tenancy header with owned = 0 and tenant NAV | no | no | no | No such strings exist in `src/_astro`; the Land desk header shows "Leased / owned" counts only (`land-desk.tsx:246-249`) and NAV is farm-level (`finance-plan.ts:359-478`). |
| Lease board with per-lease rows and verbs | partial | yes | partial | Lease files list acres, rent, term end, notice (`land-desk.tsx:454-498`); quick actions are generic buttons with tooltip reasons (`:656-681`). |
| Fixed / flex / crop-share / grazing comparison | partial | yes | partial | Crop-share and notice/renew are recognised in `lease-plan.ts:36-41`, `:246`; no side-by-side term comparison surface. |
| Plant, irrigate and harvest leased fields normally | partial | yes | partial | Crop and work-order actions target any field (`action-catalog.ts:163`, `:258`); no lease tag on the field card or map to confirm possession. |
| Rent installments on a payable wall | partial | partial | partial | Land deadlines list obligations (`land-desk.tsx:636-654`); finance calendar marks rent (`finance-plan.ts:698-718`), but rent is not a first-class wall row. |
| Crop-share settlement with shared price | no | partial | partial | `lease-plan.ts` names share but no sheet shows shared price or both shares before posting. |
| Flex rent labelled estimate until trigger | no | partial | partial | No flex-estimate state anywhere; action descriptions only. |
| Notice countdown and missed-window consequence | partial | yes | partial | Notice days on lease files (`land-desk.tsx:486-488`) and deadline warnings (`lease-plan.ts:261-271`); no header countdown or renewal card on miss. |
| Guided renewal / renegotiation / exit | partial | yes | partial | `LeaseRenewalWizard` is wired into the Land desk (`land-desk.tsx:255-258`); no renegotiate or terminate receipt stage. |
| Tenant map with lease pattern and table alternative | no | n/a | n/a | Farm map colours fields but has no lease fill/pattern or legend (`src/_astro/src/components/play/farm-map.tsx`). |
| Acres checklist / grants / program payments | partial | yes | partial | `file_acreage_report` action (`action-catalog.ts:1539`) and a Programs desk (`programs-desk.tsx`), but no linked acres checklist on the Land desk. |
| Season recap with tenant NAV | no | partial | partial | Season recap exists (`season-recap.ts`), but leased possession is never valued separately. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`) apply to lease tools via More tools. |
| Accessibility: focus trap, pattern legend, word labels | partial | partial | n/a | ActionDialog traps focus and restores on Escape (`action-dialog.tsx:264-285`); lease pattern has no legend because no pattern exists. |

## Gaps

- **No tenant opening state.** Nothing states owned acres = 0 or offers a lease-only start; the persona must be constructed manually from parcel tools.
- **No tenant NAV or "not owned" label.** The NAV reader classifies buckets by key (`finance-plan.ts:375-383`) and cannot distinguish leased possession from owned equity - the exact misconception the prompt wants corrected.
- **No rent payable wall.** Rent appears only as an obligation line or calendar marker (`land-desk.tsx:638-654`, `finance-plan.ts:698-718`), not alongside payroll/tax/loan with funding source.
- **No crop-share settlement sheet.** The shared price and both shares are never composed before posting.
- **No notice countdown/header.** Notice days are a badge on a lease row (`land-desk.tsx:486-488`) with no days-remaining logic at the top of the desk.
- **No acres checklist.** `file_acreage_report` is an isolated action (`action-catalog.ts:1539`), not linked to planted history for field-level mismatch display.
- **Raw ids as primary labels.** Parcel and lease ids are the buttons (`land-desk.tsx:408-415`, `:464-472`), violating "no raw id as a label".
- **Disabled reason invisible.** Land quick actions put `action.reason` in `title` only (`land-desk.tsx:665-668`), so a touch player cannot see why Settle is unavailable.
- **Map has no lease pattern.** No legend or table alternative tying fields to leases exists.
- **AI cockpit is generic.** Live output and cancel only (`AIScreen.tsx:633-645`); no lease/rent job view.

## Proposed UX

- **Tenancy header** on the Land desk: leased acres by structure, owned acres shown as 0, rent due with days, next notice window, remaining-rent liability and tenant NAV - all read from published slices, with "unavailable" where the engine does not publish a value.
- **Lease board:** one card per lease with parcel name and acres, structure word, rent/share basis, installment dates, a notice countdown in days, renewal status and a Settle/Give notice/Renegotiate/End verb row. Disabled verbs state why on the card face.
- **Tenant map:** existing farm map (`farm-map.tsx`) gains a lease pattern plus a text legend and a table alternative listing each field and its lease; field accessible names include the lease, matching the visible label.
- **Rent wall:** reuse the finance calendar markers (`finance-plan.ts:698-718`) as a table of rent installments with due date and funding source, beside payroll/tax/loan.
- **Share settlement sheet:** shared price, landlord share, tenant share, deduction lines and posted receipt; flex figures marked `state="estimate"` until the trigger (the shared `PreviewPanel` at `irrigation-pass-wizard.tsx:326-425` already supports this).
- **Acres checklist:** report status, spot-check note, grant applications and program payments with due dates, reusing Programs desk rows (`programs-desk.tsx:432-465`); a mismatch shows a field-level difference and correction path.
- **Season recap:** add a tenant section to `season-recap.ts` with rent by structure and leased possession at possession value, explicitly "not owned equity".
- **Receipts:** signing, clearing rent and settling share end on the shared receipt stage with "Take another lease" (`action-dialog.tsx:1129`); a missed notice window renders a renewal card with new term and next window.
- No new desk - all of this lives in the existing Land/Finance/Programs surfaces and the Home tray.

## Data and server needs

- Publish a typed tenancy slice: owned acres (0 for this scenario), leased acres by structure, remaining rent as a liability, notice deadlines with days, renewal status, shared price availability for crop-share and flex-trigger status.
- Publish installment-level rent rows with due day and funding source, and link them to the ledger (`finance-plan.ts:634-680` already reads co-op-equivalent records).
- Publish field→lease mapping for the map pattern and the table alternative; field identity stays a name with acres and lease, not a bare id.
- Publish acreage report vs planted-history differences field by field, plus grant/program payment status.
- Add a tenant NAV basis that values leased land as possession, separate from owned equity; if the engine does not publish it, the UI says "unavailable" rather than inventing a value.
- Keep RNG-seed redaction (`observation.ts:255-268`) while leaving lease, parcel and field identity visible.

## Accessibility

- Keyboard: Land desk → lease row → dialog → confirm, with focus trapped and restored (`action-dialog.tsx:264-285`).
- No colour-only structure/status: pattern, icon and word ("Crop-share", "Notice due").
- Units everywhere: acres, $/acre, % share, bushels, dates written out.
- Tenant map has a table alternative; each field's accessible name includes its lease.
- Reduced motion turns off map and count-up effects; rent and NAV values appear final.
- 8th-grade copy; add handbook entries for crop-share, flex, installment and notice window.
- 360 px: one card per lease, verb row wrapping under the parcel name, no horizontal scroll, 44 px verbs, axe-clean on the Land desk and with a lease dialog open.

## Player mental model and learnability

- **Prerequisites:** land can be rented, rent is paid on a schedule, a lease has terms and an end, crops still cost inputs.
- **Likely misconception:** leased land counts toward net worth like owned land, and a lease is only rent. The board must show term, share and notice; the tenant recap must label possession separately.
- **First success:** planting and harvesting a leased field, then clearing the first rent installment and reading the receipt.
- **Teaching order:** fixed lease → rent installment → notice date → plant/harvest → flex or share settlement → renewal/exit → acreage report.
- **Safe practice:** practice mode; a lease previews all terms before signing; renewal previews; nothing terminates without confirm.

## Usability risks

- **Notice missed and lease silently renews** - prevention: countdown on row and header; recovery: renewal card with next window and renegotiation.
- **Remaining rent double-counted or forgotten** - prevention: one liability bucket labelled "remaining lease obligation"; recovery: recap reconciles to paid installments.
- **Leased land mistaken for owned equity** - prevention: map pattern and NAV label "leased possession - not owned"; recovery: tenant recap.
- **Share settlement assumed to match last year** - prevention: sheet shows period price and both shares as estimates before posting; recovery: receipt reconciles.
- **Disabled lease verb with invisible reason** - prevention: row says "No shared price yet - next price report day X" on its face, not in a tooltip (`land-desk.tsx:665-668` is the current anti-pattern); recovery: link to price source.
- **Trust risk - flex rent read as settled** - prevention: mark `state="estimate"` until trigger; recovery: settlement receipt restates it.
- **Dialog traps focus** - prevention: Escape closes with a discard guard and focus returns to the lease row (`action-dialog.tsx:264-271`); recovery: draft preserved.

## Emotional experience and pacing

- **Before:** resolve - no land, but a plan and a lease list.
- **During:** focused care of a renter: dates, shares, a field that must be planted while the window is open.
- **After:** satisfaction when rent clears and the harvest sells; quiet pride of a tenant who kept their acres.
- **Peak and ending:** season recap showing a positive tenant margin after rent; renewal of the first lease is the ending. Remove the feeling of being a second-class farmer - tenancy is a strategy with its own metrics.

## Juice and feedback moments

- **Lease signed** (level 2): row slides onto the board and parcel draws with field count; reduced motion: static; sound: pen scratch, opt-in.
- **Rent installment cleared** (level 2): wall row folds away and remaining rent ticks to settled value; reduced motion: final value; sound: soft coin, opt-in.
- **Share settlement posted** (level 2): two share columns meet at the receipt; reduced motion: final receipt; sound: none.
- **Renewal secured** (level 3): row stamps "Renewed", countdown resets; reduced motion: static stamp; sound: warm chime, opt-in.

## Open questions

- Is the tenant opening a dedicated scenario or a choice inside a normal farm start? The current dashboard offers neither explicitly.
- How should the crop-share period price be explained before the first settlement, given `lease-plan.ts` names share but shows no price source?
- Does the tenant persona need landlord characters, or are terms and deadlines enough for the learning goal?

## Acceptance criteria

- [ ] No JSON/tool names or raw lease/parcel ids on player surfaces; ids only in disclosures.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] A zero-owned-acre run is possible from the opening and the desk states owned acres as zero.
- [ ] Leased parcels materialize plantable fields and every field shows its lease.
- [ ] Rent installments appear with dates and match the ledger.
- [ ] Crop-share sheet shows shared price and both shares before posting.
- [ ] Notice windows show days remaining; a missed window renders a renewal card.
- [ ] Remaining rent is a visible liability and leased land is never valued as owned.
- [ ] Termination releases fields and parcel consistently.
- [ ] An acreage mismatch is shown field by field with a correction path.
- [ ] All tenancy numbers bounded, unit-labelled and prefilled from published terms where safe.
- [ ] Forms show remaining rent and cash before → after and end in a receipt with repeat.
- [ ] Land desk axe-clean, no horizontal overflow at 360 px, Escape returns focus to the lease row.
- [ ] A test names a missed notice window producing a renewal card, not a silent row change.

## Core dependencies (out of scope)

- Lease structures, rent formulas, term arithmetic, installments, notice/renewal dates, field materialization, crop-share and flex prices, Night rent order, NAV treatment of leased land, acreage program keys and spot checks are engine, catalog and scoring authority (`src/farmbench/...`). The UI displays published values and receipts only.
- Typing a tenancy slice and adding a tenant NAV basis are server projection needs (`protocol.ts:2735-2839`), listed above; they are not requests to change engine rules.
