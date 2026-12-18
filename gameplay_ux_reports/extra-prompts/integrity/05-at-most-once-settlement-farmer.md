# At-most-once settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/05-at-most-once-settlement-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, but only at the level of generic dispatcher witness. The `settle_ecosystem_credits` tool is in the catalog (`src/_astro/src/game/action-catalog.ts:1286-1290`) with a plain success line (`src/_astro/src/game/language.ts:571`), and the dashboard has a vocabulary for repeated calls: the `replay` probe family asks "Does a repeated call post twice?" (`src/_astro/src/game/integrity-plan.ts:354-357`), the outcome banner prints fresh/cached/conflict and both fingerprints (`src/_astro/src/components/game/outcome-banner.tsx:353-375`), and the divergence log pins call-id conflicts and rollbacks (`src/_astro/src/components/game/integrity-desk.tsx:1037-1100`). Night is described honestly as the settling boundary (`src/_astro/src/components/game/day-clock.tsx:36,90-100`). What does not exist is a credit-specific story: no Ecosystem desk credit card with eligibility, no "paid once" receipt with a completion marker, no Night summary that names a skipped record and why, no dual-path probe for the two settlement routes, no related-payouts strip, and no credit-evidence export. The player cannot currently *see* that a credit was paid once.

## What the prompt asks for

- Ecosystem desk credit card with record id, eligibility evidence, amount and an "eligible" status chip.
- An explicit "Settle now" action that pays once and writes a completion marker.
- Night auto-settlement that sees the marker and skips the record with a reason.
- One cash credit and one `other_income` posting per record.
- Insurance claims and energy contracts shown as separate comparators, not merged.
- A seeded year showing each credit credited once, or naming the double credit.
- Receipt with "paid once" seal, cash delta, `other_income` delta, posting id and marker text.
- Night summary with settled and skipped rows; every skip says "already settled — receipt #…".
- Labelled dual-path probe counting payments and postings on a practice snapshot.
- Credit picker by practice and verified date, never a raw record id; unavailable amount says "unavailable".
- Keyboard table, icon + word status, opt-in sound, 360 px stacked Night rows.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ecosystem credit card with eligibility/amount | no | no | no | No Ecosystem desk; `src/_astro/src/game/action-catalog.ts:1286-1290` defines the tool only |
| Explicit settle action | partial | partial | no | Generic action dialog opens `settle_ecosystem_credits` via `src/_astro/src/game/action-catalog.ts:1290` |
| Completion marker visible on a receipt | no | no | no | No marker field in `src/_astro/src/components/game/outcome-banner.tsx:596-615` |
| "Paid once" receipt with cash and `other_income` delta | no | no | no | Generic receipt repeats raw detail rows (`outcome-banner.tsx:596-609`) |
| Night skip row with reason | no | no | no | Night receipt shows net and posting count only (`src/_astro/src/components/game/day-clock.tsx:90-100`) |
| Repeated-call / dedupe witness | partial | partial | partial | `src/_astro/src/components/game/outcome-banner.tsx:353-362`; `src/_astro/src/game/integrity-plan.ts:406-423` |
| Replay probe family ("post twice?") | partial | no | no | `src/_astro/src/components/game/integrity-desk.tsx:1931-1949`; `src/_astro/src/game/integrity-plan.ts:354-357` |
| Call-id conflict / rollback finding | partial | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:1071-1095` |
| Dual-path probe for settlement routes | no | no | no | No probe in `PROBE_FAMILIES` (`src/_astro/src/game/integrity-plan.ts:347-378`) |
| Related payouts shown separately | no | no | no | No insurance/energy comparator strip in the frontend |
| Credit evidence export | no | no | no | "Report" copies a finding (`integrity-desk.tsx:1298-1304`); no credit table export |
| Unavailable amount shown as "unavailable" | partial | partial | no | `src/_astro/src/game/format.ts:57-58`; no credit-specific card |
| Credit picker by practice/verified date | no | no | no | `src/_astro/src/game/action-fields.ts:433,933` declares `recordId`/`field_id` generically |
| Night explained as the settling boundary | partial | partial | no | `src/_astro/src/components/game/day-clock.tsx:36,90-100` |

## Gaps

- **No Ecosystem desk.** The only trace of the feature is a catalog entry with label "Settle ecosystem credits" and description "Sell verified credits" (`src/_astro/src/game/action-catalog.ts:1286-1290`) plus a generic field map (`src/_astro/src/game/action-fields.ts:433,933`). There is no eligibility view, status chip or amount.
- **No marker, no "paid once" seal.** The receipt builder in `src/_astro/src/components/game/outcome-banner.tsx:596-615` itemises arbitrary detail keys with `detailLabel` (`:229-235`); no completion marker or posting id is singled out, and `ECOSYSTEM_CREDITS_SETTLED` (`src/_astro/src/game/language.ts:571`) is a flat success sentence.
- **No Night skip row.** The Night receipt says "Day X settled: $Y net from N postings" (`src/_astro/src/components/game/day-clock.tsx:90-100`); the Integrity desk says Night is "Not published as a per-obligation receipt" (`src/_astro/src/components/game/integrity-desk.tsx:566-573`). A skipped credit cannot be named.
- **The generic replay probe is not a dual-path probe.** `replay` asks about repeated calls (`src/_astro/src/game/integrity-plan.ts:354-357`) and the probe family card reads journal witnesses (`integrity-desk.tsx:1931-1949`); nothing drives both the explicit tool and Night at the same record and counts payments and postings.
- **Related payouts are not separated.** The contract book shows settlement receipts in aggregate (`src/_astro/src/components/game/contract-book.tsx:265-271`); there is no strip distinguishing insurance claims and energy contracts from ecosystem credits.
- **No evidence export.** The only "Report" action copies a finding to the clipboard (`src/_astro/src/components/game/integrity-desk.tsx:1298-1304`), not a record-by-record payment table.
- **The good witness vocabulary is under-used.** `WitnessStrip` already distinguishes `fresh`, `cached` and `conflict` (`outcome-banner.tsx:353-362`) and shows both fingerprints on a conflict (`:364-375`); `DivergenceLogCard` pins conflicts and rollbacks (`integrity-desk.tsx:1071-1095`). These could carry "already settled" but currently do not.

## Proposed UX

- **Ecosystem desk (reuse Records / More Tools):** a credit card per verified practice with practice name, verified date, amount with `$` and unit, and a status chip — eligible / settled / skipped (icon + word). "Unavailable" is its own state with a reason, never `$0`.
- **Settle-now dialog (reuse the action dialog's preview → receipt):** before Review, "Settling now pays $X once to other income. Night will skip this record." The receipt keeps a "paid once" seal, cash delta, `other_income` delta in words, posting id and the marker text; it stays until dismissed and links to the card. Once settled, Settle stays visible but disabled with "already settled — receipt #…".
- **Night summary (reuse the day-clock receipt):** settled rows and skipped rows, each skip saying "already settled — receipt #…, no payment". Enter opens the row's receipt, Escape returns to the row.
- **Dual-path probe (reuse Integrity desk "Try it"):** on a practice snapshot, hit both the explicit tool and Night for one test record; show path A, path B, cash credits counted (must be 1) and ledger postings counted (must be 1), with a stamped receipt.
- **Related payouts strip:** insurance claim and energy contract shown with their own labels, explicitly not part of this control.
- **Credit evidence export:** a record-by-record table (practice, verified date, amount, status, receipt, marker) as copyable text.
- **AI cockpit:** brief job rows for explicit and Night settlement with the record id and result; no celebration, no anthropomorphism.

## Data and server needs

- Publish an ecosystem-credit projection: `recordId`, `practice`, `verifiedDate`, `amountCents` (nullable with reason), `status`, `otherIncomeAccountName`, `completionMarker`, `receiptId`.
- Publish Night settlement per-record rows with `outcome: 'paid' | 'skipped'`, `skipReason`, `receiptId` — extend `NightCloseView` (`src/_elysia/app/src/protocol.ts:4278`) rather than reconstructing it client-side.
- Publish the dual-path probe verdict for a practice snapshot: payments count and postings count per path, with a single resolved outcome.
- Publish related payouts as a separate, labelled slice; do not merge them into this control.
- Reuse the existing `dedupe` vocabulary (`src/_astro/src/game/integrity-plan.ts:406-423`) for "already settled" rather than inventing a second status language.
- Privacy: none; record ids live one layer down behind practice names.

## Accessibility

- Money carries a sign and an account label; the receipt id is copyable. Status is icon + word — eligible, settled, skipped — never colour alone.
- The Night summary is a keyboard table; Enter opens a row's receipt or skip reason and Escape returns to the row.
- Reduced motion: the "paid once" stamp appears without a flourish; sound is opt-in (quiet chime) and always has a visual twin.
- Plain words first — "already paid" before "idempotent".
- At 360 px the Night summary stacks settled and skipped rows as labelled lines with no horizontal overflow; Settle is a 44 px target; axe reports no serious/critical violations, and the seal's name reads "settled once", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a credit is one-time money for a verified practice.
- **Likely misconception:** settling manually and letting Night run will pay twice. The receipt and the skip row show one payment in two places; neither exists today.
- **First success:** settling a credit and seeing Night skip it.
- **Teaching order:** eligible → settle → receipt → Night skip → dual-path probe.
- **Safe practice:** the dual-path probe runs on a practice snapshot with a test record.

## Usability risks

- **A double payment looks like two incomes** — prevention: one receipt per record with the marker shown; recovery: search the ledger by record id.
- **A Night skip looks like a lost payment** — prevention: "already settled" with a receipt link; recovery: open the receipt.
- **Related payouts are conflated** — prevention: a separate strip with different labels; recovery: open each payout.
- **Trust risk: a receipt that does not match the ledger** — prevention: show its posting id and amount; recovery: compare the ledger line (`src/_astro/src/components/game/integrity-desk.tsx:542-563` lists postings).
- **A missing amount read as zero** — prevention: "unavailable" card (`src/_astro/src/game/format.ts:57-58`); recovery: open the record's eligibility evidence.
- **A disabled Settle with an invisible reason** — prevention: keep the control visible with its receipt link; recovery: open the receipt.
- **A second posting hidden as a different line** — prevention: one receipt per record with the marker shown; recovery: search the ledger by record id.

## Emotional experience and pacing

- **Before:** hopeful — a verified practice should pay.
- **During:** cautious, watching the two paths approach the same record.
- **After:** relief when Night skips what was already paid.
- **Peak and ending:** the peak is the Night skip that proves one payment; the ending is a reconciled credit ledger. Keep the settle form at level 1; the "paid once" seal is an earned level 2 beat, never routine celebration.

## Juice and feedback moments

- **Credit settled** (level 2): the receipt stamps once with the amount; reduced motion: static stamp; sound: quiet chime, opt-in.
- **Night skips a settled record** (level 1): the row greys with "already settled"; reduced motion: instant; sound: none.
- **Dual-path probe shows one payment** (level 2): both paths in one card with a single count; reduced motion: static card; sound: none.

## Open questions

- Should the explicit settlement tool exist if Night settles anyway?
- How long should a settled credit stay visible on the desk?
- Should related one-off payouts share this ledger view or stay separate?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Settling a record and then advancing to Night produces exactly one cash credit and one `other_income` posting.
- [ ] The Night summary states why a settled record was skipped.
- [ ] The completion marker is visible on the receipt.
- [ ] A record with no amount shows "unavailable", never a guessed value.
- [ ] No raw record id, account code or tool name appears on the credit card; the practice and verified date come first.
- [ ] The settle preview names the amount, the account in words and the Night skip before commitment, and the receipt shows the marker and posting id after.
- [ ] Every skipped Night row states "already settled — receipt #…" and never appears as paid.
- [ ] The Night summary works at 360 px without horizontal overflow.
- [ ] A test names the at-most-once rule: settling then advancing to Night yields exactly one cash credit and one posting.

## Core dependencies (out of scope)

- Ecosystem credit computation, Night auto-settlement and the completion marker are engine authority (`src/farmbench`); the UI displays the receipt and the ledger line.
- The related insurance and energy payouts are engine-owned comparators; the desk shows their results without merging them into this control.
- The credit projection, per-record Night rows and dual-path probe need server publication; until then the UI keeps honest not-published states (`src/_astro/src/game/format.ts:57-58`).
- If the engine does not publish a credit amount, the card keeps an honest unavailable state.
