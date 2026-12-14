# Fidelity level - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/10-fidelity-level-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine applies deterministic Full / Noisy / Delayed / Missing projections with disclosure notes and the lens can be chosen at run setup and read in the run manifest, but the playing desk has no lens badge, no popover, no compare drawer, no noisy or delayed styling and no missing-slice notice; the observation's own `observability` metadata is never read.

## What the prompt asks for

- The player always knows whether the view is Full, Noisy, Delayed or Missing.
- The Full view matches the raw observation with no extra or missing rows.
- Noisy values wobble, but ids, counts and state do not.
- A delayed feed never shows a record dated after the simulated current day.
- Removed records under Missing do not desync totals, counts or derived fields.
- An action taken under any fidelity settles against the same underlying farm.
- The player can compare the same moment under two fidelities and see exactly what changed.
- A fidelity badge sits in the desk header with a "what this lens changes" popover.
- Noisy values are styled distinctly; a delayed feed carries a date line; a missing slice says so; the day recap notes the lens.
- Manual has a fidelity picker in session setup plus a "show raw values" toggle.
- The AI job view records the level, the slices rewritten, the records delayed or removed, and confirms the settlement hash is unchanged.
- A mismatch report is attached to the day and the lens, and a hidden slice never becomes a zero.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lens labelled on affected surfaces | no | no | partial | The Hud hardcodes "Standard · scored" (`farm-summary.tsx:39`); the AI run setup has an Observability select (`AIScreen.tsx:608-625`), the Settings page prints the configured value (`SettingsScreen.tsx:80-88`), and the run manifest shows `observabilityLevel` (`RunDetail.tsx:261-268`) |
| Full view is exact | partial | partial | partial | `applyObservability` returns the observation unchanged at `full` (`observability.ts:186-190`); the dashboard never states which lens produced the context it shows |
| Noise stays cosmetic | partial | partial | no | Noisy perturbs moisture, temperature, GDD, herd health and feed reserve while preserving ids (`observability.ts:100-150`, `317-327`), but it also appends a synthetic ambiguity alert, changing the alert count (`151-165`) |
| Delayed never shows the future | partial | partial | no | Current-day notices, postings, events and transcript are withheld (`observability.ts:213-241`, `282-290`); the UI shows no date line or explanation |
| Missing stays consistent | partial | partial | no | Records are removed and disclosed in notes (`observability.ts:243-277`, `391-415`); the main observation rewrites `fieldCount`, `workOrderCount` and `noticeCount` to visible lengths (`270-277`) while generic read data keeps original totals (`registry projectValue`, `observability.ts:432-437`) |
| Settlement shared across lenses | partial | partial | no | The lens transforms only projected read data (`dispatcher-transcript.ts:63-97`), so state and settlement are untouched; nothing in the UI shows that receipt comparison |
| Compare two fidelities | no | no | no | No compare drawer or raw-values toggle |
| Popover explaining the lens | no | no | no | No popover; `observability.notes` from the engine (`observability.ts:199-204`, `232-240`) are discarded |
| Noisy styling | no | no | no | Numbers are formatted normally; no dotted underline or "±" marker |
| Delayed date line | no | no | no | No "showing up to day 119" line |
| Missing-slice notice | no | no | no | A hidden slice is simply absent, never explained |
| Day-recap fidelity note | no | no | no | The recap lists only cash, messages, alerts, deadlines and the clock (`feedback.ts:76-98`) |
| Fidelity picker in session setup | no | no | partial | Guided has no lens control; Manual's setup has none (`PlayScreen.tsx:136-400`); the AI run form does (`AIScreen.tsx:608-625`) |
| Report a mismatch | no | no | no | No report affordance anywhere |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `TurnContext` carries no fidelity field (`protocol.ts:1191-1218`), and `context.observation` is `unknown` (`protocol.ts:1194`), so the `observability` metadata the engine attaches (`observability.ts:196-204`) never reaches a component.
- `src/_astro/src/components/game/farm-summary.tsx:39` hardcodes "Standard · scored" - a badge that asserts a lens and a scoring status it cannot know, in a world with one realism ruleset.
- No component distinguishes a perturbed number: `market-depth.tsx`, `finance-desk.tsx` and the Hud render numbers identically regardless of lens.
- A delayed view silently omits today's postings, events and notices with no date line or note (`observability.ts:213-241`).
- A missing view silently drops fields, herds, lots and records with no notice that something is hidden rather than absent (`observability.ts:243-277`).
- The compare drawer has no data source: only the latest context is served (`manager.ts:619-621`), and no raw full snapshot is kept client-side.
- `src/_elysia/app/src/sessions/manager.ts:516-519` omits the `missing` level when creating the tool session while still recording it in the manifest (`1108-1118`) - the selected lens may not be the applied lens; this needs verification.
- Scenario runs refuse the `missing` level (`scenario-library.ts:663-666`), so a student cannot meet every lens through a scenario.
- The AI job view shows logs and a timeline only (`AIScreen.tsx:806-838`); no settlement hash, rewritten slice or delayed/removed count is recorded.

## Proposed UX

- **Fidelity badge** in the desk header next to the day and phase: "Full view", "Noisy view", "Delayed feed" or "Missing records", each with an icon and a one-line meaning - "numbers wobble, the farm does not".
- **Popover** on the badge: two short lists, What changes (values / dates / visibility) and What never changes (state, ids, counts, settlement), with the engine's own notes in plain language and a link to the run's manifest entry.
- **Noisy styling:** perturbed numbers get a dotted underline and a "±" marker with a tooltip "noisy reading"; counts and ids are never marked because they never change.
- **Delayed feed:** a header line "Showing up to day 119" and a per-row date where a row is older than the clock; today's withheld activity is a named empty state, not a blank card.
- **Missing-slice notice:** "Cash flow is hidden in this view. The farm still has cash." on each affected card, with "3 records omitted" from the engine's disclosure.
- **Compare drawer:** split view of the same card under the current lens and Full, changed rows highlighted, focus trapped and restored on close.
- **Day-recap fidelity note:** one line naming the lens and any slice that was hidden or delayed that day.
- **Primary flow:** notice the badge -> open the popover -> work the day -> see a marked value or a notice -> compare with Full -> confirm the farm is unchanged -> act with the normal preview.
- **Manual:** a fidelity picker in session setup, and a "show raw values" toggle that reveals unperturbed numbers for inspection only.
- **AI cockpit:** job view records the level, the slices rewritten, records delayed or removed, and confirms the settlement hash matches Full.

## Data and server needs

- Add `fidelity` (or `observability`) to `TurnContext.session` with `{ level, notes, reportKey }` from the engine (`observability.ts:196-204`), plus the ruleset label so the Hud stops hardcoding it (`farm-summary.tsx:39`).
- Expose per-slice disclosure: rewritten slices, delayed records, removed records, omitted counts - either structured in the observation projection or as a `desks` entry.
- Provide a raw Full observation for comparison: a `full` read on demand through the existing read tool path, or a bounded comparison endpoint; never recompute noise in the client.
- Keep the settlement receipt and its hash in `TurnResultView.details` so the compare can show identical outcomes across lenses.
- Fix or document `manager.ts:516-519` so the `missing` level is either applied or explicitly unsupported in interactive sessions.
- Type the observation metadata instead of leaving `observation: unknown` (`protocol.ts:1194`).
- The AI job view needs the lens and slice accounting in the job event stream, not scraped from logs.

## Accessibility

- The badge and popover are keyboard reachable; the compare drawer traps focus and restores it (`useFocusTrap`).
- Noisy, delayed and missing are icon plus text, never colour alone.
- Perturbed numbers keep their units and tabular figures so a wobble never shifts layout.
- Reduced motion removes the compare highlight animation (`global.css:216-226`).
- "Fidelity" is explained as "how clear this view is" on first use, with a glossary entry.
- A missing-slice notice is announced politely and never replaces the card's remaining content.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm state is separate from what they see on screen.
- **Likely misconception:** "A missing number means zero." The missing-slice notice and the compare drawer teach that absent means hidden, not gone.
- **First success:** spotting a noisy value, comparing it with Full, and confirming the farm is unchanged.
- **Teaching order:** Full -> badge -> popover -> Noisy -> Delayed -> Missing -> compare.
- **Safe practice:** practice exists only on the Manual session setup (`PlayScreen.tsx:136`, `400`); changing lenses never changes the farm, and the compare drawer is always available there.

## Usability risks

- **A perturbed number is taken as settled** - prevention: dotted underline plus "±" marker and the badge; recovery: compare with Full.
- **A delayed feed is read as current** - prevention: the header states the feed's day and every row carries its date; recovery: the compare drawer.
- **A missing slice becomes a silent zero** - prevention: the card says "hidden in this view" and the total says unavailable rather than a wrong number; recovery: switch to Full.
- **Trust risk: the player believes the lens changed the farm** - prevention: the popover's "never changes" list and the identical settlement receipt; recovery: the receipt comparison.

## Emotional experience and pacing

- **Before:** curiosity about how the farm feels through a blurry lens.
- **During:** mild productive uncertainty - the player has to reason rather than read perfect numbers.
- **After:** confidence that the farm held steady underneath.
- **Peak and ending:** the peak is a good decision made from imperfect information; the ending is the identical receipt under two lenses. Remove the fear that the lens is cheating the player.

## Juice and feedback moments

- **Lens change** (level 1): the badge swaps and cards settle into their new styling; reduced motion: instant swap; sound: none.
- **Compare reveal** (level 2): changed rows highlight side by side; reduced motion: static highlight; sound: none.
- **Identical settlement under two lenses** (level 3): the two receipts line up with a check; reduced motion: static check; sound: quiet chime, opt-in.

## Open questions

- How much noise is instructive before it feels unfair?
- Should the player lift the lens mid-day, or is the session fixed for fairness?
- Is "fidelity" the right word for students, or should it be "view clarity"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The fidelity badge names the current lens on every affected surface, and no badge asserts a lens it does not know.
- [ ] The Full view matches the raw observation exactly.
- [ ] Noisy values never change state, ids or counts.
- [ ] A delayed view never shows a record dated after the current day, and says how far behind it is.
- [ ] A missing view never desyncs totals, counts or derived fields, and discloses what it hid.
- [ ] An action under any lens settles against the same underlying state as Full, shown by identical receipts.
- [ ] The compare drawer shows the same card under the current lens and Full.

## Core dependencies (out of scope)

- The perturbation rules for each fidelity level are engine-owned.
- Which slices each level rewrites is engine contract; the count rewrite and the synthetic noisy alert are engine decisions to review there.
- The raw observation and the settlement are engine outputs; the UI displays both and never recomputes them.
- If a lens changes state or settlement, that is an engine fix, not a UI disclaimer.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `TurnContext` carries no fidelity field (`protocol.ts:1191-1218`), and `context.observation` is `unknown` (`protocol.ts:1194`), so the `observability` metadata the engine attaches (`observability.ts:196-204`) never reaches a component.
  - `src/_astro/src/components/game/farm-summary.tsx:39` hardcodes "Standard · scored" - a badge that asserts a lens and a scoring status it cannot know, in a world with one realism ruleset.
  - No component distinguishes a perturbed number: `market-depth.tsx`, `finance-desk.tsx` and the Hud render numbers identically regardless of lens.
  - A delayed view silently omits today's postings, events and notices with no date line or note (`observability.ts:213-241`).
  - A missing view silently drops fields, herds, lots and records with no notice that something is hidden rather than absent (`observability.ts:243-277`).
  - The compare drawer has no data source: only the latest context is served (`manager.ts:619-621`), and no raw full snapshot is kept client-side.
  - `src/_elysia/app/src/sessions/manager.ts:516-519` omits the `missing` level when creating the tool session while still recording it in the manifest (`1108-1118`) - the selected lens may not be the applied lens; this needs verification.
  - Scenario runs refuse the `missing` level (`scenario-library.ts:663-666`), so a student cannot meet every lens through a scenario.
  - The AI job view shows logs and a timeline only (`AIScreen.tsx:806-838`); no settlement hash, rewritten slice or delayed/removed count is recorded.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
