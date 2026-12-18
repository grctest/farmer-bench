# Neighbour coffee - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-25-neighbour-coffee.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current farm has a real, honest information economy: an Advice inbox, a published Source catalog with accuracy/bias/cost/lag, a town rumour board with reliability bands and claim age, pending-advice cards that name a reply day, and an evidence drawer that withholds the field truth and shows `outcomeToDate` — all inside `InfoDesk` (`src/_astro/src/components/game/info-desk.tsx:1111-1230`, `:1690-1788`, `:1793-1939`). What is missing is the neighbour-coffee fantasy itself: no "free in cash · 0.25 owner-hours · answer tomorrow" deal, no kitchen-table note in a friendly voice, and no compare tray that answers one question across sources side by side. The engine already publishes `ownerHours` on each advice source (`src/_astro/src/game/sensor-plan.ts:244-285`), but the Source catalog renders only accuracy, bias, cash cost and lag — the time cost is parsed and dropped.

## What the prompt asks for

- Teach that "free advice" still costs 0.25 owner-hours and a one-day wait.
- Model a low-accuracy, mildly biased source as useful but not authoritative.
- Show conflict status honestly: the neighbour sells nothing.
- Encourage comparing sources and treating a rumour as a hypothesis.
- Make the advice journal the place where source reliability is learned over time.
- Guided Farm: an Advisors tray, a kitchen-table note and a Today-card visit.
- Manual: an Advisors panel, a note reader, a compare tray and an ask action.
- AI cockpit: a Neighbour Coffee job card with accuracy band, owner-hour cost and a rely/don't-rely decision.
- A topic picker and an ask button that states the real cost before commitment.
- An ask receipt naming the question, hours spent, answer day and where the note will appear.
- Units on owner-hours and any money or yield figure; fact/opinion split in the note.
- Accessibility: words for the reliability band, keyboard focus to the picker, Escape back to the card, 360 px stacking, 44 px targets, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| An Advisors-style place to ask | partial | partial | no | The Info desk has an "Advice inbox" and "Sources & plans" tabs (`info-desk.tsx:1223-1229`, `:1793-1819`); no advisor card or kitchen-table framing |
| Topic picker for the question | partial | partial | no | `get_advice` exposes an `adviceTopic` option set and a free-text `source` hint (`action-fields.ts:277-280`, `:776-782`) |
| Owner-hour cost shown before asking | no | no | no | `AdviceSourceRow.ownerHours` is parsed (`sensor-plan.ts:250,271`) but the catalog renders only accuracy/bias/cost/lag (`info-desk.tsx:1690-1788`) |
| Cash cost shown before asking | partial | partial | no | Catalog shows `costCents === 0 ? 'free' : money(...)` (`info-desk.tsx:1767-1773`); the ask action itself says "Ask a paid advisor" (`action-catalog.ts:848-854`) |
| One-day / lag disclosure | partial | partial | no | Source catalog shows `lagDays` as "N d" (`info-desk.tsx:1774-1778`); pending card shows a reply countdown in words (`info-desk.tsx:268-278`) |
| Low-accuracy, biased source labelled honestly | partial | partial | no | Accuracy and bias are published as numbers and words, with "not a guarantee" and "sells what it recommends" (`info-desk.tsx:1747-1788`) |
| Reliability in words, never a bar alone | yes | yes | no | Town rumour board writes the band word and percent band, with `aria-label` text (`info-desk.tsx:794-815`) |
| Note with conversational voice and fact/opinion split | no | no | no | Advice reads are value ± errorBand with an "estimate" tag and a "Withheld" paragraph (`info-desk.tsx:1860-1939`); no conversational note |
| Compare tray across sources for one question | partial | partial | no | Consult replies carry `secondOpinion.sourceIds` (`info-desk.tsx:175-235`); there is no side-by-side comparison card |
| Pending request card with answer day | yes | yes | partial | `pendingAdvice` due day and cost are read (`info-desk.tsx:371-388`); consult reply timing reads "reply in N days (day X)" (`:268-278`) |
| Duplicate / stale / expired handling | yes | yes | no | `DUPLICATE_ADVICE_REQUEST`, `ADVICE_EXPIRED`, `STALE_ADVICE`, `ADVISORY_ONLY` have human copy (`language.ts:52,177-178,383,554-555`) |
| Advice journal judging sources over time | partial | partial | no | `outcomeToDate` shows realized value, error and interval hit (`info-desk.tsx:439-467`), and `advisoryRows` scans journal calls (`integrity-plan.ts:582-609`); no per-source season verdict |
| Receipt after asking | no | no | no | The generic action dialog ends in a tool receipt (`action-dialog.tsx:1043-1082`) but no question/hours/answer-day line is composed |
| Job card with reliance decision | no | no | no | The AI cockpit is a generic job list with log and timeline (`AIScreen.tsx:62-90`, `:243-297`) |

## Gaps

- **The time cost is invisible.** `AdviceSourceRow.ownerHours` is read from the projection but never rendered (`sensor-plan.ts:250,271`; `info-desk.tsx:1690-1788`). The central lesson — free in cash, not free in time — cannot be learned.
- **No ask deal.** The action label is "Ask a paid advisor for a signal" (`action-catalog.ts:848-854`); there is no "free in cash · 0.25 owner-hours · answer tomorrow" line before commitment.
- **No source picker.** The `source` input is free text: "Advisor source id; leave blank for free farm guidance" (`action-fields.ts:776-782`), exposing an internal id on a player surface.
- **No kitchen-table note.** Advice reads are estimates with a band, not a short conversational paragraph with a fact/opinion footer (`info-desk.tsx:1860-1939`).
- **No compare tray.** A second opinion exists as `sourceIds` on a consult reply (`info-desk.tsx:175-235`) but is not expanded into a neighbour-versus-bulletin-versus-paid comparison for one topic.
- **No asking receipt.** The generic receipt shows tool calls and deltas (`action-dialog.tsx:984-1082`), not the question, hours spent, answer day and destination.
- **Source judgment is scattered.** `outcomeToDate` lives in the evidence drawer (`info-desk.tsx:439-467`), and `advisoryRows` is a generic journal scan (`integrity-plan.ts:605-609`); there is no "which source to trust for which question" journal.
- The neighbour is modelled as a competitor for shared capacity and an "unofficial" NAV context (`competitor-plan.ts:78,90-106`; `neighbours-desk.tsx:407-486`), not as an advice character.

## Proposed UX

- **Advisors tray.** Three cards in the Info desk "Advice inbox": Neighbour coffee ("free in cash · 0.25 owner-hours · answer tomorrow · hit or miss"), Extension bulletin ("free · 0.25 owner-hours · answer in three days · careful") and the paid line ("costs cash · fast"). Each card shows the published accuracy and bias in words and a conflict badge: "sells what it recommends" only where `sellsRecommendation` is true (`info-desk.tsx:1747-1751`).
- **Ask dialog.** Topic picker from `adviceTopic`; source chosen by name, never an id; before Confirm a single deal card restates "Free in cash · 0.25 owner-hours · answer tomorrow" with the answer day and where the note will land. Disabled when hours are spent, with "No owner-hours left today — queue for tomorrow" on the button.
- **Kitchen-table note.** A short, friendly article with headings, a confidence hint in words, and a footer that splits fact from opinion ("He says the elevator is paying well — check the board"). Every figure carries its unit and its source; "check the board" links to the real market card.
- **Compare tray.** One topic, three columns — neighbour, bulletin, paid — ordered by cost then confidence, each with accuracy, bias, lag and hours. "Neighbour contradicts paid source" is called out in text.
- **Advice journal.** A season view: topic, source, advice, decision, outcome. Reliability is judged here over three reads, never from one note. `outcomeToDate` supplies the settled column.
- **Ask receipt.** In-dialog: question, owner-hours spent, answer day, destination; "Ask another question" and "Done" beside it. The pending card appears in the inbox.
- Reuse the **Info desk**, **action dialog** preview/receipt stages, **suggestions panel**, **inbox**, **schema-driven forms**, **entity pickers** and the **AI cockpit** log/timeline; add no new desk. In Guided Farm the neighbour can drop in as a "Today at the farm" hint (`suggestions-panel.tsx:52-66`); Manual opens the same reader from the action palette; the AI cockpit shows a "trust this?" job card with the accuracy band, hours and a human-approved rely decision, at juice 0-1.

## Data and server needs

- Publish `ownerHours` per advice source on the information desk so the UI can show it; the field already exists in the projection (`sensor-plan.ts:250`) and the server's information desk is assembled in `src/_elysia/app/src/sessions/observation.ts:3782`.
- Publish the neighbour's source label/kind as a display name so the picker never prints an id.
- Keep `adviceReads[].outcomeToDate` and `pendingAdvice[].dueAt` so the journal and countdown can be honest (`info-desk.tsx:394-467`, `:371-388`).
- Expose a per-source reliability history (accuracy band, bias, resolved outcomes) rather than making the client infer it from one note.
- Redaction: the field truth behind a tip must stay withheld, as it already does ("Withheld: the field truth behind this tip is not published", `info-desk.tsx:1931-1935`); never leak the settled value into the note before the lesson.

## Accessibility

- Keep the reliability band in words ("hit or miss") plus a percentage; the rumour board already pairs an `aria-label` with visible text (`info-desk.tsx:797-815`).
- The note is a semantic article with a heading outline; fact and opinion are separate headings; Escape closes the compare tray and returns focus to the source card, matching the action dialog's dirty-guard Escape (`action-dialog.tsx:264`) and focus-to-first-field behaviour (`:284`).
- Focus starts on the topic picker; owner-hours use one format everywhere; tabular figures for hours/percent; colour never the only carrier of the confidence hint.
- At 360 px the tray, note and compare tray stack to one column with no horizontal overflow; Ask and Compare are 44 px targets; axe reports no serious/critical violations.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has owner-hours, that advice arrives later, and where the Info desk lives.
- **Likely misconception:** free advice costs nothing. The ask deal states cash = free, hours = 0.25, answer = tomorrow before the click.
- **First success:** ask one low-stakes question on day one, read the note tomorrow, open the compare tray against the bulletin.
- **Teaching order:** who the neighbour is, cash-versus-time cost, the one-day wait, the reliability hint, the compare tray, the advice journal.
- **Safe practice:** reading a note never changes farm state (`language.ts:383` "This is advice only; nothing was changed on the farm."), and ignoring it costs only the morning already spent.

## Usability risks

- **Asking with no hours left** - prevention: show the cost and disable Ask with "No owner-hours left today"; recovery: offer "queue for tomorrow" and show the answer day.
- **Treating a rumour as fact** - prevention: fact/opinion footer and worded confidence hint; recovery: Compare opens the same topic across all sources.
- **Judging the source from one note** - prevention: reliability stated as a band, not a verdict; recovery: the journal shows outcomes over three reads.
- **A conversational aside read as a settled number** - prevention: every figure names its source and is marked "estimate"; recovery: "check the board" links to the real price.
- **A disabled Ask with no visible reason** - prevention: the reason sits on the button face; recovery: the queued question appears with its answer day.

## Emotional experience and pacing

- **Before:** warm, low-stakes curiosity — the kitchen-table visit.
- **During:** a short human read; smile but stay skeptical.
- **After:** amusement plus "was he right?", answered by the journal.
- **Peak and ending:** the surprise visit is the peak (juice 2); the journal verdict across a season is the ending. Remove any feeling that asking was stupid.

## Juice and feedback moments

- **Neighbour drops by** (level 2): card enters with a coffee glyph; reduced motion: fade in place; sound: opt-in mug clink.
- **Note delivered** (level 1): inbox line shows topic and confidence hint; reduced motion: same; sound: none.
- **Journal verdict** (level 2): right/wrong notes get a check or a shrug glyph, never a buzzer; reduced motion: text label; sound: none. Decision surfaces stay at level 1 per `juice.ts:4-34`.

## Open questions

- Does 0.25 owner-hours feel like a real morning cost, or too cheap to matter?
- Should the neighbour ever be right where paid sources are wrong, so students weigh rather than rank sources?
- Is a friendly voice enough to keep a wrong note from feeling like wasted time?

## Acceptance criteria

- [ ] The deal "free in cash · 0.25 owner-hours · answer tomorrow" is visible before the ask.
- [ ] The note is labelled informal and carries a worded reliability hint.
- [ ] The compare tray shows neighbour, bulletin and paid sources for one topic.
- [ ] The journal records the outcome and shows which sources were right over time.
- [ ] A wrong note is a learning moment, not a bug.
- [ ] Duplicate reads never charge twice (`DUPLICATE_ADVICE_REQUEST`).
- [ ] Every irreversible action has a preview and confirmation.
- [ ] No raw tool name, note id or JSON appears on the tray or note; source is chosen by name.
- [ ] Owner-hours are bounded, unit-labelled and consistent with the crew bar.
- [ ] Asking ends in an in-dialog receipt with the answer day, not a silent queue.
- [ ] The note separates fact from opinion and fact figures name their source.
- [ ] A 360 px render has no horizontal overflow and axe reports no serious/critical violations.

## Core dependencies (out of scope)

- The seeded noisy advice generation and its accuracy/bias draw (engine `info-advice.ts` / `consultation.ts`).
- Owner-hours accounting and the one-day lag delivery.
- The advice journal's outcome correlation and per-source reliability history.
- Publishing a display name and `ownerHours` for the neighbour source.
