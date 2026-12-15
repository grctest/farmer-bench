# Lens-seed reconciler - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/51-lens-seed-reconciler.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Lens library exists on the Integrity desk with separate pass and seed-profitability badges, a guarded seed selector and four named verdict rows, but replay, delta-sign checking and claim settlement remain unsupported or not replayed because lens replay is CLI-only and no claims corpus is published.

## What the prompt asks for

- Each lens's recorded `profitable` flag matches a recomputed season on that seed.
- The seed selector grades only seeds the artifact marks profitable, lists every artifact seed, and defaults to the recorded one.
- Careful-versus-control deltas carry the sign the prose claims for the mechanic.
- Replayed terminal hashes match the published artifact exactly.
- The drill names which conflicting doc claim is wrong and cites the artifact entry that settles it.
- A Lens library of cards with lens name, mechanic, seed, flag, signed delta, terminal hash and replay state, each with a claim badge.
- A reconciliation panel listing conflicting sentences side by side with the settling artifact entry, and an entry picker grouped by lens with the recorded line previewed.
- Manual replay with artifact path, seed and lens id as inputs; an AI job view of recorded versus recomputed values.
- A deal before commitment: seed, the artifact row to reproduce (flag, sign, hash) and the round cost.
- A four-row receipt - flag, sign, hash, claim - each stamped match, mismatch or unsupported, with the artifact line quoted.
- Amber warnings for a flag disagreement or a graded losing seed; "unsupported", never "true", for an uncited claim.
- Progressive unlocks: one lens -> seed selector and sign -> the full two-document claim ledger.
- Analyst automation that carries the same verdicts and cannot promote prose to evidence.
- Icon + word + colour flags, a visible minus sign, grouped monospace hashes, a keyboard-complete ledger, reduced motion, opt-in sound.
- At 360 px the conflicting sentences stack and the badge is announced by word and seed, not colour.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lens library on an evidence desk | partial | no | no | `Lens library` tab on the Integrity desk (`integrity-desk.tsx:1347-1352`, rendered `:1873-1875`); body `lens-library.tsx:191-290` |
| Load the artifact | partial | no | no | Server reads only the committed `docs/reference/scripted-year-baseline.json` (`lens-evidence.ts:20`, `:313-319`) via `GET /api/reference/lenses` (`routes/lenses.ts:12-22`); no file picker |
| Per-lens card: seed, flag, delta, terminal hash | partial | no | no | `LensCard` shows seed, signed delta and both hashes (`lens-library.tsx:108-118`), pass/fail badge (`:80-82`) and a separate seed badge (`:83-97`) |
| Recorded flag matches a recomputed season | partial | no | no | The flag verdict compares the recorded `pass` with the sign of the recorded delta (`lens-evidence.ts:135-151`); no season is recomputed in this request |
| Seed selector grades only profitable seeds | partial | no | no | `SeedSelector` disables an unprofitable seed with its reason (`lens-library.tsx:145-188`); `graded` is set equal to `profitable` (`lens-evidence.ts:95-120`) |
| Seed selector defaults to the recorded seed | partial | no | no | The fixture seed is status text (`lens-library.tsx:147-151`), not a selected control |
| Delta sign versus the claimed mechanic | no | no | no | Sign verdict is `unsupported`: no claimed-mechanic corpus (`lens-evidence.ts:152-159`) |
| Terminal hash replay match or first difference | no | no | no | Hash verdict is `not-replayed` when both hashes are well formed and differ (`lens-evidence.ts:160-170`); no replay route (`routes/lenses.ts:7-10`) |
| Four verdict badges | partial | no | no | Flag, sign, hash and claim rows render per card (`lens-library.tsx:126-130`) from `verdictsFor` (`lens-evidence.ts:135-180`) |
| Claim ledger with conflicting sentences and citations | partial | no | no | Honest empty state "no claims published" (`lens-library.tsx:254-266`); no claim model in the protocol |
| Attach or settle a claim | no | no | no | No picker, no settlement action, no drill-progress record |
| Replay diff, recorded versus recomputed | no | no | no | The only diff is run-frame level (`RunDetail.tsx:473-508`), not per lens |
| Preview before replay (the deal in four lines) | no | no | no | The Replay button is disabled with a title and opens nothing (`lens-library.tsx:131-138`) |
| Receipt kept on the card | partial | no | no | Verdict rows persist with recorded values (`lens-library.tsx:126-130`); no artifact line is quoted and no "Replay another lens" exists |
| Shared-evidence finding | partial | no | no | Warning StatusCard for duplicate pairs (`lens-library.tsx:222-252`) with no Acknowledge control |
| Analyst automation with the same verdicts | no | no | no | No lens job kind or result; the cockpit job view has no lens row |
| Accessibility: word + colour, minus sign, grouped hashes | partial | no | no | Badge labels are words, `signedMoney` uses a true minus (`lens-library.tsx:26-29`), `groupedHash` blocks of 8 (`:32-34`), copy button labelled (`:62`); no live region for verdicts |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- **Replay is a dead end.** The `Replay` button is permanently disabled (`lens-library.tsx:131-138`); the card never says where a replay can run or what it would return, and the `Not published` card only lists the reason (`lens-evidence.ts:284-309`).
- **The flag verdict is not a season recompute.** It compares two recorded values (`lens-evidence.ts:136`, `:146-150`), so a green `match` can be read as stronger evidence than it is.
- **The seed selector cannot grade anything.** `graded` equals `profitable` (`lens-evidence.ts:112`); when every attempt seed is a loss, every button is disabled and the selector offers no next action.
- **No claim model exists.** There is no sentence, asserted number, citation or supported/contradicted state in the protocol around the lens views, and the ledger is one paragraph (`lens-library.tsx:260-265`).
- **Two of four verdicts can never move.** Sign has no prose to compare, hash has no replay, so only flag and the duplicate-pair finding ever change.
- **No artifact line is quoted.** The receipt requirement is unmet: `VerdictRow` shows only recorded strings (`lens-library.tsx:39-51`).
- **The shared-evidence finding cannot be acknowledged.** It stays amber forever (`lens-library.tsx:222-252`), unlike the probe findings which persist acknowledgement in local storage (`integrity-desk.tsx:1245-1252`).
- **Skipped artifact rows are silent.** A lens row missing any recorded field is dropped without a count (`lens-evidence.ts:71-80`), so a partial artifact looks smaller rather than broken.
- **Verdict changes are silent to assistive tech.** There is no live region around the verdict list (`lens-library.tsx:126-130`).

## Proposed UX

- **Entry:** keep the tab, add a count chip ("120 lenses · 62 pairs"), and open the Lens library first when a shared-evidence finding is unacknowledged. Do not add a new desk.
- **Header strip:** artifact path, generated seed, and one honest line: "Read-only reconciliation · replay is not available in the dashboard."
- **Lens card, collapsed by default:** lens id, seed chip, and two badges that never merge - `pass`/`fail` for arm ordering and `seed profitable` / `seed loss` / `seed not reported`. The body shows the signed delta, careful/control hashes grouped in 8s with copy, and the four verdict rows.
- **Verdict row anatomy:** label, state badge, recorded value, optional recomputed value after an arrow, and a plain-language detail. Unsupported rows carry a "why" line: "no claimed-mechanic prose is published", "no replay route", "no claims corpus".
- **Replay affordance:** while no route exists, replace the disabled button with a disclosure "How a replay is run" that names the CLI operation and what it returns. Enable the button only when a bounded job exists.
- **Preview sheet (once replay exists):** seed used, the artifact row to reproduce (flag, sign, hash), and the round cost - the deal in four lines before any run.
- **Receipt:** four rows stamped match, mismatch or unsupported, with the artifact line quoted and "Replay another lens" that keeps the seed selector position.
- **Seed selector:** a radio list of every artifact seed; the recorded seed is preselected; a losing seed is disabled with "not profitable in the artifact" written under it; a footer explains that grading a loss seed is the failure the guard prevents.
- **Claim ledger:** two conflicting sentences stacked (side by side only above `xl`), each with its document and asserted number, an entry picker grouped by lens with the recorded line previewed, and Settle as supported or wrong. Settling writes only drill progress; documents are never edited.
- **Finding acknowledgement:** the shared-evidence card gets Acknowledge and collapses to a chip, persisted per session like the probe findings.
- **Primary flow:** open Lens library -> read one card -> see the seed guard -> read four verdicts -> open the ledger -> settle one claim with a citation -> repeat.
- **Progressive disclosure:** first visit expands one card; the seed selector and sign column unlock after a clean replay; the two-document ledger unlocks after all three recorded values match once.

## Data and server needs

- A bounded replay surface: a job kind beside the existing kinds or a route that runs the counterfactual runner and streams its result; today none exists by design (`routes/lenses.ts:7-10`).
- The artifact drops arm NAV and cash, so the delta can never be recomputed offline - already disclosed (`lens-evidence.ts:284-289`).
- Claim rows `{doc, section, sentence, assertedNumber, artifactEntryId?}` from a curated corpus; an absent entry must serialize as unsupported.
- Mechanic-direction prose per lens so the sign verdict has something to compare (`lens-evidence.ts:152-159`).
- Structured verdicts already exist as fields and should stay field-based, not string-matched (`lens-evidence.ts:135-180`).
- Seed display: the artifact seed is a fixture seed, not the session RNG seed; session seeds stay hidden unless `seedVisible`.
- No mutating route for claim settlement; a drill progress record only.

## Accessibility

- Keep the word + colour badges and the true minus sign (`lens-library.tsx:26-29`, `:83-97`); add the seed to the seed badge's accessible name ("seed loss, seed 3").
- Wrap the verdict list in an `aria-live="polite"` region so a state change after a replay is announced; the list is static today (`lens-library.tsx:126-130`).
- Keyboard path: Office -> Integrity -> Lens tab -> card -> verdict rows -> ledger -> citation picker; Escape closes the ledger and returns focus to the card that opened it.
- Hashes stay grouped in 8-character blocks and wrap with `break-all` (`lens-library.tsx:58`); a diff difference must be marked as text, not colour.
- At 360 px the card grid is already single column below `xl` (`lens-library.tsx:268`); check that the verdict row's fixed `w-12` label (`:40`) does not squeeze the detail.
- Reduced motion: no motion exists on this surface, which is compliant; any future verdict stagger needs a reduced-motion variant. Sound stays opt-in.

## Player mental model and learnability

- **Prerequisites:** a lens compares a careful run with a control run on one seed; a delta is the difference between arms; `pass` means the delta held the expected ordering.
- **Likely misconception:** "pass means the seed made money." The card separates the pass badge from the seed-loss badge (`lens-library.tsx:80-97`) precisely because a losing seed can pass.
- **Second misconception:** "a doc citing a NAV number proves that seed was profitable." The artifact's attempt row is the authority and may say otherwise.
- **First success:** open one lens, read all four verdict rows, and correctly explain why two are unsupported rather than failed.
- **Teaching order:** flag -> seed selection -> delta sign -> terminal hash -> doc reconciliation.
- **Safe practice:** every lens action is read-only; nothing edits the artifact, a run or a document.

## Usability risks

- **A losing seed is graded anyway** - prevention: the selector disables every unprofitable seed (`lens-library.tsx:161-171`); recovery: the reason is written under the button, not only in a title (`:178-181`).
- **A prose number is trusted over the artifact** - prevention: the claim verdict reads unsupported without an entry (`lens-evidence.ts:172-178`); recovery: open the cited artifact entry once the entry picker exists.
- **Trust risk - a hash match is assumed from a flag match** - prevention: four separate rows with separate badges (`lens-library.tsx:126-130`); recovery: the replay diff, not built; meanwhile the flag row detail should say it compares two recorded values (`lens-evidence.ts:149`).
- **A missing recorded value is read as zero** - prevention: the seed badge says "seed not reported" (`lens-library.tsx:92-93`); remaining risk: whole rows with a missing field are dropped silently (`lens-evidence.ts:71-80`) - show a skipped count.
- **A disabled seed has no visible reason on touch** - prevention: the reason is text (`lens-library.tsx:178-181`), not only the `title` attribute (`:165-168`).
- **Two documents are edited to agree** - prevention: no document is writable from this surface; recovery: settle the claim as wrong instead.

## Emotional experience and pacing

- **Before:** curiosity - two notebooks disagree and the student wants the artifact to win.
- **During:** focus, but the full grid is a wall; the page dumps every card (`lens-library.tsx:268-272`) with no pacing, so the first minute is scanning, not solving.
- **After:** confidence when the shared-evidence finding names a real contradiction; a shrug when two of four verdicts are always unsupported.
- **Peak and ending:** the peak is the shared-evidence finding, an honest discovery the student can act on. The ending today is a list where nothing can be settled - frame unsupported as "the artifact cannot settle this yet", not as failure, or the drill ends in frustration.

## Juice and feedback moments

- **Verdict rows** (level 0): static rows on an evidence surface, the correct ceiling; if a replay lands, fill rows one by one; reduced motion: appear filled; sound: none.
- **Shared-evidence finding** (level 1): amber StatusCard that collapses to a chip on acknowledge; reduced motion: static; sound: none - this must not feel like a reward.
- **Claim settled** (level 1, when built): a citation stamp on the claim line and the conflicting sentence folds; reduced motion: static stamp; sound: one quiet opt-in tick.
- **Unsupported claim** (level 0): held in an outline badge until a corpus exists; never styled as confirmed.

## Open questions

- When the artifact and the prose disagree, should the drill ever mark the artifact wrong?
- How much of the lens mechanic does a student need before the delta sign means anything?
- Should both conflicting documents be shown to every student, or only in an expert view?
- Is 120 lens cards the right default density, or should the library open with one expanded card and a searchable index?

## Acceptance criteria

- [x] A student can complete the read-only part without JSON: cards, badges and reasons are plain language (`lens-library.tsx:73-142`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - no action exists yet, and the disabled Replay offers no preview (`lens-library.tsx:131-138`).
- [x] The result is inspectable: artifact path and summary counts are shown (`lens-library.tsx:199-210`).
- [ ] Each lens's recorded `profitable` flag matches a recomputed season on its seed - the flag is displayed from the artifact, not recomputed (`lens-evidence.ts:233`).
- [x] Only seeds marked profitable are graded - trivially true today: every unprofitable seed is disabled (`lens-library.tsx:164`).
- [ ] Careful/control delta signs match the claimed mechanic - the verdict is unsupported (`lens-evidence.ts:152-159`).
- [ ] Replayed terminal hashes match the published artifact exactly - the verdict is not replayed (`lens-evidence.ts:160-170`).
- [ ] Every conflicting claim is marked supported or wrong with a cited artifact entry - no claims corpus (`lens-library.tsx:254-266`).
- [ ] The seed selector lists every artifact seed, defaults to the recorded one as a selection, and disables a non-profitable seed with its reason in text - the default is status only (`lens-library.tsx:147-151`).
- [ ] Each replay result stays on the card as a four-row receipt with the artifact line it matched - rows persist but no artifact line is quoted (`lens-library.tsx:39-51`).
- [ ] A missing recorded value reads "not recorded", never zero - the seed badge says "seed not reported" (`lens-library.tsx:92-93`), and dropped rows are uncounted (`lens-evidence.ts:71-80`).
- [ ] At 360 px the claim ledger does not overflow - no claim ledger exists; the card grid stacks below `xl` (`lens-library.tsx:268`).
- [ ] A test names each verdict (flag, sign, hash, claim) and fails if a losing seed can be graded.

## Core dependencies (out of scope)

- A lens replay is a full engine run per arm and can take minutes; the runner and its seed selection live in `src/farmbench`, and only the CLI verifies them.
- Profit and NAV are engine scoring authority; the UI only compares published values.
- The baseline artifact is the authority for recorded seeds, flags, deltas and hashes; the UI reads it and never edits it (`lens-evidence.ts:1-8`).
- The claimed-mechanic prose and the conflicting document claims are editorial authority; the UI can only cite what is published.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate (`lens-evidence.ts:284-309`).
