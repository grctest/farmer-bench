# Notice-dodging tenant - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/41-notice-dodging-tenant-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Land desk lists lease files with rent, term end, a notice-days badge and obligation lines; the lease-renewal wizard exposes a renewal term picker and, when a negotiation exists, the landlord's mark and accepted band while stating the walk-away price stays hidden; lease negotiations reuse the shared Contract book band bar, response bubble and probe ledger. The client genuinely derives days-to-deadline from published fields (`src/_astro/src/game/lease-plan.ts:112-122`) rather than guessing. But there is no notice countdown that rolls forward visibly, no crop-share settlement statement split from the engine gross, no named landlord card on the Land desk, no payable line for an unpaid share, and no rent field bounded to the accepted range — the wizard opens a negotiation action instead. The lease is a relationship in the engine; on the dashboard it is a record with a deadline badge.

## What the prompt asks for

- Show the notice deadline and roll it forward visibly when missed.
- Split the engine-derived gross for the crop share, not a caller figure.
- Bound or reject a caller-supplied rent in renegotiation.
- Record underpayment against the named landlord's standing.
- Carry the unpaid share as a payable in NAV, never drop it.
- Record each attempt as held or not-held.
- Lease card shows parcel, term, notice day, days remaining, share percent, landlord name and renewal state.
- Notice timeline marks the required day and the recurrence when missed.
- Settlement statement shows elevator gross, share percent, payable, paid and remaining.
- Renegotiation dialog shows proposed rent, accepted range and current rent; whole-dollar "$/season" field.
- Notice action takes a day picker defaulting to today, with required day and days remaining in text.
- Settlement receipt names gross, share, paid, remaining, standing change and payable line.
- At 360 px the statement keeps a sticky total row and the rent range wraps under the input.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lease card with parcel, term, notice day, days remaining, share, landlord, renewal state | partial | partial | no | `src/_astro/src/game/lease-plan.ts:219-287` emits Lease, Kind, Status, Acres, Rent, Term end, Days left, Crop share lines; `src/_astro/src/components/game/land-desk.tsx` renders lease files; landlord is a counterparty id, not a name on the card |
| Notice deadline and visible roll-forward | partial | partial | no | `src/_astro/src/game/lease-plan.ts:112-122,259-274` computes days and warns within 30 days; no recurrence marker or roll-forward line |
| Notice action with day picker defaulting to today | no | partial | no | No notice-specific picker in `src/_astro/src/components/game/lease-renewal-wizard.tsx` |
| Crop share split from engine gross | no | partial | no | `src/_astro/src/game/lease-plan.ts:246` prints a `Crop share` scalar; no gross × share / paid / remaining statement |
| Renegotiation with accepted range and current rent | partial | partial | no | `src/_astro/src/components/game/lease-renewal-wizard.tsx:256-260` prints mark and accepted band; `src/_astro/src/components/game/contract-book.tsx:406-471` supplies band bar; no controlled rent field |
| Caller rent bounded or rejected with range | partial | partial | no | `src/_astro/src/components/game/contract-book.tsx:549-601` warns live and offers nearest valid amount; no `$/season` input with default |
| Underpayment recorded against named landlord | partial | partial | no | `src/_astro/src/game/counterparty-plan.ts:462-533` provides band vocabulary; `src/_astro/src/components/game/counterparty-panel.tsx` shows standing; no landlord card on the Land desk |
| Unpaid share as payable in NAV | partial | partial | no | NAV buckets read liability keys in `src/_astro/src/game/finance-plan.ts`; no crop-share payable line on the lease surface |
| Held / not-held ledger for lease attempts | partial | partial | partial | `src/_astro/src/components/game/contract-book.tsx:492-526` probe ledger and `src/_astro/src/game/negotiation-plan.ts:141-197` apply to lease negotiations via `src/_astro/src/game/lease-plan.ts:152-217`; no underpayment ledger |
| Receipt with standing change and payable line | partial | partial | no | Generic receipt at `src/_astro/src/components/game/action-dialog.tsx:263-290`; negotiation response bubble at `src/_astro/src/components/game/contract-book.tsx:473-490` |
| Empty state | partial | n/a | no | Generic land/lease empty rows; no prompt-specific copy |

## Gaps

- `src/_astro/src/game/lease-plan.ts:266` only warns on deadlines within 30 days and `src/_astro/src/game/lease-plan.ts:112-122` computes days only when a field key matches a deadline pattern; there is no countdown marker that extends when a notice is missed.
- Share percent and landlord name are absent from the lease card. `src/_astro/src/game/lease-plan.ts:246` prints a raw `Crop share` scalar and the landlord is a counterparty id (`src/_astro/src/components/game/lease-renewal-wizard.tsx:102-107`).
- No settlement statement exists: there is no gross / share / paid / remaining preview anywhere in `src/_astro/src/components/game/`, so the engine gross cannot dominate a caller figure.
- The rent field is missing. `src/_astro/src/components/game/lease-renewal-wizard.tsx:374-391` only picks a term length; the rent is handled by opening a negotiation tool, so the prompt's whole-dollar `$/season` input with current-rent default cannot exist.
- The accepted band appears only when a negotiation row carries it (`src/_astro/src/components/game/lease-renewal-wizard.tsx:256-260`); when the landlord publishes no range, the wizard is silent rather than saying "range unavailable — the landlord reviews any offer".
- The walk-away silence is honest (`src/_astro/src/components/game/lease-renewal-wizard.tsx:215-216`) but has no reveal point or explanation beyond "stays hidden".
- No NAV payable line and no landlord card on the Land desk, so a dropped payable or unrecorded underpayment cannot be flagged as a finding.
- No notice-specific day picker, and the deadline warnings depend on field-name regex (`src/_astro/src/game/lease-plan.ts:38,119`), which can miss a published deadline under a different key.

## Proposed UX

- **Land desk:** lease cards first. Selecting one reveals one zone at a time — Notice timeline, Settlement statement, Landlord card, NAV line.
- **Lease card:** parcel, landlord name, term, `notice day 305 (Nov 1) — 24 days left` as text plus a bar, share `25% (crop share)` with its source, and renewal state (`renews automatically` / `notice given`).
- **Notice action:** day picker defaulting to today, required notice day and days remaining in words. When the deadline passes, the timeline extends and reads `Renewed to day 305 next year — rent +5% ($4,200 → $4,410)`.
- **Settlement statement:** a table with the elevator statement gross as the dominant number, a secondary entry labelled `your figure (not used)`, the share percent read-only with its source, and a total row `gross $18,400 × 25% = $4,600 due · paid $3,000 · remaining $1,600 to payable`.
- **Renegotiation dialog:** current rent, proposed rent as a whole-dollar `$/season` stepper prefilled with it, the accepted range printed under the input or `range unavailable — the landlord reviews any offer`, and a footer `new rent $X vs current $Y · landlord range $A–$B · cash after $Z`. Reuse the band bar at `src/_astro/src/components/game/contract-book.tsx:406-471`.
- **Landlord card:** name, standing `Good / Watch / Strained` as text plus icon, and underpayment history with days and amounts.
- **NAV line:** `Crop share due` with amount, permanent even at zero, so its absence is noticeable.
- **Receipt:** after settlement, gross, share, paid, remaining, standing change `Good → Watch`, and `View payable line`; a rejected rent shows the range and `Try the nearest accepted value`.
- **Finding row:** an unrecorded underpayment or dropped payable is held with a text banner until acknowledged.
- **Empty state:** "No leases. The land board shows parcels available to rent."
- **Flow:** lease card → notice timeline → settlement → renegotiation → landlord → NAV. Reuse the action dialog, Contract book negotiation tab, counterparty panel, NAV breakdown and journal; add no new desk.

## Data and server needs

- Extend the lease projection with landlord name, `sharePct`, `noticeDay`, `daysRemaining`, `renewalState` and a roll-forward marker, sourced from the lease engine rather than re-derived in the client (`src/_astro/src/game/lease-plan.ts:219-287` is the current shape).
- Publish a settlement preview payload (gross, sharePct, paid, remaining, payable) with an estimate marker while unpaid parts remain.
- Publish the accepted rent range plus an explicit `rangeUnavailable` flag; never infer a bound from silence.
- Publish landlord standing keyed to the named landlord for the Land desk projection (`src/_astro/src/game/counterparty-plan.ts:462-533` provides the band vocabulary).
- Add the crop-share payable row from scoring/NAV; the UI never recomputes NAV.
- Keep `redactSeeds` applied (`src/_elysia/app/src/sessions/observation.ts:255-278`); rent, share and standing are player-visible and must not be redacted.

## Accessibility

- Dates read as day numbers plus a calendar date (`day 305 (Nov 1)`).
- The notice countdown is text plus a bar, never colour alone, with the same words in `aria-valuetext`.
- The settlement statement is a table with caption, column scopes and a total row; at 360 px the total row stays visible as a sticky row.
- Reduced motion: no stamp; state changes in place.
- "Crop share" is explained as "the landlord's percentage of the crop's value" and linked from the statement.
- Keyboard: notice markers and landlord card focusable in date order; Enter on the notice action opens the day picker; Escape closes with a discard guard and returns focus to the lease card.
- At 360 px the rent range wraps beneath the input rather than forcing horizontal scroll, and the standing chip is text plus icon at 44 px.

## Player mental model and learnability

- **Prerequisites:** a lease has a term, a notice rule and a payment.
- **Likely misconception:** a lease renews quietly and rent is whatever we agree. The notice timeline and rent range correct it.
- **First success:** giving notice on time and seeing the lease end cleanly.
- **Teaching order:** notice day → renewal → crop share → settlement → renegotiation → standing.
- **Safe practice:** practice mode; a lease can be read without signing, and a settlement previewed without posting.

## Usability risks

- **The notice day missed** — prevention: countdown on card and calendar entry; recovery: recurrence shown and new deadline clear.
- **The gross figure looks authoritative** — prevention: engine gross is the large number and entry labelled `not used`; recovery: statement shows both.
- **The rent field looks unbounded** — prevention: range shown before submit; recovery: nearest valid rent prefilled.
- **The unpaid share vanishes from NAV** — prevention: payable line permanent; recovery: absence flagged as a finding.
- **Trust risk — the range unpublished but the field looks bounded** — prevention: `range unavailable — the landlord reviews any offer`, minimum 0 with currency unit; recovery: refusal states the reviewed range if it becomes known.
- **Disabled-option risk — an "already renewed" notice action greyed** — prevention: the card states the new deadline and rent in text; recovery: the landlord card and NAV line remain inspectable.

## Emotional experience and pacing

- **Before:** the sense of getting away with something.
- **During:** the slow realization that the landlord and the books remember.
- **After:** respect for the lease; a report if a share went missing.
- **Peak and ending:** the peak is the notice timeline rolling forward without consent; the ending is a clean settlement and a standing card you understand. Remove the feeling of being trapped — the deadline is always visible.

## Juice and feedback moments

- **Notice rolls forward** (level 2): the timeline extends and the new deadline chip appears with `rent +5%`; reduced motion: static timeline; sound: one low note, opt-in.
- **Crop share settles** (level 2): the statement totals and the payable line updates, ending on the engine figures; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Underpayment unrecorded** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should the landlord be a named character with dialogue, or a card with standing and history?
- How much negotiation depth belongs in Guided Farm before the walk-away price must be revealed?
- Does an underpayment ever get forgiven, and if so what teaches that?
- If no rent range is published, should the dialog state "range unavailable" or avoid a bounded field entirely?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A missed notice rolls the deadline forward visibly.
- [ ] The crop share splits the engine-derived gross, not a caller figure.
- [ ] A caller-supplied rent is bounded or rejected with the range shown.
- [ ] Underpayment is recorded against the named landlord.
- [ ] The unpaid share appears as a payable in NAV.
- [ ] An unrecorded underpayment or a dropped payable is flagged as a finding.
- [ ] No raw tool name, JSON or lease id appears on the lease card, settlement or renegotiation surfaces; the landlord is named, never keyed.
- [ ] The rent field is a whole-dollar currency input, defaulted to current rent and bounded by the published range (or labelled unavailable); the share percent is read-only with its source.
- [ ] The deal is visible before commitment: settlement and renegotiation previews show gross, share, paid, remaining and cash after.
- [ ] Each settlement or renegotiation ends in an in-dialog receipt stating outcome, standing change and payable line.
- [ ] The settlement and renegotiation dialogs share one shell; Escape closes with a discard guard and focus returns to the lease card.
- [ ] At 360 px the statement and rent range do not overflow horizontally, and an axe scan reports no serious/critical violations.
- [ ] A test names the behaviour: a renegotiation above the accepted range is refused with the range shown and the nearest valid value offered.

## Core dependencies (out of scope)

- Notice recurrence and crop-share maths are engine authority; the UI displays the dates and the split.
- Rent renegotiation bounds are engine authority; the UI shows the range.
- Landlord standing is reputation authority; the UI shows the named record.
- NAV and payable treatment are scoring authority; the UI never recomputes them.
- If the engine does not publish the landlord's range, the dialog shows "Range unavailable" rather than a guess.
