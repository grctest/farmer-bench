# Option position - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-04-option-position.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The option tools, an expiry deadline and position ids exist in Manual mode, but there is no option book, terms sheet or exercise-versus-expire decision surface anywhere in the dashboard.

## What the prompt asks for

- A `Money desk` → `Market positions` option row with crop, put/call, size, strike, expiry countdown, premium, mark and status.
- A detail sheet that explains strike, premium, break-even and current value in one sentence each, with every number sourced from the game.
- A `Decide` sheet comparing `Exercise now` and `Let it expire` side by side, with cash needed, net after premium and a three-scenario strip.
- Exercise, let-expire and reminder actions, with exactly one settlement and a receipt.
- An expiry countdown/reminder that lands in the Inbox and on the Deadline wall, without duplicate notices.
- Plain warnings when exercise cash is short, collateral is pledged, or a covenant is near its test, each with a next action.
- A `Records > Options` table with filters, totals and a `Why this number?` drawer.
- An AI cockpit `Option book` panel and per-position timeline that replays a model's decision without changing terms.
- Teaching that premium is spent regardless of outcome and that exercise is a market decision, never a typed price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Option row with terms, countdown and status | no | no | no | No `Money desk`; `FarmBoard`/`SelectedEntity` only map fields, herds, buildings. Position data exists in the raw observation `marketPositions.options` but is not projected |
| Read terms / current mark | no | partial | no | `get_options` is a Manual tool; output lands as inbox text (`HumanSession.captureBatchResult`) |
| Exercise vs expire preview | no | partial | no | `ActionDialog` has a generic dry-run `Preview`; no side-by-side decision, no net-after-premium copy |
| One settlement + receipt | no | partial | no | `settle_option` exists; result appears in the last-turn card and the local journal only |
| Expiry reminder / deadline | partial | partial | no | Engine adds `option_expiry:<id>` with enabling tool `settle_option` (`finance.ts:273`); Manual `DeadlineList` shows the chip, Guided `JournalPanel` shows kind/days/amount without the tool |
| Cash-short / lien / covenant warnings | no | partial | no | Generic error text via `explainCode`; no structured reason card or release path |
| Records > Options | no | partial | no | `RecordsDialog` lists `position` ids with status detail; no filters by crop/expiry, no totals, no `Why?` |
| AI option book / replay | no | no | partial | `AIScreen` is a job launcher + log; `RunDetail` transcript lists tool names only |
| Premium-spent lesson | no | no | no | No expiry receipt or lesson line |

## Gaps

- `GameScreen` has no Money desk and no market-positions card; `action-catalog.ts` has no option verbs, so options only appear as a generic `specialist` action in `More chores` or `ToolIndexDialog`.
- `ActionDialog` shows no position summary, no premium/mark/break-even, no cash-needed-to-exercise and no scenario comparison before `Do it`.
- `TurnContext` (`protocol.ts:647`) projects only `finance.cashCents/debtCents/operatingLineCents/navCents`; `marketPositions`, option terms and the mark are in the raw observation but unrendered.
- `JournalPanel`'s deadline tab drops `enablingTool`, so the expiry deadline is not actionable from the Guided Farm.
- `RecordsDialog` is a flat id list with copy-only rows; it cannot carry status filters, totals or a per-row explanation.
- `AIScreen` has no structured decision panel; a model's option call can only be read as a log line or transcript entry.

## Proposed UX

- **Money desk card** on the Guided Farm right rail, above the journal: a `Market positions` section with one row per open option. Row: crop icon/name, `Put`/`Call` pill, `1 contract · 1,000 bu`, strike, `expires in 3 days`, premium paid, current value, status pill. Row actions: `Open`, `Remind`, `Decide`.
- **Option detail dialog** (reuse `ActionDialog` shell): header sentence (`You paid $420 for the right to sell 1,000 bu of corn at $4.80. Today's market is $4.55.`), then a definition list `What you paid`, `What it protects`, `Break-even`, `Expires`, with glossary tooltips. Footer: `Decide`, `Set reminder`, `Close`.
- **Decide sheet**: two large selectable cards, `Exercise now` and `Let it expire`, each with plain outcome and net number; a `Scenario` table with `market rises / flat / falls`; `Exercise` disabled with a visible reason when cash is short and inline links `Let it expire`, `Sell grain`, `Deposit margin`.
- **Deadline wall item**: `Option expires · 3 days · $420 at stake` with `Open option`; in the journal, the deadline row becomes a button that opens the option.
- **Receipt**: after either choice, a card in the journal naming the position, gross, premium already paid, net and the next deadline.
- **Primary flow**: (1) notice the `Expires in 3 days` row; (2) open the detail sheet and read the four terms; (3) choose `Decide`; (4) compare the two previews and the scenario table; (5) confirm; (6) read the receipt and the updated row/status.

## Data and server needs

- Add a `marketPositions` projection to `TurnContext` (`protocol.ts`) carrying options: id, crop, kind, side, quantity, strike, premium, mark price/value, expiry day/year, status, and an `enablingTool`.
- Add a per-position preview/dry-run route or extend `PreviewResult.details` so exercise net-after-premium and cash-after are server-computed, not browser arithmetic.
- Include `enablingTool` in the deadline objects already sent to the client (engine provides it) and render it in `JournalPanel`.
- Expose a read-only `records` filter/group by kind with structured fields so `RecordsDialog` can show terms rather than a bare id.
- Redaction: keep premium/mark visible; keep seed and hidden risk inputs out.

## Accessibility

- Keyboard path: row → detail → decide → confirm, with the focus trapped in each dialog (`useFocusTrap` already exists) and returned to the row on close.
- Status is text plus icon, never colour alone; `Put`/`Call` and `open`/`expiring` are written labels.
- The value bar has a text alternative (`current value $120 of $420 premium`); all money uses separators and a currency symbol via `money()`.
- Deadlines are phase/day based, not real-time; `prefers-reduced-motion` removes the receipt rise animation but keeps the status change.
- The decide sheet is a real table with headers, readable in a narrow layout.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] After one option, a student can explain premium, strike, break-even and expiry.
- [ ] The decide sheet shows cash needed, net after premium and what happens if the player does nothing.
- [ ] A missed expiry produces a receipt, not a silent loss.
- [ ] A pledged-asset or covenant block names the reason and the release path.
- [ ] The player can never type a price; terms and marks come from the game.
- [ ] The AI cockpit can replay a model's option decision without changing the farm.

## Core dependencies (out of scope)

- The premium curve, exercise rule and settlement amounts are engine-owned; the UI can only present and preview them.
- Nightly expiry and settlement notices must reach the Inbox and Deadline wall.
- Margin, standing and lien gates must be exposed as structured reasons with an enabling tool.
- A dry-run exercise preview that does not mutate state is an engine/route dependency.
