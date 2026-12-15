# Determinism and ruleset-equivalence auditor - gameplay UX prompt

> Adapted from `prompts/testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md`. Focus: the evidence-facing experience of checking that the same seed really replays the same way and that standard stays standard.

## Player fantasy

You are the auditor with a farmer's boots: you replay the same season with a different rhythm of calls, a different batching, a different ruleset, and you check that the world ends up identical. The fantasy is *proof you can read*: two runs, two hashes, one honest verdict - and when they differ, the exact frame where they diverge. This is not a game to win; it is a benchmark you learn to trust.

## Goals

- **Streams are isolated**: each random stream is addressed by seed, stream, day, phase and index, and a change in weather never perturbs markets.
- **Hashing is canonical**: state, prompts, catalogs and results hash identically across processes and locales.
- **Call patterns do not matter**: different call ids and batch groupings end in the same final state identity.
- **The ruleset contract holds**: a standard run hashes identically with or without realism code, and absent zone, grid or cohort keys are legacy-identical.
- **System order is enforced**: a divergent system set throws rather than silently changing the physics.
- **Season seeds are checked**: a mismatched common seed set is rejected, and replicate seeds are derived deterministically.
- **Evidence is traceable**: each metamorphic or nightly harness result maps to a published gate.

## Where it appears

- **Guided Farm:** the Runs desk (a run list with seed, ruleset and hash), the Compare view (two runs side by side), the Evidence view (gate rows with verifier ids), and the Integrity desk's divergence log.
- **Manual:** the run, replay and inspect tools, with the seed set, ruleset and hash readouts - brief.
- **AI cockpit:** the run header, the calls, and the hash before and after - brief.

## Core loop

1. **Notice** a run and its identity: seed, ruleset, version, hash.
2. **Choose** a replay variant: different call ids, different batching, a different locale, or standard versus realism where physics should not change.
3. **Confirm** the replay, with a note on what should be identical and what may legitimately differ.
4. **See** the verdict: identical, or the first divergent frame with both values.
5. **Record** the result as evidence or as a finding, and link it to the gate it serves.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Replay a run | Runs desk | run, variant | a new run with the same seed and a hash |
| Compare two runs | Compare | run A, run B | identical, or the first divergent frame |
| Change call ids | Replay options | id scheme | same final identity if the contract holds |
| Regroup batches | Replay options | grouping | same final identity if the contract holds |
| Switch ruleset | Replay options | standard or realism | standard must match a no-realism build |
| Read stream addresses | Evidence | run | the stream table for a drawn value |
| Check season seeds | Runs desk | seed set | accepted, or the mismatch named |
| Map a result to a gate | Evidence | harness result | the gate row and verifier id it satisfies |

- **Control specificity:** the replay variant is a radio set (new call ids / regrouped batches / different locale / ruleset switch), the run is a picker over the run list, and the seed set is a multi-select of season seeds - not a free-text hash or seed string.
- **Bounds, units and defaults:** the hash prefix length is stated (for example 12 of 64 characters) with the full hash a copy away, the locale is a select of tested locales, and the default variant preserves everything except call ids.
- **Picker over id:** run A and run B are chosen from the run list by seed, ruleset and date, and a gate is opened from its row, never by typing a verifier id.

## Screens and panels

- **Run card:** seed, ruleset, version, schema, final hash as a short prefix with copy, and the date.
- **Compare view:** A and B with their labels, the verdict, and the first differing field with both values and the frame.
- **Stream table:** stream name, address components, and the value drawn - so a bleed is visible.
- **Gate board:** each gate as a row with its verifier id, status, and a link to the evidence.
- **Seed set panel:** the common seeds, the replicate derivation, and a clear rejection when a set mismatches.
- **Divergence log:** every mismatch with its run pair, the field and a report action.
- **Empty state:** "No runs yet. Start one to get an identity to compare."

## Feedback and consequences

- **Before commitment:** the replay says what should be identical (final identity) and what may differ (call ids, transcript).
- **After commitment:** the verdict with the evidence, and the hash prefix shown for both sides.
- **Warnings:** a run missing a version pin, a comparison mixing rulesets, a gate with no linked evidence.
- **Never hide:** a locale-dependent hash, a stream bleed, or a gate that passed without a verifier - each is a finding, and an unverifiable assertion stays "unverified", never green.
- **In-dialog receipt:** a replay keeps its verdict in the compare view - identical, or the first divergent frame with both values - until dismissed, with "record as evidence" and "record as finding" as the next steps.
- **Deal visible before commitment:** before the replay starts, the dialog states what must be identical (final state identity) and what may legitimately differ (call ids, transcript, locale-formatted text), so a difference cannot be reinterpreted as a pass or a failure afterwards.

## Progression and unlocks

- **First:** one run and its identity.
- **Early:** replay with a different call pattern.
- **Mid:** compare across processes and locales; the stream table.
- **Later:** the ruleset contract and the full gate board.
- **Across releases:** evidence accumulates and the release seal depends on it.

## Failure and recovery

- "These runs are not comparable: one is standard, one is realism_v1. Compare within a ruleset." -> the matching run.
- "The hashes differ at frame 914, field `markets.grain.price`. Run A: 412, Run B: 415." -> the replay of that frame.
- "This seed set mixes incompatible seasons; choose a common set." -> the seed panel.
- "This gate has no verifier result linked, so it is shown as unverified, not passed." -> the evidence request.
- "The system order diverged: the run stopped instead of changing the physics." -> the names and a report.
- Every mismatch can be recorded as a finding.

## Workers and automation

Not a crew-facing surface: the "workers" here are the harnesses and replay jobs that produce evidence. The cockpit shows which job produced which gate row, so a human can trace a green light to a machine that actually ran.

## Accessibility and comfort

- Keyboard path through run list, compare and gate board.
- Status is icon + text + color: identical, divergent, unverified, rejected.
- Hashes are monospace with a copy button and a short prefix for reading.
- Reduced motion: no hash scramble animation; values settle immediately.
- Diffs are text with context lines, readable by screen reader.
- Keyboard path through the run list, the compare pairs and the gate board rows; each gate row expands with Enter, and Escape closes the diff and returns focus to the gate.
- At 360 px the compare view stacks A above B with each side labelled, long hashes wrap or scroll inside a labeled box rather than pushing the page wide, and the gate board is a one-column list; axe reports no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** the same seed should produce the same run, and a benchmark's score depends on that.
- **Likely misconception:** that a green summary means the gate ran. The correction: every gate expands to its verifier result, and an unlinked gate shows unverified.
- **First success:** replay one run with different call ids and see the identical final hash.
- **Teaching order:** run identity -> call-pattern invariance -> cross-process/locale hash -> stream isolation -> ruleset contract -> system order -> gate evidence.
- **Safe practice:** everything is read-only evidence; a replay creates a new run and never mutates the original.

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every aggregate expands to its gate rows; recovery: the failing row links to evidence.
- **A diff is misread as a regression** - prevention: each side is labeled with its run, mode and ruleset; recovery: open the replay for the exact frame.
- **A provisional result is read as final** - prevention: status labels distinguish provisional and final; recovery: compare against the next run.
- **A hash prefix is trusted as the whole identity** - prevention: the full hash is available with a copy, and the prefix length is stated; recovery: compare the full values.
- **An empty gate status is read as passed** - prevention: a gate with no verifier reads "unverified" in words with a neutral shape, never a blank cell or a green dot; recovery: a request-evidence action starts the harness.
- **Two runs are compared across rulesets** - prevention: the compare picker disables the other ruleset's runs with the reason; recovery: it offers the nearest same-ruleset run.

## Emotional experience and pacing

- **Before:** healthy skepticism.
- **During:** diligence while tracing a value to its stream and a gate to its verifier.
- **After:** confidence when the numbers reconcile; unease - a useful unease - when they do not.
- **Peak and ending:** the peak is the identical hash after a deliberately different call pattern; the ending is a release seal that every gate row supports. Remove blind trust: no green without a trace.

## Juice and feedback moments

- **Hashes match** (level 2): the two prefixes align with a check chip and the word "identical"; reduced motion: static; sound: none.
- **Divergence found** (level 2): the differing field is held with both values; reduced motion: static; sound: one low note, opt-in.
- **Gate verified** (level 1): the gate row ticks with its verifier id, no celebration; reduced motion: static tick; sound: none.
- **Release sealed** (level 3): the seal settles with the run reference; reduced motion: static seal; sound: quiet completion, opt-in.

## Open questions

- How much of the evidence should a non-researcher ever see?
- Should the compare view ever mix boards? (No - but how is that made obvious?)
- Is a hash meaningful to a student, or should it always be behind "show proof"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A replay with different call ids or batching reaches the same final state identity, or the divergence is shown at the first frame.
- [ ] Standard runs hash identically with and without realism code.
- [ ] A mixed-ruleset comparison is refused with a reason.
- [ ] Each gate row expands to a verifier result, and an unlinked gate reads unverified.
- [ ] A seed-set mismatch is rejected with the offending seeds named.
- [ ] A system-order divergence stops the run with the names, never silently.
- [ ] No run id, stream address key or raw tool name appears on a player surface; runs are picked by seed, ruleset and date, and stream values read under their names.
- [ ] The hash is shown with its prefix length stated and the full value copyable, and every comparison names the two runs it compares.
- [ ] The replay states what must match and what may differ before it starts, and the verdict stays in view until recorded as evidence or finding.
- [ ] An unverified gate is never rendered as green or blank, and a mixed-ruleset comparison is refused with its reason in text.
- [ ] The compare view and gate board are keyboard-complete, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- RNG streams and canonical hashing are core authority; the UI displays addresses and hashes and never computes its own.
- Tick order and the divergence guard are engine authority; the UI reports the refusal.
- Season seed derivation and common-set checks are season-manager authority; the UI shows accept or reject.
- Gate and harness verdicts come from the validity layer; the UI maps them to rows and never upgrades an unverified gate.
