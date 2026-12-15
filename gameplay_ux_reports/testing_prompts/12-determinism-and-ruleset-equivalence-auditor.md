# Determinism and ruleset-equivalence auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the evidence stack already shows run identity (ruleset, catalog hash, state hash), a read-only verification of manifest, archive and state, a paged replay of state hashes, a V1-V13 gate ladder where each row expands to its verifier and a missing one reads `not evaluated`, a compare view that labels same or different seed and ruleset, and an in-game divergence log; but the seed itself is deliberately hidden, there is no stream table, no replay variants (call ids, batching, locale, ruleset switch), no seed-set panel, the mixed-ruleset compare warns instead of refusing, and the in-game Integrity desk has no gate board - so an auditor can inspect evidence but cannot run an equivalence test.

## What the prompt asks for

- Streams are isolated: each random stream addressed by seed, stream, day, phase and index, and a weather change never perturbs markets.
- Hashing is canonical across processes and locales.
- Call patterns do not matter: different call ids and batch groupings end in the same final state identity.
- The ruleset contract holds: a standard run hashes identically with or without realism code, and absent zone/grid/cohort keys are legacy-identical.
- System order is enforced: a divergent system set stops the run rather than silently changing the physics.
- Season seeds are checked: a mismatched common seed set is rejected, replicate seeds derive deterministically.
- Evidence is traceable: each metamorphic or nightly harness result maps to a published gate.
- Screens: a run card (seed, ruleset, version, schema, hash prefix with copy, date), a compare view (A and B labelled, verdict, first differing field with both values and the frame), a stream table, a gate board, a seed-set panel, a divergence log and an empty state.
- Controls: replay variant as a radio set, run as a picker, seed set as a multi-select - never free-text hashes or seeds; the hash prefix length stated with the full hash one copy away; the default variant preserves everything except call ids.
- The replay states what must match and what may differ before it starts, and the verdict stays until recorded as evidence or finding.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run identity card with seed, ruleset, hash | partial | partial | partial | `RunDetail.tsx:267-306` manifest with ruleset, catalog hash, state hash and "No seed is exposed"; `RunsScreen.tsx:120-140` table has no seed/ruleset/hash columns |
| Run picker instead of typing a reference | partial | partial | no | `CompareScreen.tsx:65-90` two text inputs "Paste a run reference"; Runs list rows open a run |
| Replay with a variant (call ids, batching, locale) | no | no | no | `RunDetail.tsx:312-434` is a read-only frame list; no variant controls |
| Ruleset switch in replay | no | no | no | no `realism` or ruleset switch in `src/_astro/src/islands`; only the compare warning reads rulesets |
| Mixed-ruleset comparison refused | partial | partial | no | `CompareScreen.tsx:143-151` warns "not comparable as a ranking" but still renders the chart |
| First divergent frame with both values | no | no | no | compare returns a NAV/cash series only (`routes/runs.ts:890-935`); no field diff |
| Stream table with addresses | no | no | no | `integrity-desk.tsx:1062-1063` "stream addresses ... are not published" |
| Gate board rows expand to a verifier | partial | partial | partial | `release-panel.tsx:38-97` in Runs detail; `STATE_LABEL` distinguishes missing-verifier, self-attested, not-reported, not-evaluated |
| Seed-set panel with a mismatch rejection | no | no | no | no common-seed surface in `src/_astro`; season/lens seeds exist server-side (`lens-evidence.ts:249-250`) |
| Divergence log with a report action | partial | partial | no | `integrity-desk.tsx:1038-1090`; `findings` store `integrity-plan.ts:680-780` |
| Hash prefix with length stated and full copy | partial | partial | no | `RunDetail.tsx:201-218` slices 12 and offers copy; the length is never stated |
| System-order divergence stops the run | no | no | no | guard is engine authority; no UI surface names the systems |
| Empty state | partial | n/a | n/a | Runs list "Persisted attempts..." with no empty card; no "No runs yet. Start one..." |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, buried or read-only; no = absent from that surface.

## Gaps

- **The seed is withheld.** `RunDetail.tsx:282` says "No seed is exposed", and the compare header only returns a `sameSeed` boolean (`routes/runs.ts:920-922`). The auditor's first identity field is missing; a blind seed policy is defensible, but it must be stated with the digest that stands in for it.
- **No replay variants.** There is no radio set for new call ids, regrouped batches, a different locale or a ruleset switch; the replay tab is a paginated frame list (`RunDetail.tsx:312-434`).
- **No stream table.** The integrity desk explicitly says stream addresses are not published (`integrity-desk.tsx:1062-1063`), so a stream bleed cannot be traced.
- **The mixed-ruleset compare is not refused.** `CompareScreen.tsx:143-151` shows a warning and still draws NAV and cash side by side; the prompt asks for a refusal with the reason and a nearest same-ruleset run.
- **No first-divergence diff.** Compare returns day-aligned NAV/cash only (`routes/runs.ts:890-935`); there is no field, frame, A value and B value.
- **No seed-set panel.** The multi-select of common season seeds and the replicate derivation have no UI.
- **No gate board in the farm.** `ReleasePanel` lives on the Runs detail page (`RunDetail.tsx:594-606`), not in the Guided Farm Evidence view; the Integrity desk has probes and a divergence log but no V-gate rows.
- **No system-order surface.** A stopped run would surface as an error code, not as "the system order diverged: X, Y" with the names and a report action.
- **Hash prefix length unstated.** Twelve characters are shown with copy, but nothing says "12 of 64"; a reader can mistake the prefix for the whole identity.
- **Run selection is by pasted reference.** Compare takes free text, not a picker over the run list by seed, ruleset and date.
- **No empty state.** There is no "No runs yet. Start one to get an identity to compare."

## Proposed UX

- **Run card** on Runs detail and as a drawer in the farm's Evidence view: `Seed 8f2c…a1 (digest; withheld when blind)`, `Ruleset standard · difficulty normal`, `Version 1.4.2 · schema 7`, `Hash 3d91be7c4a02 - 12 of 64 characters` with a copy button for the full value, and the date. Blind runs read `Seed withheld for this run · commitment 9ce0…` rather than a blank.
- **Runs list:** add `Ruleset`, `Seed (or digest)` and `Hash` columns, keeping the existing outcome, NAV and profit; runs are opened by row, not by typing.
- **Compare view:** two run pickers with seed/digest, ruleset and date; a mixed ruleset is refused with "These runs are not comparable: one is standard, one is realism_v1. Compare within a ruleset." and a button for the nearest same-ruleset run. The verdict block reads `identical` or `diverged at frame 914 · markets.grain.price · A 412 / B 415`, then the NAV chart as supporting context, not the verdict.
- **Replay options** in the run drawer as a radio set: `Different call ids (default)`, `Regroup the batches`, `Different locale`, `Ruleset: standard vs realism (physics must not change)`. Before it starts, a note states what must be identical (final state identity) and what may differ (call ids, transcript, locale-formatted text).
- **Stream table** in the Evidence view: stream name, address components (seed, stream, day, phase, index) and the value drawn, with a filter by run and day.
- **Seed-set panel** on the Runs desk: a multi-select of season seeds, the replicate derivation, and a clear rejection naming the offending seeds.
- **Gate board** in the farm's Evidence view: rows V1-V13 with state word, verifier id and an Evidence button that expands to the verifier result and a `not published` section for what the dashboard cannot show (`release-evidence.ts:19-125`). An unlinked gate reads `unverified` in words with a neutral shape, never a green dot.
- **Divergence log** keeps the wire-shown rows and adds a `Report` action that writes a finding; the empty state says a clean run and an unrecorded run look the same.

Primary flow: open a run's identity -> choose a replay variant -> read what must match -> run -> read `identical` or the first divergent frame -> record as evidence or finding -> the gate row updates.

## Data and server needs

- Seed or seed digest in `RunListItem` and the compare header, with the blind-seed policy stated (`protocol.ts:160-172`; `routes/runs.ts:344`). The session already has `seedVisible` and a conditional seed (`protocol.ts:981-982`).
- A compare payload with the first divergent frame: day, tick, field path, A value, B value - not only NAV series (`routes/runs.ts:890-935`).
- Stream addresses for a drawn value, or an explicit projection that says they are not recorded.
- A ruleset refusal on the compare route (or a UI guard that never renders the chart) in addition to `sameRuleset`.
- Replay variant support or an honest "replay is read-only; variants are not supported" on the screen.
- Gate rows for the in-game Evidence view, reusing `ValidityGateRowView` and `release-evidence.ts`.
- A common seed-set check with the offending seeds named (`season/attempt.ts` authority).
- The system-order divergence reason with the system names from the engine guard.

## Accessibility

- Keyboard path through the run list, the compare pair pickers and the gate-board rows; each gate row expands with Enter, and Escape closes the diff and returns focus to the gate.
- Status is icon + text + colour: identical, divergent, unverified, rejected.
- Hashes are monospace with a copy button and a stated prefix length; diffs are text with context lines, readable by a screen reader.
- Reduced motion: no hash scramble; values settle immediately. Colour is never the only carrier of a gate state.
- At 360 px the compare view stacks A above B with each side labelled, long hashes wrap or scroll inside a labelled box, and the gate board is a one-column list.

## Player mental model and learnability

- **Prerequisites:** the same seed should produce the same run, and a benchmark score depends on that.
- **Likely misconception:** that a green summary means the gate ran. The correction: every gate expands to its verifier result, and an unlinked gate reads unverified.
- **First success:** replay one run with different call ids and see the identical final hash.
- **Teaching order:** run identity -> call-pattern invariance -> cross-process/locale hash -> stream isolation -> ruleset contract -> system order -> gate evidence.
- **Safe practice:** everything is read-only evidence; a replay creates a new run and never mutates the original.

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every aggregate expands to its gate rows; recovery: the failing row links to evidence.
- **A diff is misread as a regression** - prevention: each side is labelled with its run, mode and ruleset; recovery: open the replay at the exact frame.
- **A provisional result is read as final** - prevention: status labels distinguish provisional and final; recovery: compare against the next run.
- **A hash prefix is trusted as the whole identity** - prevention: the full hash is copyable and the prefix length is stated; recovery: compare full values.
- **An empty gate status reads as passed** - prevention: `unverified` in words with a neutral shape, never blank or green; recovery: a `Request evidence` action starts the harness.
- **Two runs are compared across rulesets** - prevention: the picker disables other-ruleset runs with the reason; recovery: it offers the nearest same-ruleset run.

## Emotional experience and pacing

- **Before:** healthy scepticism.
- **During:** diligence while tracing a value to its stream and a gate to its verifier.
- **After:** confidence when the numbers reconcile; a useful unease when they do not.
- **Peak and ending:** the peak is the identical hash after a deliberately different call pattern; the ending is a release seal every gate row supports. Remove blind trust: no green without a trace.

## Juice and feedback moments

- **Hashes match** (level 2): the two prefixes align with a check chip and the word `identical`; reduced motion: static; sound: none.
- **Divergence found** (level 2): the differing field is held with both values; reduced motion: static; sound: one low note, opt-in.
- **Gate verified** (level 1): the row ticks with its verifier id, no celebration; reduced motion: static tick; sound: none.
- **Release sealed** (level 3, earned): the seal settles with the run reference; reduced motion: static seal; sound: quiet completion, opt-in.

## Open questions

- How much of the evidence should a non-researcher ever see?
- Should the compare view ever mix boards? (No - but how is that made obvious without a warning wall?)
- Is a hash meaningful to a student, or should it always live behind `Show proof`?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A replay with different call ids or batching reaches the same final state identity, or the divergence is shown at the first frame with both values.
- [ ] Standard runs hash identically with and without realism code.
- [ ] A mixed-ruleset comparison is refused with a reason, not merely warned.
- [ ] Each gate row expands to a verifier result, and an unlinked gate reads unverified.
- [ ] A seed-set mismatch is rejected with the offending seeds named.
- [ ] A system-order divergence stops the run with the system names shown, never silently.
- [ ] No run id, stream address key or raw tool name is the primary label; runs are picked by seed, ruleset and date, and stream values read under their names.
- [ ] The hash is shown with its prefix length stated and the full value copyable, and every comparison names the two runs it compares.
- [ ] The replay states what must match and what may differ before it starts, and the verdict stays in view until recorded as evidence or finding.
- [ ] An unverified gate is never rendered green or blank.
- [ ] The compare view and gate board are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- RNG streams and canonical hashing are core authority (`core/rng.ts`, `core/canonical.ts`); the UI displays addresses and hashes and never computes its own.
- Tick order and the divergence guard are engine authority; the UI reports the refusal.
- Season seed derivation and common-set checks are season-manager authority (`season/attempt.ts`); the UI shows accept or reject.
- Gate and harness verdicts come from the validity layer; the UI maps them to rows and never upgrades an unverified gate.
- Replay variants need a runner endpoint that can re-execute with different call ids or batching; until it exists the UI says so instead of faking a comparison.
