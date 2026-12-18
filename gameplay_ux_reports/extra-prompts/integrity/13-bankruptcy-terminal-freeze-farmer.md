# Bankruptcy terminal freeze - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with one serious trust defect. The engine's bankruptcy reason is published (`src/_elysia/app/src/protocol.ts:1844-1845`) and shown plainly in the Office Solvency KPI (`src/_astro/src/components/game/office-dialog.tsx:330-339`) and the Integrity desk Money tab (`src/_astro/src/components/game/integrity-desk.tsx:574-589`); `BANKRUPT` is classified as a held guard with the sentence "The farm is out of money; the lender has taken over." (`src/_astro/src/components/game/outcome-banner.tsx:31-71`; `src/_astro/src/game/language.ts:50`); terminal session statuses disable dispatch controls (`src/_astro/src/islands/PlayScreen.tsx:285-290,633-649`); and the run report shows an outcome among score rows (`src/_astro/src/islands/RunDetail.tsx:311-352`). But there is no terminal banner with reason, loan and shortfall on the day it happens, no blocked-action card naming what still works, no three-way snapshot/dispatcher/scoring consistency table, no override probe, no terminal report export, and no "unavailable" outcome state. Worst of all, a bankrupt season is surfaced as `completed` (`src/_astro/src/game/season-recap.ts:100-108`) — exactly the cheerful label the prompt asks to remove.

## What the prompt asks for

- Terminal banner with status, reason, day, final cash and NAV, in plain words on the day it happens.
- All settlement/sale/posting calls frozen; no number moves after the terminal moment.
- Reads and reflection still available, with a blocked-action card saying what still works.
- Live run, persisted snapshot and scoring outcome agree, shown side by side.
- A caller-supplied "completed" cannot override bankruptcy; an override probe names the winner.
- A terminal report with reason, final cash, final NAV and blocked calls.
- Disabled settlement controls visible with their reason and no ledger movement.
- "Unavailable" outcome distinct from "completed" in all three views.
- Keyboard path with the banner's Why and Report actions first; calm tone, no red flash or failure sound; 360 px stacked table.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bankruptcy reason published and shown | partial | partial | no | `src/_astro/src/components/game/office-dialog.tsx:330-339`; `src/_astro/src/components/game/integrity-desk.tsx:574-589` |
| Plain-language BANKRUPT explanation | partial | partial | partial | `src/_astro/src/game/language.ts:50`; `src/_astro/src/components/game/outcome-banner.tsx:31-71` |
| Terminal banner with day, cash and NAV | no | no | no | No terminal banner component; `OutcomeBanner` is per-action, not season-terminal |
| Settlement controls disabled at terminal | partial | partial | partial | `src/_astro/src/islands/PlayScreen.tsx:285-290,385,633-649`; `src/_astro/src/islands/AIScreen.tsx:242-247` |
| Disabled control states its reason | no | no | no | Buttons are disabled by `terminal` with no visible reason text (`PlayScreen.tsx:633-649`) |
| Reads remain open | partial | partial | partial | `src/_astro/src/components/game/day-clock.tsx:36` says reads/previews stay open at Night; no terminal-specific statement |
| Three-way outcome agreement table | no | no | no | Run report shows one outcome row (`src/_astro/src/islands/RunDetail.tsx:321`); `FarmOutcome` includes 'bankrupt' (`src/_elysia/app/src/protocol.ts:63`) |
| Caller override refused / probe | no | no | no | No override probe in `src/_astro/src/game/integrity-plan.ts:347-378` |
| Terminal report with reason and blocked calls | no | no | no | Run report has score/provenance (`RunDetail.tsx:673-713`); no terminal report |
| Bankrupt season not labelled "completed" | no | no | no | `src/_astro/src/game/season-recap.ts:100-108` explicitly treats bankrupt as `completed` |
| Unavailable outcome distinct from completed | no | no | no | `src/_astro/src/game/format.ts:57-58` has the vocabulary; no outcome-specific use |
| Blocked call rows with terminal reason | partial | partial | partial | Generic `action_blocked` telemetry (`src/_astro/src/islands/GameScreen.tsx:589`); no terminal reason on the row |
| New season one clear action | partial | partial | no | `src/_astro/src/game/season-recap.ts:111-115` lists "Start a new season" as a next step |
| Raw code on player surface | no | no | no | `src/_astro/src/components/game/outcome-banner.tsx:611-615` prints `Code: BANKRUPT` |

## Gaps

- **No terminal banner.** There is no component that fires on the terminal moment with reason, loan, shortfall, day, cash and NAV. The nearest surface is a per-action `OutcomeBanner` that classifies `BANKRUPT` as "The guard held" (`src/_astro/src/components/game/outcome-banner.tsx:77-90`), which understates a season-ending event as a routine guard.
- **"Bankrupt" is reported as "completed".** `seasonRecapDue` comments that "the horizon reached or the farm bankrupt — is `completed`" and returns true only for `status === 'completed'` (`src/_astro/src/game/season-recap.ts:100-108`). The run report prints that same outcome (`src/_astro/src/islands/RunDetail.tsx:321`). This is the single strongest gap and a direct trust failure.
- **Disabled controls do not explain themselves.** `PlayScreen` disables phase/action buttons with `busy || dispatching || terminal` (`src/_astro/src/islands/PlayScreen.tsx:633-649`) and guards handlers (`:385`), but no visible "season over" reason accompanies them. The prompt wants the reason on the face of the control.
- **No three-way consistency.** `RunDetail` shows one `Outcome` row from the score (`src/_astro/src/islands/RunDetail.tsx:321`); the snapshot and dispatcher outcomes are not placed beside it. `FarmOutcome` already includes `bankrupt` (`src/_elysia/app/src/protocol.ts:63`), so the data exists to compare.
- **No override probe.** `PROBE_FAMILIES` has no override member (`src/_astro/src/game/integrity-plan.ts:347-378`), so a caller-supplied "completed" cannot be shown losing to bankruptcy.
- **No terminal report or export.** The run report card shows stored score and provenance (`src/_astro/src/islands/RunDetail.tsx:697-710`); there is no reason + blocked-calls report.
- **No "unavailable" outcome state.** An outcome missing from a view would render as "—" (`RunDetail.tsx:232,321`), not an explicit "unavailable" with a reason (`src/_astro/src/game/format.ts:57-58`).
- **Raw code on the surface.** The banner prints `Code: BANKRUPT` at `src/_astro/src/components/game/outcome-banner.tsx:611-615`, violating "no raw tool/code on a player surface".

## Proposed UX

- **Terminal banner (new, reuse OutcomeBanner styling but its own state):** appears on the day the reason exists — "Season ended: bankruptcy — cash was short by $X on the loan payment (day 214)." Include final cash and NAV, a quiet "season over" label, and Why and Report as the first two tab stops. No red flash, no failure sound, no celebration.
- **Blocked-action card:** for every attempted settlement, say what was attempted, why it was blocked and what still works ("You can read the farm, the journal and the report; you cannot post, sell or settle"). Keep disabled controls visible with the reason on their face and focusable so a screen reader reads it.
- **Outcome consistency table (reuse Integrity desk / Records):** three rows — snapshot, dispatcher, scoring — with one worded outcome and an agreement verdict; "unavailable" is its own value in any row. Rename the season-level status from `completed` to `bankrupt` for a bankrupt run, or show both "season finished" and "outcome: bankrupt" distinctly.
- **Override probe (reuse "Try it"):** show supplied `completed` beside resolved `bankrupt` and name the winner; a caller override can never win.
- **Terminal report:** reason, final cash, final NAV and the blocked calls, kept until dismissed or exported; link to the run report for the underlying score.
- **New season:** one clear action that starts a practice or fresh run while keeping the terminal report.
- **AI cockpit:** brief blocked-call rows with the terminal reason; drop the SSE URL on terminal status as it already does (`src/_astro/src/islands/AIScreen.tsx:242-247`); no anthropomorphic "the model gave up".

## Data and server needs

- Publish a terminal projection: `reason` in words, `loan`, `shortfallCents`, `day`, `finalCashCents`, `finalNavCents`, and `blockedCalls: string[]`.
- Publish three named outcomes — snapshot, dispatcher, scoring — with a single resolved verdict and an `unavailable` state; do not collapse bankruptcy into `completed` (`src/_astro/src/game/season-recap.ts:100-108` is the client-side source of the current mislabel and must be fed a truthful status).
- Add an override-probe route returning the supplied outcome, the resolved outcome and the winner.
- Add a terminal-report export with reason, outcomes and blocked calls.
- Keep `bankruptcyReason` on `LedgerDeskView` (`src/_elysia/app/src/protocol.ts:1844-1845`) as the single source; the UI must not invent a reason.
- Privacy: no personal data; loan and shortfall are farm facts.

## Accessibility

- Terminal tone is calm and plain; no red flash, no default failure sound, no motion. The reason is a full sentence naming the loan and amount.
- Outcome agreement is icon + word, never colour alone; "unavailable" is a word in all three rows.
- The report is keyboard navigable; the banner's Why and Report actions come first in tab order; disabled settlement controls stay focusable and read their reason; Escape closes the report and returns focus to the banner.
- Reduced motion: the banner is static; sound is opt-in if used at all.
- At 360 px the three-row outcome table stacks view over outcome with no horizontal scroll; report and new-season buttons are 44 px targets; axe reports no serious/critical violations.
- Remove the raw `Code: BANKRUPT` line (`src/_astro/src/components/game/outcome-banner.tsx:611-615`) from this surface or place it one layer down for the operator.

## Player mental model and learnability

- **Prerequisites:** the student knows a season can end in failure and that debts come due.
- **Likely misconception:** bankruptcy is just a negative balance and play continues. The banner says the season is over and the disabled controls agree; today the `completed` label teaches the opposite.
- **First success:** reading the reason and knowing exactly what still works.
- **Teaching order:** banner → reason → blocked action → three-way consistency → override probe.
- **Safe practice:** none — terminal is terminal — but a practice season can be started in one click.

## Usability risks

- **A settlement still moves cash** — prevention: disabled controls with a reason (`PlayScreen.tsx:633-649` disables but gives no reason); recovery: file the finding.
- **Different outcomes in different views** — prevention: consistency table; recovery: keep all three and report.
- **A caller override wins** — prevention: the override probe shows the resolved outcome; recovery: report the mismatch.
- **Trust risk: a "bankrupt" banner with a score that says completed** — prevention: three-way compare; recovery: the terminal report. This risk is live today via `season-recap.ts:100-108`.
- **Settlement buttons look enabled until clicked** — prevention: visibly disabled with the reason on the face; recovery: the blocked-action card lists what still works.
- **A missing outcome is read as "completed"** — prevention: "unavailable" as its own value in all three rows; recovery: the export names the gap rather than filling it.

## Emotional experience and pacing

- **Before:** resignation — the season was hard.
- **During:** clarity as the reason and remaining options are laid out.
- **After:** closure when all three views agree.
- **Peak and ending:** the peak is the three views agreeing; the ending is a clean final report and an offer to start again. Remove shame and ambiguity — and remove the mislabelled "completed" celebration.

## Juice and feedback moments

- **Terminal banner** (level 1): a quiet static card; reduced motion: same; sound: none.
- **Settlement blocked** (level 1): a firm "closed" stamp; reduced motion: same; sound: none.
- **Three views agree** (level 2, earned): one outcome line across the table; reduced motion: static; sound: one soft tone, opt-in. Never celebrate the bankruptcy itself.

## Open questions

- Should bankruptcy be framed to students as failure, a lesson, or both?
- Should the final NAV be shown at the terminal moment, or only in the report?
- What is the right tone — neutral, supportive, or direct?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bankruptcy reason is shown in plain language at the terminal moment.
- [ ] Settlement calls cannot change cash or ledger after bankruptcy.
- [ ] The snapshot, dispatcher and scoring outcomes agree.
- [ ] A caller-supplied "completed" outcome cannot override bankruptcy.
- [ ] An unavailable outcome says "unavailable", never "completed".
- [ ] The terminal banner names the reason, the loan and the shortfall in one sentence, on the day it happens.
- [ ] Every settlement control after the terminal moment is disabled with a visible reason and moves no numbers.
- [ ] The outcome table shows snapshot, dispatcher and scoring side by side with a worded agreement verdict.
- [ ] The override probe shows the supplied "completed" beside the resolved bankrupt outcome and names the winner.
- [ ] A test would fail if a settlement changed cash after bankruptcy.

## Core dependencies (out of scope)

- Bankruptcy detection, terminal call guards and scoring are engine authority (`src/farmbench`); the UI displays one resolved outcome and never decides it.
- The persisted terminal snapshot belongs to the store; the table compares what it says with the live and scored values.
- The terminal projection, three-way outcomes, override probe and report need server publication; today only one reason string and one outcome row are projected.
- If the terminal outcome is not published, the report keeps an honest unavailable state (`src/_astro/src/game/format.ts:57-58`).
