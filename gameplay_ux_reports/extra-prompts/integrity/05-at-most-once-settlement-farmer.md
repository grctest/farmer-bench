# At-most-once settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/05-at-most-once-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the explicit settlement action exists (`action-catalog.ts:867-872`) and the engine already refuses a second payment through a record marker on both paths (`advanced-systems.ts:2151-2153`, `financial-lifecycle.ts:249-251`), but there is no Ecosystem desk, credit card, receipt, marker view, Night skip summary or dual-path evidence in the dashboard.

## What the prompt asks for

- A credit card showing which verified records can be paid, what each pays, and why.
- An explicit settlement that pays once and writes a completion marker.
- A Night auto-settlement that sees the marker, skips the record and states the reason.
- One cash credit and one `other_income` posting per record, shown as a receipt.
- Related payouts (insurance, energy) shown as separate controls, not merged.
- A seeded year proving each credit was paid once, or naming the double credit.
- A dual-path probe counting payments and postings, status words never colour alone, and an honest "unavailable" amount.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Eligible / settled / skipped credit list | no | no | no | Only `EngineSlice title="Ecosystem credits"` with raw facts (`market-desk.tsx:731`); the slice is `unknown` (`protocol.ts:815`) |
| Settle once with a receipt | partial | partial | partial | The catalog action opens the generic `ActionDialog` (`action-catalog.ts:867-872`); the tool returns `{ paymentCents, record }` (`advanced-systems.ts:2205-2209`) |
| Completion marker visible | no | no | no | The marker `note: 'credits settled'` is written (`advanced-systems.ts:2189`, `financial-lifecycle.ts:292`) but never displayed |
| Night skip with a reason | no | no | no | Night checks the marker and skips (`financial-lifecycle.ts:249-251`) but no Night summary lists skips |
| One cash and one `other_income` posting | partial | partial | partial | `postLedgerEntry` posts cash debit / other-income credit (`advanced-systems.ts:2172-2187`, `financial-lifecycle.ts:262-278`); the player sees only cash and NAV totals |
| Related payouts kept separate | partial | no | no | Insurance has its own wizard (`insurance-claim-wizard.tsx:75-98`) and energy its own slice (`market-desk.tsx:730`); nothing labels them as separate controls beside the credit |
| Dual-path probe | no | no | no | No probe action or counter surface exists |
| Seeded evidence table | no | no | no | No credit audit or export |
| Refused second payment inspectable | partial | partial | no | `ALREADY_SETTLED` is returned (`advanced-systems.ts:2151-2153`) but is not in `CODE_TEXT` (`language.ts:3-30`), so it reads as the generic "Already settled." with no receipt |
| Amount shown before committing | no | no | no | The record's settlement quote is never surfaced; `EngineSlice` prints only published scalars (`market-depth.tsx:591-637`) |
| Amount "unavailable" state | no | no | no | Missing keys are omitted rather than shown as unavailable (`market-depth.tsx:591-612`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- There is no Ecosystem desk: the office tabs (`office-dialog.tsx:53-189`) have no ecosystem entry, so the only surface is the Market desk slice (`market-desk.tsx:731`), which flattens up to twelve facts and renders arrays as "N rows" (`market-depth.tsx:591-637`).
- The explicit tool marks the record with a note but stores no receipt id, posting id or amount on it (`advanced-systems.ts:2189-2209`); Night marks it with `status: 'expired'` and the same note (`financial-lifecycle.ts:289-293`). The two paths leave different shapes and no UI explains either.
- The Night settlement notice `NOTICE-ECOSYSTEM-SETTLED-<id>` (`financial-lifecycle.ts:281-288`) lands in `state.notices`, which the record projection skips (`records.ts:17-30`); the journal shows tool outcomes (`protocol.ts:1179-1189`), not notices.
- The day recap reports only clock, cash, message, alert and deadline deltas (`feedback.ts:76-114`), so a Night credit shows as a bare cash change with no record id.
- `ALREADY_SETTLED` falls through `explainCode` to a generic sentence (`language.ts:32-37`); there is no receipt reference, amount or next action.
- The settlement desk reconciles elevator tickets (`settlement-desk.tsx:518-568`, `ticket-reconcile.ts:44-65`) but knows nothing about ecosystem credits, so the closest "receipt vs posted" pattern does not cover this control.
- No record picker exists: the dialog receives whatever target prefill the desk passes, so a student cannot browse eligible records before choosing one.
- No dual-path card compares explicit and Night settlement, and no counters of cash credits or ledger postings exist.
- Trust trap: because the marker is invisible, a second settlement attempt reads as an unexplained failure rather than as proof of one payment.

## Proposed UX

- **Ecosystem panel** on the Market desk (not a new desk until the content earns it) with three groups - Eligible, Settled, Skipped - each with a count and an id-sorted list.
- **Credit card** per record: record id, programme, verified day, amount with unit, one-line eligibility evidence, status chip (eligible / settled / skipped) and a link to the receipt.
- **Settle now** on an eligible card opens a preview: "Settling now pays $X once. Night will skip this record." It names the `other_income` account and the marker that will be written.
- **Receipt**: a "paid once" seal, cash delta, `other_income` delta, posting id and the marker text; the card flips to "settled - paid once" and keeps the receipt linked.
- **Night summary** in the day recap and the panel: settled rows and skipped rows, each skip reading "already settled - receipt #...". A skip with no reason is a red finding.
- **Dual-path card** (labelled test): path A (explicit) and path B (Night), cash credits counted and ledger postings counted, expected "1 and 1".
- **Related payouts strip**: insurance claim and energy contract rows, each labelled "separate control" and linked to its own surface.
- **Primary flow:** open the panel → read an eligible card → settle → read the receipt → advance to Night → confirm the skip row → open the dual-path card.
- **Empty state**: "No verified credits yet. A verified practice will appear here." with a link to the certification or practice record that would create one.

## Data and server needs

- A typed `EcosystemCreditView` in `DeskViews` (`protocol.ts:931-956`) replacing the `unknown` ecosystem slice (`:815`): `{ recordId, programId, status, amountCents?, verifiedDay, marker?: { note, settledDay?, postingId? }, eligibility, skippedReason? }`.
- A Night settlement summary in `TurnContext` or the inbox projection: `{ settled: id[], skipped: { id, reason, receiptId }[] }`. The engine already knows both id lists (`financial-lifecycle.ts:73`, `:315-330`, `:406`).
- The receipt needs the posting id, which is not stored on the record; either store it at settlement or match the ledger memo `Ecosystem credits <recordId>` (`advanced-systems.ts:2176`).
- A shared once-key for both paths (for example `ecosystem:<recordId>`) would make the dedupe visible; that is engine work, and the UI should display whichever key is used.
- The dual-path probe needs an engine test hook and a practice run (`PlayScreen.tsx:400-403`); the UI cannot manufacture two settlement paths.
- `redactSeeds` (`observation.ts:72-90`) must keep record ids and amounts; neither is a seed.

## Accessibility

- Money carries a sign and an account label; the receipt id is copyable and the marker text is selectable.
- Status is icon + word - eligible, settled, skipped - never colour alone; "unavailable" is a fourth word with its own shape.
- The Night summary is a keyboard table; Enter opens a row's receipt or skip reason.
- The credit card's status chip is part of the link's accessible name ("Settled, paid once - open receipt").
- Reduced motion: the receipt stamp appears without a flourish; sound is opt-in.
- Plain words first - "already paid" before "idempotent", "one payment" before "at most once".
- The posting id and skip reason are text, not tooltips, so they can be read with a screen reader and copied.

## Player mental model and learnability

- **Prerequisites:** the student knows a credit is one-time money for a verified practice.
- **Likely misconception:** settling manually and letting Night run will pay twice. The receipt and the skip row show one payment in two places.
- **First success:** settling a credit and seeing Night skip it.
- **Teaching order:** eligible → settle → receipt → Night skip → dual-path probe.
- **Safe practice:** the dual-path probe runs on a practice run with a test record (`PlayScreen.tsx:400-403`).

## Usability risks

- **A double payment looks like two incomes** - prevention: one receipt per record and the marker shown on it; recovery: search the ledger by record id.
- **A Night skip looks like a lost payment** - prevention: "already settled" with a receipt link; recovery: open the receipt.
- **Related payouts are conflated** - prevention: a separate strip with different labels and links; recovery: open each payout.
- **Trust risk: a receipt that does not match the ledger** - prevention: the receipt shows its posting id and amount; recovery: compare the ledger line through replay evidence.

## Emotional experience and pacing

- **Before:** hopeful - a verified practice should pay.
- **During:** cautious, watching the two paths approach the same record.
- **After:** relief when Night skips what was already paid.
- **Peak and ending:** the peak is the Night skip that proves one payment; the ending is a reconciled credit ledger. Remove the fear of an invisible double credit.

## Juice and feedback moments

- **Credit settled** (level 2): the receipt stamps once with the amount; reduced motion: static stamp; sound: a quiet chime, opt-in.
- **Night skips a settled record** (level 1): the row greys with "already settled"; reduced motion: instant; sound: none.
- **Dual-path probe shows one payment** (level 2): both paths in one card with a single count; reduced motion: static card; sound: none.

## Open questions

- Should the explicit settlement tool exist if Night settles anyway?
- How long should a settled credit stay visible on the desk?
- Should related one-off payouts share this ledger view or stay separate?
- Does the marker belong on the record, the ledger once-key, or both?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Settling a record and then advancing to Night produces exactly one cash credit and one `other_income` posting.
- [ ] The Night summary states why a settled record was skipped.
- [ ] The completion marker is visible on the receipt.
- [ ] A record with no amount shows "unavailable", never a guessed value.

## Core dependencies (out of scope)

- Ecosystem credit computation, Night auto-settlement and the completion marker are engine authority (`ecosystem-markets.ts`, `financial-lifecycle.ts`); the UI displays the receipt and the ledger line.
- The related insurance and energy payouts are engine-owned comparators; the surface shows their results without merging them into this control.
- If the engine does not publish a credit amount, the card keeps an honest unavailable state.
- A dual-path probe needs an engine test hook and a practice snapshot; the UI cannot manufacture two settlement paths.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - There is no Ecosystem desk: the office tabs (`office-dialog.tsx:53-189`) have no ecosystem entry, so the only surface is the Market desk slice (`market-desk.tsx:731`), which flattens up to twelve facts and renders arrays as "N rows" (`market-depth.tsx:591-637`).
  - The explicit tool marks the record with a note but stores no receipt id, posting id or amount on it (`advanced-systems.ts:2189-2209`); Night marks it with `status: 'expired'` and the same note (`financial-lifecycle.ts:289-293`). The two paths leave different shapes and no UI explains either.
  - The Night settlement notice `NOTICE-ECOSYSTEM-SETTLED-<id>` (`financial-lifecycle.ts:281-288`) lands in `state.notices`, which the record projection skips (`records.ts:17-30`); the journal shows tool outcomes (`protocol.ts:1179-1189`), not notices.
  - The day recap reports only clock, cash, message, alert and deadline deltas (`feedback.ts:76-114`), so a Night credit shows as a bare cash change with no record id.
  - `ALREADY_SETTLED` falls through `explainCode` to a generic sentence (`language.ts:32-37`); there is no receipt reference, amount or next action.
  - The settlement desk reconciles elevator tickets (`settlement-desk.tsx:518-568`, `ticket-reconcile.ts:44-65`) but knows nothing about ecosystem credits, so the closest "receipt vs posted" pattern does not cover this control.
  - No record picker exists: the dialog receives whatever target prefill the desk passes, so a student cannot browse eligible records before choosing one.
  - No dual-path card compares explicit and Night settlement, and no counters of cash credits or ledger postings exist.
  - Trust trap: because the marker is invisible, a second settlement attempt reads as an unexplained failure rather than as proof of one payment.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
