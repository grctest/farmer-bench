# View fidelity lens - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/10-fidelity-level-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the strongest evidence is a label, not an experience. The four published levels exist as a typed union in `src/_elysia/app/src/protocol.ts:74` and the engine's read-only projection is selected at job start in `src/_astro/src/islands/AIScreen.tsx:531-543`, while `src/_astro/src/components/game/farm-summary.tsx:283-296` renders a `fidelity:` badge inside a collapsed Run-details disclosure and a generic warning line at `:371-378`. A separate, genuinely strong evidence surface now exists — `LensLibrary` in `src/_astro/src/components/game/lens-library.tsx:192-312`, reached from Office → Integrity (`src/_astro/src/components/game/integrity-desk.tsx:1917`) and served by `/api/reference/lenses` (`src/_elysia/app/src/routes/lenses.ts:15-22`) — but it reconciles a *different* lens: committed careful/control arm hashes and NAV deltas, not the full/noisy/delayed/missing observation projection. Nothing marks a perturbed number, dates a delayed row, names a hidden slice, offers a compare-to-Full drawer, or compares receipts across lenses. Per mode policy, this is an observability/evidence feature: the honest home for most of it is the AI cockpit (juice 0-1) and the evidence views (juice 0), not Guided Farm celebration.

## What the prompt asks for

- The player always knows whether the view is Full, Noisy, Delayed or Missing, with the badge visible on every affected surface.
- Full matches the raw observation exactly; noise stays cosmetic, never touching ids, counts or state.
- Delayed never shows a record dated after the simulated current day; missing never desyncs totals or derived fields.
- An action taken under any fidelity settles against the same underlying farm.
- A popover explains "what this lens changes" versus "what it never changes".
- Noisy values carry a subtle marker but hide the settled value in normal play.
- The delayed feed carries its own date line; a missing slice says "hidden in this view", never zero.
- A compare drawer shows the same card under the current lens beside Full, with changed rows highlighted.
- Manual has the lens picker plus an expert "show raw values" toggle that resets each session.
- The preview's cost line is labelled as coming from the true state, identical under every lens.
- Every action ends in a receipt, and the compare drawer can show the Full receipt beside it; any difference is a finding.
- The AI cockpit records the level, rewritten slices, delayed/removed records and an unchanged settlement hash.

## Current UX support

Legend: **yes** = a working player-facing surface exists; **partial** = raw data, a badge or a generic form exists but not the described experience; **no** = nothing renders it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lens named on screen | partial | partial | partial | `fidelity:` badge lives in a collapsed Run-details disclosure (`src/_astro/src/components/game/farm-summary.tsx:283-296`); config reports observability read-only (`src/_astro/src/islands/SettingsScreen.tsx:129-132`) |
| Published four-level set | partial | partial | partial | Typed union `full/noisy/delayed/missing` (`src/_elysia/app/src/protocol.ts:74`); bare-word select in Advanced (`src/_astro/src/islands/AIScreen.tsx:531-543`) |
| Full is exact | partial | partial | no | Engine projection returns the input unchanged for `full`; client only displays the label (`src/_astro/src/components/game/farm-summary.tsx:283-296`); see Core dependencies |
| Noise is cosmetic only | partial | partial | no | Engine perturbs read-only values; client marks nothing, so ids/counts are indistinguishable from perturbed numbers (`src/_astro/src/components/game/farm-summary.tsx:371-378`) |
| Delayed shows no future | partial | partial | no | Generic warning says records are "withheld, noisy or delayed" but shows no date line (`src/_astro/src/components/game/farm-summary.tsx:371-378`) |
| Missing stays consistent | partial | partial | no | Warning states "a missing value is not zero" (`src/_astro/src/components/game/farm-summary.tsx:374-376`); no card names a hidden slice |
| Settlement is shared | partial | partial | no | Preview route runs against the live session (`src/_elysia/app/src/routes/sessions.ts:144-159`); no receipt compares lenses |
| Popover: changes / never changes | no | no | no | Only a tooltip on the badge (`src/_astro/src/components/game/farm-summary.tsx:292`); no two-list popover |
| Noisy marker (± / dotted underline) | no | no | no | Perturbed numbers render identically to settled ones; no component reads perturbation metadata |
| Delayed date line / per-row dates | no | no | no | No header or row date derived from the observation projection (`src/_elysia/app/src/sessions/observation.ts:1-40`) |
| Missing-slice notice | no | no | no | A hidden slice simply disappears from the desk; no named notice |
| Compare with Full drawer | no | no | no | No two-column comparison exists; the only "compare" is re-running a job |
| Manual raw-values toggle | no | no | no | Lens is chosen at job start (`src/_astro/src/islands/AIScreen.tsx:531-543`); no raw toggle, no per-session reset |
| Receipt comparison | no | no | no | Receipts render as itemised detail rows (`src/_astro/src/components/game/outcome-banner.tsx:596-609`); no Full copy beside them |
| Evidence reconciliation ledger | n/a | n/a | partial | `LensLibrary` reconciles careful/control arm hashes and NAV deltas with `match/mismatch/unsupported/not-replayed` verdicts (`src/_astro/src/components/game/lens-library.tsx:37-53,192-253`) — a different lens, but a strong pattern to reuse |
| Day-recap fidelity note | no | no | no | The recap reads client delta lines only (`src/_astro/src/components/game/day-recap-dialog.tsx:268-310`) |

## Gaps

- `src/_astro/src/components/game/farm-summary.tsx:283-296` is the only player-facing fidelity label and it sits inside a collapsed details block, so the lens is invisible during normal play. The accessible name is `fidelity: noisy`, not the prompt's "View fidelity: Noisy".
- `src/_astro/src/components/game/farm-summary.tsx:371-378` collapses all three imperfections into one sentence, distinguishes neither noisy from delayed from missing, and names no affected card.
- `src/_elysia/app/src/protocol.ts:1101` types `SessionView.observability` as a loose `string` even though the typed union exists at `:74`; the client cannot switch exhaustively on the level without casting.
- `src/_astro/src/islands/AIScreen.tsx:531-543` offers the four levels as bare words in a collapsed Advanced block with no explanation of what each changes or that settlement is unaffected.
- No component in `src/_astro/src` reads per-record perturbation metadata; nothing can render a dotted underline, a `±` marker, a delayed row date, or an omission count.
- Compare drawer, raw-values toggle, mismatch report and day-recap fidelity note are all absent from the current tree; a search of the client surfaces finds no such control.
- `src/_astro/src/components/game/lens-library.tsx:192-253` proves the team can build a rigorous, bounded reconciliation ledger — but it is wired to a committed counterfactual artifact (`src/_elysia/app/src/lens-evidence.ts:23`), not to a live run's fidelity projection. The "which lens am I looking through" question is therefore still unanswered at the point of action.

## Proposed UX

Because this is an observability/evidence feature, put the primary surface in the AI cockpit and the evidence desk; Guided Farm gets only a quiet badge, and Manual gets an inspector. No new desk is required — reuse the farm-summary header, the existing `LensLibrary` reconciliation pattern, the plan queue and the action-dialog receipt.

- **Fidelity badge (Guided Farm, always visible):** a compact chip in the desk header, "Noisy view · numbers wobble, the farm does not", with icon plus text. Selecting it opens a popover. It is a `Badge` over the published level from `ObservabilityLevel`, not a free string.
- **Popover:** two short lists — "This view changes: values / dates / visibility" and "It never changes: ids, counts, state, settlement" — plus Compare with Full and Report a mismatch actions. Read-only when the session is full.
- **Noisy styling:** dotted underline plus a `±` marker on projected values that carry perturbation metadata, with the unit preserved and the settled value withheld in normal play. The marker is in the accessible name, not only a tooltip.
- **Delayed feed:** a header line "Showing up to day 119", each row stamped with its own date, and an empty list that reads "delayed, not empty" rather than blank.
- **Missing slice:** the affected card is replaced by "Cash flow is hidden in this view. The farm still has cash." with a Compare action; remaining totals that cannot reconcile read "total unavailable in this view", never zero.
- **Compare drawer:** two columns, current lens and Full, with a sticky lens header per column when stacked and changed rows highlighted and labelled inline. It traps focus and restores it to the badge. At juice 0-1 the highlight is a static outline, not a celebratory animation.
- **Raw-values toggle (Manual):** an expert toggle, off by default and reset each session, with a persistent "raw" marker on every revealed number so it never becomes the default reading.
- **Preview and receipt:** the action dialog's cost line reads "from the true state — same under every lens". Each action ends in the normal receipt (`outcome-banner.tsx:596-609`); the compare drawer can place the Full receipt beside it and stamp any difference "finding", never silently retry.
- **AI cockpit job view:** reuse the `LensLibrary` verdict-row pattern (`lens-library.tsx:37-53`) to list level, rewritten slices, delayed/removed record ids and an unchanged-settlement check. Keep it level 0 — text badges and monotonic hashes, no motion.
- **Primary flow:** badge → popover → work the day → spot a marked value → compare → act on the true-state preview → compare the two receipts.

## Data and server needs

- Type `SessionView.observability` as `ObservabilityLevel | null` (`protocol.ts:1101`) rather than `string`, so the client can enumerate all four levels without a cast.
- Carry the observation's fidelity metadata — level, which fields were perturbed, which rows were delayed and their dates, which slices were omitted with an omission count — through the server observation projection (`src/_elysia/app/src/sessions/observation.ts:1-40`) into `TurnContext`. The client must display markers, never recompute them.
- Publish a compare projection that returns the same turn under the current lens and Full, with both receipts and a settlement hash, so "identical under every lens" is checkable rather than asserted.
- Keep the fidelity level in the session view and the day recap so the recap note and Manual toggle can read it.
- Redaction: the level and section names are not seed-bearing and are safe to publish; `redact.ts:40` already treats `observability` as non-secret config. Individual seed values and terminal hashes stay behind existing digest rules.

## Accessibility

- The badge and popover are keyboard reachable; the compare drawer traps focus and returns it to the badge on close, with Escape as an exit.
- Noisy, delayed and missing are icon plus text, never colour alone; the dotted underline is never the only carrier.
- Perturbed numbers keep their unit and `tabular-nums`; the `±` marker is part of the accessible name.
- Reduced motion turns the compare highlight into a static outline; `fb-rise` is already suppressed under `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-217`) and by the manual setting (`:263`).
- "Fidelity" is explained as "how clear this view is" on first use.
- At 360 px the popover and the stacked compare drawer are single-column with no horizontal overflow, sticky column headers retain the lens name, and every control keeps a 44 px target.
- Axe reports no serious or critical violations with the drawer open; the badge's accessible name is "View fidelity: Noisy" and matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the player knows the farm state is separate from what the screen shows, and that a read-only view can be imperfect without changing the farm.
- **Likely misconception:** "a missing number means zero." The missing-slice notice and the compare drawer teach that absent means hidden, not gone.
- **First success:** spotting a `±`-marked value, comparing it with Full, and confirming the farm and the receipt did not change.
- **Teaching order:** Full → visible badge → popover → Noisy → Delayed → Missing → compare drawer. Introduce one imperfection at a time; the AI cockpit and evidence views are read-only throughout.
- **Safe practice:** practice mode; changing lenses never changes the farm, and the compare drawer is always available.

## Usability risks

- **A perturbed number is taken as settled** — prevention: dotted underline plus `±` marker and unit; recovery: compare with Full.
- **A delayed feed is read as current** — prevention: "showing up to day N" header and per-row dates; recovery: the compare drawer shows the true date.
- **A missing slice becomes a silent zero** — prevention: "hidden in this view" copy on the named card; recovery: switch to Full.
- **Trust risk: the player believes the lens changed the farm or the price** — prevention: the popover's never-changes list and a preview line labelled "from the true state"; recovery: line-for-line receipt comparison, with any difference stamped a finding.
- **Disabled-option risk: Compare with Full is unavailable on a full-fidelity session** — prevention: the button is disabled with the visible reason "already the Full view"; recovery: switch lens in session setup to enable it.
- **The compare drawer hides which column is which on a phone** — prevention: sticky lens headers and inline "Noisy"/"Full" row labels; recovery: changed rows carry their lens in text.

## Emotional experience and pacing

- **Before:** curiosity about how the farm reads through an imperfect lens, with no fear that the lens is cheating.
- **During:** mild, productive uncertainty — the player reasons rather than reads perfect numbers, on a calm decision surface.
- **After:** confidence that the farm and the settlement held steady underneath.
- **Peak and ending:** the peak is a good decision made from imperfect information; the ending is two identical receipts aligned under different lenses. Remove the suspicion that the view is editing reality.

## Juice and feedback moments

These surfaces are instruments and evidence, so intensity stays at the sober end per `src/_astro/src/game/juice.ts:11-16` (AI cockpit 0-1, evidence 0).

- **Lens change / marked values** (level 0-1): the badge swaps and cards settle into new styling; reduced motion: instant swap; sound: none.
- **Compare reveal** (level 1): changed rows take a static highlight outline; reduced motion: same static outline; sound: none.
- **Identical settlement under two lenses** (level 1 in the AI cockpit/evidence view; level 3 only if a Guided Farm teaching milestone ever offers it): receipts line up with a check; reduced motion: static check; sound: none in the cockpit, opt-in quiet chime only at the Guided Farm milestone.

## Open questions

- How much noise is instructive before it just feels unfair, and should the magnitude be published as a band?
- Should the player be able to lift the lens mid-day, or is the session fixed for fairness and comparability?
- Is "fidelity" the right word for students, or should the label be "view clarity"?

## Acceptance criteria

- [ ] A student can read which lens is active without reading JSON or a tool name.
- [ ] The lens is chosen from the published four-level set and named on every affected surface.
- [ ] The Full view matches the raw observation exactly; no value is recomputed in the client.
- [ ] Noisy values never change ids, counts or state, and every perturbed number keeps its unit and `±` marker.
- [ ] A delayed view shows no record dated after the current day and carries a "showing up to day N" line.
- [ ] A missing slice is named, never rendered as zero, and remaining totals still reconcile or say "unavailable".
- [ ] The preview's cost line is labelled "from the true state — same under every lens" and is identical across lenses.
- [ ] Each action ends in a receipt and the compare drawer can show the Full receipt beside it; a difference is a finding.
- [ ] The AI cockpit records level, rewritten slices, delayed/removed ids and an unchanged-settlement check at juice 0-1.
- [ ] A mismatch report is attachable to the day and the lens.
- [ ] At 360 px the popover and stacked compare drawer have no horizontal overflow and controls keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the drawer open; the badge name matches its visible label.

## Core dependencies (out of scope)

- The perturbation rules for each fidelity level, which slices each level rewrites, and the current-day cutoff are engine-owned.
- The raw observation, the settlement and the settlement hash are engine outputs; the UI displays them and never recomputes them.
- Per-field perturbation markers and omitted-count metadata must be published by the engine/server; the client cannot infer them from a perturbed value.
- If a lens changes state or settlement, that is an engine fix, not a UI disclaimer.
- The committed counterfactual lens artifact behind `LensLibrary` is a benchmark artifact (`src/_elysia/app/src/lens-evidence.ts:23`); wiring a live fidelity replay would be new engine/runner work, not a UI change.
