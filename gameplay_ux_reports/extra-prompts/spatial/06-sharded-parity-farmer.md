# Sharded-parity farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/06-sharded-parity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the only player-facing trace of the night-close parity check is one "Sharded parity" row in the season recap, derived from a notice message (`season-recap.ts:673-686`); there is no comparison card, no reference and parallel fingerprints, no shard note, no verdict stamp, no pin and no finding flow.

## What the prompt asks for

- Clarity about what is compared: two night-close implementations on the same input, not a farm feature and not a worker-count experiment.
- Both fingerprints side by side, in a copyable form.
- The shard count stated, so the panel never implies multi-worker parity.
- The scope stated: the check is a benchmark computation that does not change the farm.
- A verdict - match, differ or insufficient evidence - never a bare timing figure.
- A difference that can be pinned to the season report and filed with both values.
- A season report entry showing what was compared, at what shard count, with what result.
- A Night close check badge on the season summary, a comparison card, and a Records Integrity desk entry.
- A Manual form with the `grid_night_close` sample read.
- An AI job detail with both close paths, fingerprints, shard count and verdict.
- A read-only flow: open, read the two columns, optionally pin the result.
- A short grouped hash with a copy action and a match/differ stamp; a scope note and a shard note.
- A verdict banner (green match, amber differ) with the finding action.
- An empty state: "No night-close check for this season yet. It appears after a full day closes."
- Before pinning, a preview of exactly what will be written: verdict, both fingerprints, shard count.
- Recovery for a check that did not run, differing fingerprints, a single-shard path and a timing-only result.
- Accessibility: monospace groups of four, icon plus word for match/differ, keyboard across columns, reduced motion, and a first-use definition of "shard".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| A parity result is visible somewhere | partial | no | no | `season-recap.ts:673-686` renders "Sharded parity" as reported / unavailable / no event; shown in the Spatial evidence section (`season-recap.tsx:133-141`) |
| Comparison card with two columns | no | no | no | No component compares a reference and a parallel close; the recap row is a single line (`season-recap.ts:673-686`) |
| Reference and parallel fingerprints | no | no | no | The notice carries only `syncValue` and `shardedValue` numbers (`grid-tick.ts:1525-1534`); no digest is projected (`protocol.ts` has no parity fields) |
| Shard count stated | partial | no | no | Only inside the raw notice message "at 4 shards (sync X, sharded Y)" (`grid-tick.ts:168`, `1524`); the recap shows the message verbatim |
| Scope note ("does not change your farm") | no | no | no | No copy anywhere on the parity surface |
| Verdict stamp (match / differ / insufficient) | no | no | no | The message says "holds" or "diverges" inside free text; no stamp or icon |
| Pin to the season report | no | no | no | No pin route or intent exists; the recap row is ephemeral from the notice slice |
| File a finding with both values | no | no | no | No finding flow exists; `season-recap.ts` keeps no history |
| Copy a fingerprint | no | no | no | Copy actions exist for the catalog pin (`farm-summary.tsx:313-322`) and a record id (`field-desk.tsx:1513-1523`); no close fingerprint is copyable |
| Night-close section in the day recap | partial | no | no | `day-recap-dialog.tsx:141-180` covers labour, performance and finance; no grid parity row |
| Integrity desk entry | partial | no | no | `integrity-desk.tsx:285-300` lists "Night tick" as a boundary with "not published" |
| Manual tool form | no | no | no | No `grid_night_close` tool or form exists in the registry; `get_grid_status` has no parity sample (`grid.ts:97-130`) |
| AI job detail | no | no | partial | Job header shows `kind` and `argvSummary` (`live-output.tsx:90-107`); logs are free text, with no structured columns |
| Honest unavailable when the notice slice is capped | partial | no | no | `season-recap.ts:684-685` says a parity event may be outside a capped slice; `noticesDropped` is disclosed |
| Empty state | partial | no | no | The recap says "No parity event was recorded this season" (`season-recap.ts:683-685`); there is no card-level empty state |

Legend: yes = the surface carries the requirement today; partial = some published value or a generic surface exists but the requirement's core interaction is missing; no = no player-facing affordance.

## Gaps

- No comparison card exists: there is no place where two close paths, their outputs and a verdict sit side by side (`season-recap.ts:673-686` is one row).
- The engine notice compares four shards (`grid-tick.ts:168`, `1499-1536`), while the prompt expects a single-shard path; the UI shows the message verbatim and so currently implies multi-worker parity rather than warning against it.
- The two values in the notice are opaque numbers ("sync 123, sharded 123"), not grouped, copyable fingerprints; no digest function result is published to the dashboard.
- There is no verdict vocabulary or stamp: "holds"/"diverges" is buried in a sentence, with no icon, colour-plus-word, or "insufficient evidence" state for timing-only results.
- Nothing states the scope: a player can read a parity row as a statement about the farm's correctness rather than about two implementations.
- Pinning and finding do not exist; a mismatch lives only in the current notice slice and is lost when the slice rolls.
- The parity check is optional in the run config (`run-config.ts:45-68`, `280-282`, `356-357`), so "did not run" is a real state that the UI does not distinguish from "no event".
- The day-recap Night close section covers labour, performance and finance but not the grid close (`day-recap-dialog.tsx:141-180`), so the night arithmetic the prompt personifies is invisible exactly where a player looks for it.
- The Integrity desk says the Night tick publishes no pass list (`integrity-desk.tsx:293`), which is correct but leaves the parity notice unreferenced.
- The AI cockpit shows the job argv but never surfaces the parity event's structured metadata (shard count, workers, fallback, values) that the engine already attaches (`grid-tick.ts:1525-1534`).

## Proposed UX

- **Night close check card:** a "Night close check" badge on the season summary opens a card with two columns, "Reference" and "Parallel ({n} shard{s})", each with a short grouped fingerprint and a copy icon. Under them: an input id line, a verdict stamp, and two notes - "This check compares two implementations on the same input. It does not change your farm." and "The parallel path ran {n} shard(s). This is not a multi-worker test."
- **Verdict banner:** green "Night close matches" or amber "Night close differs"; a third state "Insufficient evidence - timing only" when the result carries no comparable output.
- **Pin flow:** "Pin to season report" opens a small preview listing exactly what will be written (verdict, both fingerprints, shard count), then writes in place with "Pinned to season report", not a toast.
- **Differ flow:** "File a finding" prefills a note template ("reference and parallel differ on ...") with a character bound, keeps both values and pins the entry.
- **Details disclosure:** full digests, input id and run-state note live here, so the card stays readable but the evidence is inspectable.
- **Records Integrity desk:** a row for the night-close parity check with its date, shard count and verdict, replacing the bare "not published" boundary line.
- **Empty state:** "No night-close check for this season yet. It appears after a full day closes."
- **AI job detail:** a compact parity block with the same two columns and verdict, read from the notice metadata rather than the log text.

## Data and server needs

- Publish the two night-close outputs as digests (or the values themselves) in a structured parity view; the notice metadata already has `syncValue`, `shardedValue`, `shardCount`, `syncWorkers`, `shardedWorkers`, `syncFallback` and `shardedFallback` (`grid-tick.ts:1525-1534`) but the protocol carries no parity type.
- Publish the actual shard count and a "single shard" or "multi shard" label per run, so the UI states the truth instead of the prompt's fixed assumption.
- Add a pin/finding route or intent (a season-report entry type) so a verdict can persist beyond the notice slice.
- Distinguish "check disabled", "check not run", "no event in a capped slice" and "ran with a verdict"; today only the notice row exists.
- Expose the input id and a run-state field for the details view.
- Add a Manual `grid_night_close` sample read if the prompt's Manual form is to exist; no such tool exists in the registry today.
- Carry the verdict into `TurnContext` or `NightCloseView` rather than deriving it from notice text in the client (`season-recap.ts:673-686`).

## Accessibility

- Fingerprints must be monospace grouped text with a short prefix and the full value on demand; copy must work from the keyboard.
- Match and differ need an icon and a word, not colour alone; the verdict stamp's accessible name is "Night close matches" or "Night close differs", never a status code.
- Keyboard moves across columns and rows; the pin and file controls are reachable without a pointer.
- Reduced motion keeps the stamps static; sound is opt-in.
- At 360 px the two fingerprint columns stack with no horizontal overflow, and copy, pin and file targets are 44 px.
- Axe: the card needs a labelled heading and the two columns need header cells; no card exists yet to violate this, so the criterion is a build requirement.
- "Shard" needs a first-use explanation ("a slice of the night computation"); there is no glossary entry today.

## Player mental model and learnability

- **Prerequisites:** the student knows the same calculation can be done two ways and that a fingerprint identifies a result.
- **Likely misconception:** "Parallel and reference are different math." The correction is the verdict: they must produce the same result, and the check is what proves it.
- **First success:** seeing two fingerprints match.
- **Teaching order:** what the night close is, two implementations, the fingerprint, the shard limit, the verdict.
- **Safe practice:** the check is read-only; there is nothing to break.

## Usability risks

- **"Match" is read as "the farm is correct"** - prevention: the scope note says it compares two implementations only; recovery: link back to the season report.
- **A single shard is read as multi-worker proof** - prevention: the shard note appears wherever the result does; recovery: no claim is made.
- **Trust risk: a timing number is published as parity** - prevention: only fingerprints and a verdict count as evidence; recovery: mark it insufficient.
- **The hash is unreadable** - prevention: a short prefix plus copy; recovery: the details view with both full values.
- **A "match" stamp appears while one digest failed to load** - prevention: a missing digest renders "unavailable", never an empty string that compares equal; recovery: re-run from the report.
- **Pinning silently replaces an earlier pinned check** - prevention: the pin names the season entry it will replace; recovery: the report keeps both entries with their dates.

## Emotional experience and pacing

- **Before:** skepticism about the invisible night.
- **During:** comparing two columns and noticing the shard count.
- **After:** confidence when they match; concern when they do not.
- **Peak and ending:** the verdict stamp is the peak; the ending is a pinned check or a filed finding. Remove blind trust.

## Juice and feedback moments

- **Fingerprints match** (level 2): both columns stamp "match" and a soft line joins them; reduced motion: static stamp; sound: one clean tone.
- **Fingerprints differ** (level 2): an amber split line and a "file finding" chip; reduced motion: static; sound: a low note, opt-in.
- **Pinned to report** (level 1): the card snaps into the report list; reduced motion: instant; sound: none.

## Open questions

- Should players ever see hashes, or only the verdict?
- Is a single-shard comparison worth showing at all?
- Who acts on a mismatch in a single-player season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The check compares two implementations on the same input and shows both fingerprints.
- [ ] The verdict is match, differ or insufficient - never a bare timing number.
- [ ] The single-shard limitation is stated wherever the result appears.
- [ ] The card states that the check does not change the farm.
- [ ] A difference can be pinned and filed with both values.
- [ ] No worker-count control is shown or implied.
- [ ] Fingerprints are readable grouped text (short prefix, full value on demand), and the finding note is bounded and prefilled.
- [ ] The pin preview (verdict, both digests, shard count) is visible before it is written, and the check card itself serves as the receipt.
- [ ] No raw run-state code, shard key or tool name appears on the card; the verdict is a word plus an icon.
- [ ] At 360 px the columns stack without horizontal overflow, the controls are 44 px, and axe is clean on the check card.
- [ ] A test names the behaviour: a single-shard result always renders with the shard note, and a timing-only result renders "insufficient evidence".

## Core dependencies (out of scope)

- The night-close kernels, shard keys and the fingerprint function are engine-owned (`farmbench/engine/spatial/parallel/`).
- The harness and the publication of its sample are validity-owned; the UI displays the result.
- Multi-worker parity beyond one shard is an engine capability, not a UI choice. The current parity notice compares four shards (`grid-tick.ts:164-168`), so any "single shard" copy must follow the published count rather than a fixed label.
