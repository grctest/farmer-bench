# Fail-fast invariant farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/01-failfast-invariant-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

The Integrity desk names the three mutation boundaries and is scrupulous about never borrowing a pass colour, but it publishes no verdict, check count, last run or caller for any of them, and there is no boundary drawer, labelled probe, seeded audit or export - so the prompt's core loop stops at step one. The best existing evidence is indirect: the Try-it probe drawer classifies refusals from journal witness, the run-detail Verify tab reports a snapshot-level invariant verdict with the boundary message, and the Rollback panel lists committed snapshots while marking every restore seam not published. The rejection path is where trust actually breaks today: an invalid order comes back as "Turn invalid." or "Error." with the specific field reason dropped, and the journal keeps only a 100-entry local tail. Partially supported at best; the gate itself is an honest placeholder.

## What the prompt asks for

- A **Mutation Gate card** with one row per mutation boundary - Tool commit, Night tick, Reload - each carrying a verdict, a check count, a last run and a last rejection, with a footer that separates *enforced* from *advisory*.
- A **boundary drawer**: what the boundary checks in plain language, the fields it guards, the live caller that invokes it, and a link to its evidence row.
- A **labelled test probe**: submit one invalid field, see "This order will be rejected at Tool commit. Nothing will change." before it runs, then a rejection with code, field, attempted value, kept value and an unchanged balance line.
- **Trust in the Night**: the batched settlement is checked after its mutations, not before, and that fact is inspectable.
- **Trust in a reload**: a saved farm is validated before it becomes playable, and a failing save names the field and offers an earlier snapshot.
- **Advisory stated as a finding**: a boundary that only logs is amber, says "advisory - does not block", and is never green.
- **A seeded 365-day audit** with a bounded whole-number seed and a day count defaulting to 365 with a maximum, producing a readable bundle that marks every boundary checked, every rejection recorded, and every gap "not checked" - plus an export.
- **Progressive disclosure**: a first-run "Your farm is checked before every change" badge, then the three rows and drawers, then probes and the seeded audit after one clean season.
- **A real table at 360 px**: arrow keys move rows, Enter opens the drawer, Escape returns focus, verdicts are icon + word + shape, and long hashes are grouped and copyable.
- An **empty state** ("No audit yet. Start a seeded season to check every boundary.") with the start button.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mutation Gate card listing the three boundaries | partial | no | no | `BoundaryCard` renders exactly three rows - Tool commit, Night tick, Reload - each "Not published" with a reason (`integrity-desk.tsx:280-319`) |
| Per-boundary verdict (enforced or advisory) with last run and check count | no | no | no | No row carries a verdict, a count or a day; the header badge is the single word "not published" (`integrity-desk.tsx:299-306`); no boundary view exists in `protocol.ts` |
| Boundary picker by plain name, never a raw id | partial | no | no | The three plain names exist as static badges (`integrity-desk.tsx:302-309`) but there is nothing to pick |
| Boundary drawer: check, guarded fields, live callers, evidence link | no | no | no | Rows are static text; the only drawers are record evidence (`integrity-desk.tsx:1861-1914`) and the Try-it probes (`:1920-1993`) |
| Replay a boundary check from a committed snapshot | no | no | partial | The run-detail Replay tab replays frames and diffs, not boundary checks (`RunDetail.tsx:390-590`); Verify re-runs the hub on the latest snapshot only (`runs.ts:876-890`) |
| Labelled invalid-order probe with a deal line | no | partial | no | Manual "Preview effect" exists (`PlayScreen.tsx:859-873`) but is not labelled a test and keeps no receipt; the desk names the probe unavailable (`integrity-desk.tsx:310-315`) |
| Rejection with field named and balances unchanged | partial | partial | partial | `OutcomeBanner` shows code, explanation, state before = after and NAV (`outcome-banner.tsx:287-397,469-618`); the turn route's field list is dropped (`manager.ts:413-464,750-753`; `action-dialog.tsx:1227-1240`) |
| Reload check before play, failing field, restore | no | no | partial | Verify reports a latest-snapshot verdict and boundary message (`RunDetail.tsx:857-879`); a failed resume leaves the game on an error plus "Loading the farm…" with no read-only farm or restore (`GameScreen.tsx:789-800`) |
| Seeded 365-day audit with a readable bundle | no | no | no | No audit control in the desk; the only seeded evidence is the committed lens artifact with fixture seeds (`lens-library.tsx:145-189`) |
| Export the bundle | no | no | no | No export control; the lens tab has copy buttons per hash only (`lens-library.tsx:55-72`) |
| Advisory boundary stated in words, never green | partial | no | no | Chain cards say "Links present" with no advisory word (`integrity-desk.tsx:186-217`); the one "Link presence only" sentence is in the chain header (`:1356-1359`); the advisory ledger lives in the Try-it drawer (`:947-1035,1959-1967`) |
| Night settlement checked after mutation, visibly | partial | no | no | The night receipt lists settled totals only (`day-clock.tsx:85-121`); `NightCloseView` has no check field (`protocol.ts:4278-4328`); per-obligation receipts are named not published (`integrity-desk.tsx:566-573`) |
| Empty state and new-player badge | no | no | no | Neither string exists anywhere in `src/_astro`; the card renders the same three rows in every state |
| Findings pinned, acknowledged and reported | yes | no | no | `FindingsCard` (`integrity-desk.tsx:1153-1224`), shown only inside the Try-it drawer (`:1976-1987`); local records (`integrity-plan.ts:686-782`) |
| Keyboard table and 360 px without overflow | partial | no | no | The gate is a wrapping `<ul>` with no interactive rows (`integrity-desk.tsx:302-309`); the run-detail Boundaries tab is a plain list too (`RunDetail.tsx:820-880`); long tables elsewhere sit in `overflow-auto` wrappers (`integrity-desk.tsx:1454-1536`) |
| Long ids and hashes grouped, copyable | no | no | partial | The lens tab groups hashes in 8-char blocks and offers copy (`lens-library.tsx:33-72`); the evidence drawer copies ids and wraps (`evidence-drawer.tsx:124-213`); the gate shows no ids |

Legend: **yes** = a designed surface exists and carries the required content; **partial** = some of the data or interaction exists, but the requirement's core is missing; **no** = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: none fully. The prior note that the summary invariant tier was env-gated off no longer matches the code - `assertSummaryInvariants` runs unconditionally on every tick (`tick.ts:105-109`) and only the notice stable-id re-emission is gated (`tick.ts:110-115`). The desk's refusal to borrow a pass colour is intact (`integrity-desk.tsx:276-306`), and the Verify tab now states the per-boundary contract in plain words (`RunDetail.tsx:875-878`). Every other previously raised UX gap still reproduces.

- **[Critical] The Mutation Gate carries no verdict, count or last run, so all three boundaries look identical.** `BoundaryCard` hard-codes three rows and prefixes each with "Not published" (`integrity-desk.tsx:280-319`); the header badge repeats it (`:299-300`). There is no published boundary view anywhere: the hub only throws (`invariants.ts:126-240`), the protocol has no boundary type, and the server's own coverage note says the hub "publishes no per-domain pass row" (`observation.ts:3232-3243`). A student cannot tell enforced from advisory, or checked from never-checked, and the card's neutral tone is indistinguishable from a pass at a glance.
- **[Critical] No boundary drawer, caller chain or boundary picker exists.** The rows are inert text (`integrity-desk.tsx:302-309`); nothing opens from them, and the two evidence drawers in the desk are for records and probes (`:1861-1914,1920-1993`). The prompt's inspection step - check name, last run, live callers, evidence - has no destination, so the id layer "one down" cannot exist either.
- **[High] The labelled invalid-order probe is absent and the dry-run family is permanently not published.** `probeStatus` returns `not-published` for `dry-run` regardless of evidence (`integrity-plan.ts:569-580`), the card says the probe is unavailable (`integrity-desk.tsx:310-315`), and the finding repeats it (`integrity-plan.ts:645-653`). Yet the server has a real preview route (`sessions.ts:143-161`) that invokes the tool on a `structuredClone` (`dry-run.ts:27-57`), and the action dialog already calls it (`GameScreen.tsx:1306-1315`). The missing pieces are the labelled test UI and a kept receipt, not the ability to try an order safely.
- **[High] The one rejection path a student can reach hides the reason.** A preview that throws becomes code `ERROR` with the message kept only in the payload (`manager.ts:856-865`); `OutcomeBanner` explains the code and ignores `message` when a code exists (`outcome-banner.tsx:451-463`); and the turn route's `details.errors` array renders through `String(value)` as "[object Object]" (`outcome-banner.tsx:596-609`; `manager.ts:413-464,750-753`). `TURN_INVALID` has no plain-language entry, and "Fix the highlighted field" can never fire because `serverFieldErrors` reads `details.field`, a key the turn route does not send (`action-dialog.tsx:1227-1240,569-583`).
- **[High] No seeded audit and no readable bundle or export.** The Integrity desk has no audit action at all (`integrity-desk.tsx:1343-1397`); the only seeded evidence is the lens artifact, whose seeds are fixture seeds with disabled losing entries (`lens-library.tsx:145-189`), and no end-to-end audit bundle exists - the run Verify route and the `verify-run` CLI each check one run, not a season's boundaries (`runs.ts:854-908`; `verify-run.ts:9-68`). The raw ingredients exist - the verify route and the AI job form's days input, default 365 and max 3650 (`AIScreen.tsx:501-520`; `job-limits.ts:7-11`) - but nothing assembles or exports them.
- **[High] A failed reload strands the farm instead of opening it read-only.** Session restore reads the latest snapshot through the validating `parseSnapshotRow` (`manager.ts:1681-1705`; `snapshot-storage.ts:338-360`), but a failure surfaces as a generic error beside a permanent "Loading the farm…" card (`GameScreen.tsx:789-800`). There is no read-only farm, no named failing check beyond the server message, and no earlier-snapshot restore; the Rollback panel itself says restore is only used by resume and branch (`history-desk.tsx:780-785`) and branching is practice-only (`:644-648`).
- **[Medium] Rejections keep no before/after balance line.** The engine publishes `stateHashBefore` and `navCentsBefore` only when a call left state unchanged (`dispatcher.ts:968-994`; `protocol.ts:4790-4814`), and the banner shows the hash as before = after plus NAV once (`outcome-banner.tsx:287-352`). The shared receipt can print cash before → after (`game-ui.tsx:489-538`; `action-dialog.tsx:1014-1026`), but no tool result in the server sets those `cashBeforeCents`/`cashAfterCents` details, so that line never appears in real play.
- **[Medium] Advisory boundaries are neither per-row labelled nor in the gate.** Chain cards show "Links present" and "kinds" badges with no advisory word (`integrity-desk.tsx:186-217`); the advisory statement is in the chain header (`:1356-1359`) and the advisory ledger is inside the Try-it drawer (`:947-1035,1959-1967`). A player reading the Boundaries tab sees five chain cards that look like checks and one gate card that looks empty.
- **[Medium] The gate is the last card on the tab and has no picker.** It renders after enterprise coverage and five chain cards (`integrity-desk.tsx:1378-1396`), so the prompt's centrepiece is below the fold while the probe entry ("Try it") sits at the top (`:1360-1367`).
- **[Medium] The desk's dry-run copy contradicts the product.** The probe card says "the server has no dry-run endpoint" (`integrity-desk.tsx:873-878`) while `/api/sessions/:sessionId/preview` exists and is used by the action dialog (`sessions.ts:143-161`; `manager.ts:792-867`). The real gap - no persisted witness - is stated correctly in the next sentence, but the first sentence teaches the student something false.
- **[Medium] The Night boundary has no check result in the Night receipt.** `boundaryReceiptLines` lists net dollars, postings, completed and failed work orders and obligations due (`day-clock.tsx:85-121`); `NightCloseView` has no invariant field (`protocol.ts:4278-4328`); the ledger card says a per-obligation receipt is not published (`integrity-desk.tsx:566-573`). The player is asked to trust the Night with no check line to look at.
- **[Low] No first-run guidance or empty state.** Neither "Your farm is checked before every change" nor "No audit yet. Start a seeded season to check every boundary." exists; the gate shows the same rows whether the player has run zero or a hundred turns.
- **[Low] The gate is not accessible as an interactive table.** It is a `<ul>` of word-only badges (`integrity-desk.tsx:302-309`): no row focus, no Enter, no Escape, no icon or shape redundancy, no `aria-label` combining verdict and count. The codebase already has the better patterns - grouped hashes with copy buttons (`lens-library.tsx:33-72`), copyable id rows (`evidence-drawer.tsx:124-213`) and reduced-motion CSS (`global.css:216-225,263-270`).
- **[Low] Raw tool names lead on the Integrity surface.** `GuardSummary` prints `lock.tool` in monospace as the first label of each row (`integrity-desk.tsx:243-267`), and the phase-lock probe card does the same (`:885-894`), against the prompt's "plain check name first, internal id one layer down".
- **[Low] A rejection does not stay in the journal until dismissed.** The journal is a local-storage list capped at 100 entries, oldest dropped first (`language.ts:1140,1257`), with no per-entry dismiss (`journal-panel.tsx:183-231`). The inbox has dismissal (`inbox-card.tsx:45-68`), but the journal is what records the turn's code and explanation (`GameScreen.tsx:527-583`).

## Proposed UX

- **Mutation Gate first, as a real table.** Move the card above enterprise coverage and the chain cards (`integrity-desk.tsx:1396`). One row per boundary with: plain name; verdict as icon + word + shape - *Enforced*, *Advisory*, *Not published*, *Not checked*; "checks run" (never "checks passed"); last run day and phase; last refusal code and day. Footer counts: "2 enforced · 1 advisory · 0 not published". Reuse the `StatusCard` tone vocabulary (`game-ui.tsx:624-662`): warning for advisory, danger only for a refusal, muted for not published - never success for advisory.
- **Boundary drawer on the shared `EvidenceDrawer`.** Open on row Enter (`evidence-drawer.tsx:222-300`) with sections: *What it checks* (one plain sentence + the rule), *Guards* (field list), *Live callers* (a real chain, or a finding row "no caller found"), *Last run*, *Evidence row* (day, code, state hash before = after, NAV before = after), and a footer with Replay and Probe. The boundary id (`tool-commit`, `night-tick`, `reload`) sits only in the Ids section, grouped and copyable.
- **Replay with an honest disabled state.** Reload replay calls the existing verify route (`api.verifyRun(runRef)`, `client.ts:237-239`) and shows the same verdict plus the boundary message. With no committed snapshot the button is disabled and says "no snapshot to replay" on its face. Tool commit and Night have no replayable check today; say "no recorded check to replay", never a synthetic pass.
- **Labelled probe.** A small form with one field (quantity, default -1), a rule line ("quantity must be a whole number above zero"), the deal line "This order will be rejected at Tool commit. Nothing will change.", and a "Run test probe" button marked *test - does not touch the farm*. It calls the preview route on the clone (`sessions.ts:143-161`; `dry-run.ts:27-57`), deliberately bypassing the client-side min (`action-catalog.ts:2466-2474`). The receipt keeps code, field path, attempted value, the live kept value, state before = after and NAV before = after, with "Try the clean order" beside it.
- **Fix the refusal path before adding the probe.** `manager.preview` should propagate the tool's code and `issues` instead of collapsing to `ERROR` (`manager.ts:856-865`); `OutcomeBanner` should print `message` even when a code exists and render `issues` as `path: message` rows instead of `String(array)` (`outcome-banner.tsx:451-463,596-609`); `ActionDialog` should map `details.errors[].index/name/message` back to the named input (`action-dialog.tsx:1227-1240`). A refusal should read as a calm guard, not a crash - `classifyOutcome` currently marks both `TURN_INVALID` and `ERROR` as failed and paints them destructive (`outcome-banner.tsx:92-96,121-135`).
- **Reload card with a verdict and a way back.** In the drawer's Reload row show the save-cursor snapshot id and day (`protocol.ts:825-843`), the state-invariant verdict and boundary message from Verify, and manifest/archive state (`RunDetail.tsx:820-880`). On a failed resume, open the farm read-only with that message and a snapshot list offering branch/restore where the server allows it.
- **Seeded audit dialog and bundle.** A *New audit* button opens seed and days inputs reusing the AI job form's bounded pattern (whole number, days default 365, max 3650, span stated: "365 days from seed 7"), plus the empty state "No audit yet. Start a seeded season to check every boundary." The server walks the finished run and records per boundary: tool-commit refusals from the transcript, Night snapshot verdicts, reload verdicts. The bundle viewer is chronological, uses the lens verdict vocabulary (`match`/`mismatch`/`unsupported`/`not checked`, `lens-library.tsx:191-291`), marks every gap "not checked" with a reason, and exports as text/markdown with a stamped count.
- **Manual brief.** One Integrity card above the tool list: the same three boundary rows read-only plus the Verify snapshot line, no new desk (`PlayScreen.tsx:793-825`).
- **AI cockpit brief.** On the job view, a *Rejected calls* list beside the live timeline: tool, code, plain explanation, round/day/phase, and a state delta only when the transcript or inbox publishes one - otherwise "state delta not published". Link to the run transcript (`AIScreen.tsx:714-721`).
- **Progression.** Badge "Your farm is checked before every change" after the first committed turn; the three rows and drawers after the first Night; probes and the audit after one clean season. Practice is explicit: probes run on the clone, and the audit is operator-only.

## Data and server needs

- **A boundary verdict view** in `protocol.ts` (and either `TurnContext` or a route): `{ id, plainName, mode: enforced | advisory, verdict: pass | refused | notPublished | notChecked, checkName, checksRun, lastRun: { yearIndex, day, phase, tick }, callers: string[], lastRefusal: { code, field?, attempted?, kept?, day } }`. The engine only throws today (`invariants.ts:126-240`; `protocol.ts:787-796`), so publishing this is engine work; the server can already supply the reload half from Verify.
- **Verify depth:** add `snapshotId`/`day` and per-check rows to `VerifyRunView` (`protocol.ts:780-797`; `runs.ts:876-890`) instead of one latest-snapshot `ok`/`error`.
- **Night receipt:** add a `stateCheck` field to `NightCloseView` (`protocol.ts:4278-4328`) - summary tier always, full hub on Night close - or an explicit "not published" reason the receipt can print beside its totals.
- **Probe payload:** return the tool's `code`, `message` and `issues[{path,message}]` from the preview route (`manager.ts:792-867`) and the live value of the probed field so attempted and kept can both be shown.
- **Turn error shape:** send `field` (or `errors[].path`) and the kept value in the `TURN_INVALID` details (`manager.ts:413-464,750-753`), and attribute an invariant failure as a harness fault rather than an agent validation error.
- **Receipt cash span:** publish `cashBeforeCents`/`cashAfterCents` on tool results so the existing `ToolReceipt` line is real (`game-ui.tsx:489-538`).
- **Audit route and job kind:** a server route (and a `JobKind`) that runs or reads a seeded season and assembles the boundary bundle; a completed run plus the existing verify route is the cheap first version.
- **AI job events:** structured rejected-call rows (tool, code, round, day, phase, state hash before/after) instead of only raw log lines (`AIScreen.tsx:250-304`).
- **Boundary metadata manifest:** plain name, id, description and caller chain served to the UI instead of hard-coded rows (`integrity-desk.tsx:281-294`).

## Accessibility

- The gate must be a real table (or a list with roving tabindex): arrow keys move rows, Enter opens the drawer, Escape closes it and returns focus to the row. Today there is no interactive row at all (`integrity-desk.tsx:302-309`).
- Verdicts are icon + word + shape, never colour alone; "advisory" gets its own shape (a shield with an open gate) distinct from "enforced" (a closed gate) and "not published" (a question mark). The accessible name includes the verdict word and "N checks run".
- Codes, ids and counts use tabular figures; ids are grouped in 8-character blocks (`groupedHash`, `lens-library.tsx:33-35`) with copy buttons (`evidence-drawer.tsx:124-213`); long hashes wrap at separators rather than anywhere.
- At 360 px the table becomes stacked rows led by the verdict, with no horizontal overflow; Replay and Probe are 44 px targets. The money tab's `overflow-auto` tables (`integrity-desk.tsx:1454-1536`) are not the pattern to copy.
- Reduced motion: verdict changes swap instantly with no pulse; the global reduced-motion rules already exist (`global.css:216-225,263-270`). Sound is opt-in and never carries the only signal.
- Plain check names come first; the internal id lives only in the drawer's Ids section.
- Axe reports no serious or critical violations; the drawer inherits the `Sheet` focus behaviour (`evidence-drawer.tsx:242-298`).
- The probe form has a visible label, the rule text tied with `aria-describedby`, the "test" label in the accessible name, and the receipt in an `aria-live` region.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm changes when they act, at Night, and when a save loads; they have seen a tool refusal and a receipt.
- **Likely misconception:** a gate with no red, or three neutral "Not published" rows, means everything passed. The card must separate *enforced*, *advisory* and *not published* in words and shapes, and the footer must count them.
- **First success:** probing one invalid order and seeing it refused with the field, the rule, and before = after - impossible today because no probe exists and the preview refusal loses its reason.
- **Teaching order:** see the three boundaries → open one → cause one rejection → compare a clean order → run the seeded audit.
- **Safe practice:** probes run on the cloned preview state (`dry-run.ts:34-36`), never the live farm; the dialog says so before running. The current preview is already safe but is not labelled as a test.

## Usability risks

- **A "Not published" row is read as a pass** - prevention: verdict words and shapes, amber advisory, a footer counting enforced/advisory/not published; recovery: open the row and file a finding. This is the trust risk: the current card is uniformly neutral (`integrity-desk.tsx:299-306`).
- **A refusal looks like a crash** - prevention: calm amber for expected guard refusals, with boundary, field, rule and next action; recovery: fix the named field and resubmit. Today `TURN_INVALID`/`ERROR` classify as failed and render destructive (`outcome-banner.tsx:92-96,121-135`), and `TURN_INVALID` has no plain explanation.
- **The preview refusal hides its reason** - prevention: render `message` and `issues[]` (`outcome-banner.tsx:451-463,596-609`); recovery: expand the details block.
- **A check with no live caller is shown as passing** - prevention: the drawer lists the caller chain or a "no caller found" finding; recovery: mark it a finding, never a pass. Today no caller chain exists at all.
- **A failed reload strands the farm** - prevention: open read-only, name the failing check and snapshot; recovery: restore or branch an earlier snapshot. Today the screen shows an error and "Loading the farm…" forever (`GameScreen.tsx:789-800`).
- **A disabled Replay has an invisible reason** - prevention: the disabled control says "no snapshot to replay" on its face; recovery: commit one first. In the run-detail Replay tab "Inspect frame" is disabled with no reason when no frame exists (`RunDetail.tsx:449-464`).
- **An estimate dressed as settled: the check count read as a pass count** - prevention: label it "checks run", never "checks passed", and let the evidence row list each check; recovery: open the row. No count exists yet.
- **Mobile overflow in the evidence viewer** - prevention: grouped hashes, `break-all` only as a last resort, stacked rows at 360 px; recovery: the copy button gives the full id.

## Emotional experience and pacing

- **Before:** healthy skepticism - you expect at least one door to be unlocked. Currently the feeling is resignation: three identical grey rows and no control.
- **During:** methodical attention as you open boundaries and compare verdicts. Currently impossible; the only loop is scrolling chain cards and opening a Try-it drawer that mixes probes with advisory, divergence and conservation cards.
- **After:** relief when every boundary blocks, and a clean, specific concern when one does not. Currently neither - every boundary ends in the same neutral state.
- **Peak and ending:** the peak is the first real rejection you cause; the ending is an exported bundle you would sign. Today the peak is an unexplained "Turn invalid." and the ending is a one-line snapshot verdict in the run detail.
- **Remove:** the false reassurance of an all-neutral gate and the sense that "Not published" is a quiet pass.

## Juice and feedback moments

- **Boundary verdict settles** (level 1): the row swaps its word, icon and shape and updates the count; reduced motion: instant swap; sound: none.
- **Invalid probe rejected** (level 2): a calm amber card holds the code, field, attempted and kept values, and before = after; reduced motion: static card; sound: one low note, opt-in. Today the same event is painted destructive and loses the reason.
- **Seeded audit completes clean** (level 3): the Gate card closes with a stamped count of checks and a visible "not checked" gap list; reduced motion: static stamp; sound: quiet completion, opt-in. The `fb-stamp` animation already exists (`global.css:155-181`).

## Open questions

- Should a student ever see boundary ids, or only the operator - and if an id appears in a refusal, does it build trust or fear?
- How many checks can one row show before the count stops being meaningful: is the useful unit checks run, refusals, or days since the last run?
- Does the audit have to simulate 365 days, or can it verify a completed season's snapshots and still be trustworthy? The second is far cheaper and uses the same hub authority.

## Acceptance criteria

- [ ] **A student can complete the core task without reading JSON or a tool name.** Unmet - the core task cannot proceed past the gate; the only probe entry is the Try-it drawer, and `GuardSummary` leads with raw tool names (`integrity-desk.tsx:243-267`).
- [ ] **Every irreversible or expensive action has a preview and a confirmation.** Partially met - the action dialog has a Review stage and an acknowledgement for irreversible actions (`action-dialog.tsx:215-219,470-505`), but a tool with `acceptsDryRun === false` has no preview and says so (`:516-521`).
- [ ] **The result is visible in the journal/inbox and can be inspected.** Partially met - the journal records code and explanation (`GameScreen.tsx:527-583`; `journal-panel.tsx:183-231`), but the field and state delta are not kept and the journal drops entries past 100 (`language.ts:1140`).
- [ ] **Every mutation boundary is listed with an enforced or advisory verdict.** Unmet - all three rows say "Not published" (`integrity-desk.tsx:280-319`).
- [ ] **An invalid probe is rejected with the field named and the balances unchanged.** Unmet - no probe exists, and the preview refusal loses its reason (`manager.ts:856-865`; `outcome-banner.tsx:451-463`).
- [ ] **A boundary with no live caller is shown as a finding, never as a pass.** Unmet - no caller chain is shown at all; the findings list covers dry run, NAV, cash and duplicate ids only (`integrity-plan.ts:640-684`).
- [ ] **The seeded audit bundle marks any boundary that was not checked.** Unmet - no audit exists; the lens artifact is fixture-seeded (`lens-library.tsx:145-189`).
- [ ] **No raw boundary id, tool name or JSON appears on the Gate card; the plain check name comes first and the id is one layer down.** Partially met - the card shows only plain names and no ids (`integrity-desk.tsx:302-309`), but there is no id layer, and raw tool names appear elsewhere on the same tab (`:243-267`).
- [ ] **Every boundary row states enforced or advisory in words, and an advisory row is never green.** Unmet - no row states either word; the rows are neutral rather than green (`integrity-desk.tsx:302-306`).
- [ ] **The probe dialog names the boundary, field and rule before running, and the rejection keeps the before/after balances identical.** Unmet - no probe dialog; the action preview names none of the three, though it does show the state hash before the preview digest (`action-dialog.tsx:537-549`).
- [ ] **The Gate card and evidence viewer work at 360 px without horizontal overflow.** Unverified static - the gate is a wrapping list that should fit, but no evidence viewer exists to measure; `noOverflow360` is the e2e probe (`ux_playwright/support/probes.ts:247-264`).
- [ ] **A test names the fail-fast rule: an invalid mutation is refused with the field named and no state delta.** Partially met - the e2e test exists (`ux_playwright/specs/extra-prompts/integrity/01-failfast-invariant-farmer.e2e.ts:178-205`) but exercises the unknown-tool path, and the unit tests cover only the `INVARIANT_VIOLATION` wording (`game-actions.test.ts:847-892`), not the field/no-delta rule.

## Core dependencies (out of scope)

- The invariant hub and its domain validators are engine authority (`invariants.ts:126-240` and `invariants-*.ts`); the UI shows their verdicts and never re-derives them.
- Per-boundary verdict rows, check counts, caller chains and a rejection detail stream require engine publication - the hub only throws (`protocol.ts:787-796`; `observation.ts:3236`). The UI can only render an honest not-published state until then.
- Persisted-read validation belongs to the engine (`snapshot-storage.ts:338-360`; `run-manifest.ts:106-124`; `run-store.ts:1051-1061`).
- The validation cadence - full hub on Night close only, summary tier every tick, the season terminal check - is engine behaviour (`tick.ts:83-120`; `facade.ts:290-347`); the desk cannot change what was checked, only report it.
- The 365-day seeded simulation and its per-boundary verdict stream are engine work; the server can assemble a bundle only from what the engine publishes.
- Canonical envelope construction and payload validation stay in the engine.
- Engine-side gaps already recorded in the fail-fast audit (HUB-01..HUB-10, `prompt_results/agent-extra-readiness/integrity/failfast-invariant-farmer/findings-and-fixes.md`) are not repeated here as UX findings; the desk must display their consequences honestly.
