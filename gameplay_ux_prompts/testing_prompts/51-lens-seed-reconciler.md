# Lens-seed reconciler - gameplay UX prompt

> Adapted from `prompts/testing_prompts/51-lens-seed-reconciler.md`. Focus: the Guided Farm evidence drill where a student replays every counterfactual lens from the published artifact and decides which of two conflicting doc claims is true.

## Player fantasy

You are the auditor-farmer with two notebooks that disagree. One says only profitable seeds are graded; another cites a seed-3 NAV figure and talks about losing seeds. You replay each lens from the published artifact - profitable flag, delta sign, terminal hash - and let the artifact, not the prose, settle the argument. The fantasy is *the evidence outranks the story*.

## Goals

- **Profitable flags:** each lens's recorded `profitable` flag matches a recomputed season on that seed.
- **Seed selection:** the lens seed selector grades only seeds the artifact marks profitable.
- **Delta sign:** careful-versus-control deltas have the sign the prose claims for the mechanic.
- **Terminal hashes:** replayed terminal hashes match the published artifact exactly.
- **Doc reconciliation:** the drill names which conflicting doc claim is wrong and cites the artifact entry that settles it.
- **Learning goal:** the student can explain why a cited number in prose is weaker evidence than a reproducible artifact row.

## Where it appears

- **Guided Farm:** a **Lens library** on the Evidence desk. Each lens is a card with its seed, `profitable` flag, careful/control delta and terminal hash, plus a "replay" verb and a claim badge showing which doc sentence it supports or contradicts. A reconciliation panel lists the conflicting claims side by side with the artifact entry that settles each.
- **Manual:** the counterfactual replay tool with the artifact path, seed and lens id as inputs.
- **AI cockpit:** the job view shows each replay, the recorded versus recomputed values, and the claim it was checked against.

## Core loop

1. **Notice** a lens card with its recorded flag and the doc claim attached to it.
2. **Choose** a lens to replay under the seed recorded in the artifact.
3. **Confirm** the replay; the preview shows the artifact row it expects to reproduce.
4. **Read** the result: flag, delta sign and terminal hash against the recorded ones.
5. **Reconcile:** mark the claim supported or contradicted and cite the artifact entry; a mismatch between prose and artifact is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Load the artifact | Lens library | artifact file | Recorded seeds, flags and deltas |
| Replay a lens | Lens card | lens id, recorded seed | Recomputed flag, delta and hash |
| Compare flag | Lens card | - | Match or mismatch badge |
| Compare delta sign | Lens card | - | Careful/control sign versus claimed sign |
| Compare terminal hash | Lens card | - | Exact hash match or first difference |
| Attach a doc claim | Reconciliation panel | doc section, sentence | Claim linked to a lens |
| Settle a claim | Reconciliation panel | artifact entry | Claim marked supported or wrong |
| Pick the replay seed | Lens card | seed selector limited to the artifact's seeds, defaulted to the recorded seed | A non-profitable seed stays listed but disabled with its flag as the reason |
| Choose the citation | Reconciliation panel | artifact entry picker grouped by lens, with the recorded line previewed | The claim is linked to a real entry, not typed |

## Screens and panels

- **Lens card:** lens name, mechanic, seed, `profitable` flag, careful/control delta with its sign, terminal hash and a replay state.
- **Claim ledger:** each conflicting sentence with its document, the number it asserts, and the artifact entry that agrees or disagrees.
- **Replay diff:** recorded versus recomputed values in aligned rows, with the first differing field highlighted.
- **Seed selector view:** every candidate seed and whether the artifact marks it profitable, so a losing seed cannot be graded quietly.
- **Empty state:** "No lens has been replayed yet. Load the artifact to see its recorded seeds."

## Feedback and consequences

- **Before commitment:** the card shows the recorded row and warns that a losing seed must not be graded.
- **After commitment:** four verdicts - flag, sign, hash, claim - each with its own badge.
- **Warnings:** a lens whose recomputed flag disagrees with the artifact is amber; a claim with no artifact entry is "unsupported", not "true".
- **Never hide:** a losing seed that was graded, a delta sign flip, or a hash mismatch.
- **The deal before commitment, in four lines:** before Replay, the card lists the seed that will be used, the artifact row it must reproduce (flag, delta sign, terminal hash) and the round cost, so a match is defined before it is judged.
- **Receipt in place:** each replay ends with a four-row receipt - flag, sign, hash, claim - each stamped match, mismatch or unsupported, with the artifact line quoted and a "Replay another lens" that keeps the seed selector where it was.

## Progression and unlocks

- **New player:** one lens, one claim and a simple match check.
- **Mid game:** the seed selector and the delta sign comparison unlock.
- **Later:** the full claim ledger with both conflicting documents, where the student must decide which sentence is wrong without editing either doc.

## Failure and recovery

- "This seed is marked not profitable in the artifact, so it cannot be graded." -> seed selector.
- "The recorded flag says profitable, but the replay lost money on this seed." -> lens card.
- "The delta sign is reversed: the prose claims a gain, the replay shows a loss." -> claim ledger.
- "The terminal hash differs from the artifact at the final tick." -> replay diff.
- "This claim cites no artifact entry, so it is unsupported rather than confirmed." -> attach an entry.
- Every mismatch keeps both values and the artifact line visible with the next valid action.

## Workers and automation

An analyst duty can replay a lens automatically, but its result carries the same four verdicts and the same artifact citation. The job view shows whether the claim was settled by a replay or left unsupported, so automation cannot quietly promote prose to evidence.

## Accessibility and comfort

- Flags and signs are icon + word ("profitable", "loss") + color, and a negative delta always shows its minus sign.
- Hashes are monospaced and grouped, and the replay diff marks differences as text.
- The claim ledger is keyboard navigable and each citation is a real link to its entry.
- Reduced motion: verdicts appear without flipping cards; sound is opt-in.
- **Keyboard path:** artifact load -> seed selector -> Replay -> the four verdict rows -> cite the artifact entry -> settle the claim; Escape closes the reconciliation panel and focus returns to the lens card that opened it.
- **Small screen and names:** at 360 px the two conflicting sentences stack instead of sitting side by side and the hash diff wraps inside its monospaced block; the "profitable"/"loss" badge is announced with its word and seed, not its colour, and axe stays serious/critical clean with the claim ledger open.

## Player mental model and learnability

- **Prerequisites:** the student knows a lens compares a careful run with a control run on one seed.
- **Likely misconception:** "if a doc says seed 3 made money, seed 3 made money". The correction is the artifact row and the replay.
- **First success:** replaying one lens and matching all three recorded values exactly.
- **Teaching order:** flag -> seed selection -> delta sign -> terminal hash -> doc reconciliation.
- **Safe practice:** replays are read-only; no claim settlement edits a doc or a run.

## Usability risks

- **A losing seed is graded anyway** - prevention: unprofitable seeds are disabled in the selector; recovery: the artifact row shows the flag.
- **A prose number is trusted over the artifact** - prevention: every claim shows its citation or "unsupported"; recovery: open the artifact entry.
- **Trust risk - a hash match is assumed from a flag match** - prevention: the four verdicts are separate rows; recovery: the replay diff shows the exact fields.
- **Two docs are edited to agree** - prevention: claims are read-only and the drill forbids editing; recovery: report the wrong claim instead.
- **A missing delta is read as zero** - prevention: an absent careful/control delta shows "not recorded", never `0.00` or a bare sign; recovery: the artifact row is quoted or marked missing.
- **A disabled seed has no visible reason** - prevention: a losing seed stays in the selector greyed with "not profitable in the artifact" written under it; recovery: the seed selector view shows every seed's flag.

## Emotional experience and pacing

- **Before:** curiosity about which notebook is right.
- **During:** focus as each lens is replayed and the verdicts accumulate.
- **After:** confidence when the artifact settles the question; concern when no entry does.
- **Peak and ending:** the peak is the first claim marked contradicted with a citation; the ending is a reconciliation list where every claim has a verdict. Remove the urge to pick a side by memory - the artifact decides.

## Juice and feedback moments

- **Lens replays** (level 1): the four verdict rows fill in one by one with their badges; reduced motion: rows appear filled; sound: none.
- **Claim settled** (level 2): the claim line gets a citation stamp and the conflicting sentence folds; reduced motion: static stamp; sound: one quiet tick, opt-in.
- **Unsupported or contradicted claim - a finding** (level 3): the claim is held amber until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- When the artifact and the prose disagree, should the drill ever mark the artifact wrong?
- How much of the lens mechanic does a student need before the delta sign means anything?
- Should both conflicting documents be shown to every student, or only to an expert view?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each lens's recorded `profitable` flag matches a recomputed season on its seed.
- [ ] Only seeds marked profitable in the artifact are graded.
- [ ] Careful/control delta signs match the claimed mechanic.
- [ ] Replayed terminal hashes match the published artifact exactly.
- [ ] Every conflicting claim is marked supported or wrong with a cited artifact entry.
- [ ] The seed selector lists every artifact seed, defaults to the recorded one, and disables a non-profitable seed with its reason in text.
- [ ] Each replay result stays on the card as a four-row receipt with the artifact line it matched, until the student moves to another lens.
- [ ] A missing recorded value reads "not recorded", never zero, and an unsupported claim is never styled as confirmed.
- [ ] At 360 px the claim ledger does not overflow horizontally; the seed selector and verdict rows are keyboard complete.
- [ ] A test names each verdict (flag, sign, hash, claim) and fails if a losing seed can be graded.

## Core dependencies (out of scope)

- The baseline artifact is the authority for recorded seeds, flags, deltas and hashes; the UI reads it and never edits it.
- Profit and NAV are engine scoring authority; the UI compares their values.
- Seed selection and evidence building are validity authority; the UI shows what was selected.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
