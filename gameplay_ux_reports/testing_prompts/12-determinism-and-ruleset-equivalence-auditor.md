# Determinism and ruleset-equivalence auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported, on the evidence side where it belongs.** The dashboard's honesty about publication gates is unusually strong: `ReleasePanel` maps V1-V13 gate states to plain words including `missing verifier`, `not reported` and `not evaluated`, marks V10/V11/V12 conditional, and opens each row into an evidence drawer (`src/_astro/src/components/play/release-panel.tsx:19-37,39-137`); `release-evidence.ts` lists, per gate, exactly what is "not published" and why - including V5 realism parity as "the bench artifacts exist on disk but no route serves them" (`src/_astro/src/game/release-evidence.ts:1-137`). `evidence-card.tsx` keeps baselines as digests and says two rows are "not recomputed" without a rerun artifact (`evidence-card.tsx:464-...`), and `CompareScreen` prints "Different seeds; comparison is descriptive only" and "mixed rulesets" (`src/_astro/src/islands/CompareScreen.tsx:131-149`). What is missing is the *verdict surface the prompt imagines*: no first-divergent-frame compare, no stream-address table, no replay variant picker, no gate→verifier expansion that upgrades an unlinked gate, and no hard refusal - mixed rulesets are described, not disabled. This is an evidence surface (juice level 0) and should stay sober.

## What the prompt asks for

- Streams isolated by seed, stream, day, phase and index; a weather draw never perturbs markets.
- Hashing canonical across processes and locales for state, prompts, catalogs and results.
- Different call ids and batch groupings end in the same final state identity.
- Standard hashes identically with or without realism code; absent zone/grid/cohort keys are legacy-identical.
- System order enforced; a divergent set throws rather than silently changing physics.
- Season seeds checked; a mismatched common set rejected; replicate seeds derived deterministically.
- Evidence traceable: each harness result maps to a published gate.
- Run card with short hash prefix and copy, compare view with first divergent field/frame, stream table, gate board, seed-set panel, divergence log and empty state.
- Replay states what must match and what may differ before it starts; verdict stays until recorded as evidence or finding.
- Accessibility: keyboard run list/compare/gate board, monospace hashes with copy, reduced motion, 360 px stacked compares, axe-clean.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but described rather than actionable; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run identity: seed, ruleset, hash prefix, copy | partial | partial | partial | `evidence-card.tsx:739-...` run report; `farm-summary.tsx:273-319` ruleset badge and catalog hash with copy; `integrity-plan.ts:402-403` 12-char `shortHash` |
| Compare first divergent frame with both values | no | partial | no | `CompareScreen.tsx:40-49,131-149` compares runs and warns on seed/ruleset; no frame diff |
| Replay with changed call ids / batching | no | no | no | No replay-variant control found in the client |
| Standard vs realism parity evidence | no | no | no | `release-evidence.ts:51-54` says the parity check does not exist and no route serves the artifact |
| Stream-address table | no | no | no | No stream table in client or server view; `verification-panel.ts` is field verification, not RNG streams |
| System-order divergence surfaced | partial | no | no | `integrity-desk.tsx:1038-...` divergence log over wire diffs; no system-set refusal card |
| Season seed set checked / mismatch named | partial | no | no | `CompareScreen.tsx:131` "Different seeds; comparison is descriptive only"; no common-set panel |
| Gate board with verifier per row | yes | no | no | `release-panel.tsx:39-87,177-231` state, verifier class, evidence button |
| Unlinked gate reads unverified, never green | yes | no | no | `release-panel.tsx:19-26,106-109` `not-evaluated` / `missing-verifier` and drawer note |
| Not-published evidence listed per gate | yes | no | no | `release-evidence.ts:23-131`; `release-panel.tsx:60-65,124-135` |
| Baselines shown as digests, not recomputed | yes | partial | no | `evidence-card.tsx:464-505` seed digests and "not recomputed" without a rerun artifact |
| Mixed-ruleset comparison refused | no | partial | no | `CompareScreen.tsx:136-149` labels it descriptive, does not disable the pair |
| Snapshot commits for replay traceability | partial | partial | partial | `history-desk.tsx:569-651` commits with day/phase/tick and save cursor |
| Empty state / record as evidence or finding | partial | no | no | "No evidence bundle is stored with this run" `evidence-card.tsx:731-...`; no record action on a verdict |

## Gaps

- **No first-divergent-frame view.** `CompareScreen.tsx:40-49` posts a compare request and renders a chart with seed/ruleset warnings (`:131-149`); there is no "differs at frame 914, field markets.grain.price, A 412 / B 415" row and no replay action for that frame.
- **No replay-variant picker.** Nothing in the client lets the player choose new call ids, regrouped batches, a different locale or a ruleset switch; the prompt's central experiment is not a player action here.
- **Realism parity is explicitly absent.** `release-evidence.ts:51-54` says the standard-versus-realism hash check "does not exist yet" and no route serves the artifacts; the UI correctly shows "not published" instead of a verdict.
- **No stream table.** Streams are core RNG authority; no address (seed/stream/day/phase/index) or drawn value is projected, so a bleed cannot be shown.
- **A mixed-ruleset comparison is described, not refused.** `CompareScreen.tsx:136-149` prints "mixed rulesets" and "The chart is descriptive only"; the picker does not disable the incompatible run.
- **Gate rows carry verifier class but not a linked verdict the player can challenge.** `release-panel.tsx:77-84` shows `verifierClass ?? 'not published'` and an Evidence button; a gate whose verifier is absent is correctly `not-evaluated` (`:19-26,106-109`), which is the right honesty baseline but not the "expand to verifier result" the prompt asks for.
- **Chain naming is confusing.** `chain-view.tsx:23-131` is a cross-entity failure chain, not the snapshot hash chain; snapshot commits live in `history-desk.tsx:569-651`. A student cannot find "chain validity" from the Evidence desk.
- **Hashes are digests where privacy matters, but prefix length is not stated.** `integrity-plan.ts:402-403` truncates to 12 characters and `farm-summary.tsx:315-318` shows a short catalog hash with a copy button; no component states "12 of 64 characters" beside it.
- **Redaction is good.** `evidence-card.tsx:464-505` presents seeds only as digests and refuses to claim a match without a rerun artifact - keep this.

## Proposed UX

Reuse Runs, Compare, the Evidence card and the Release panel; add a compare-diff drawer and a gate-evidence expansion, no new desk.

- **Run card:** seed as digest, ruleset, version, schema, final hash prefix with an explicit `12 of 64 characters` label and a copy button for the full value (`integrity-plan.ts:402-403`, `farm-summary.tsx:306-319`).
- **Replay dialog:** a radio set - `new call ids`, `regrouped batches`, `different locale`, `ruleset switch` - with a pre-start statement: "Final state identity must match; call ids and transcript may differ; locale-formatted text may differ." Confirm creates a new run and never mutates the original (read-only evidence).
- **Compare view:** A and B labelled with seed digest, ruleset and date; verdict `identical` or `first divergence at frame N - <field> - A: x, B: y`, with the two values side by side and a `Replay this frame` action. If rulesets differ, the other run stays disabled in the picker with "Compare within a ruleset - this one is realism_v1" and the nearest same-ruleset run offered.
- **Stream table** (evidence drawer, only when the server publishes it): stream name, seed/stream/day/phase/index address and the value drawn, so a weather/market bleed is visible; otherwise an honest "stream addresses not published" row.
- **Gate board:** keep `release-panel.tsx`'s state labels; expand each row to its verifier result with reportHash/artifact reference, and render `not-evaluated` in words with a neutral shape, never green or blank (`release-panel.ts:19-26,106-109`).
- **Seed-set panel:** common seeds as digests, replicate derivation note, and a rejection naming the offending seeds when a set mismatches.
- **Divergence log:** every mismatch with run pair, field, frame and a `Record as finding` action that pins it in the Integrity findings store (`integrity-desk.tsx:1153-1224`).
- **Empty state:** "No runs yet. Start one to get an identity to compare." and "No evidence bundle is stored with this run" (`evidence-card.tsx:731-...`).

Primary flow: run identity → replay variant → verdict → divergent frame → stream address → gate evidence → record as evidence or finding.

## Data and server needs

- A compare payload with the first divergent frame, field and both values; `CompareScreen.tsx:40-49` only receives a run-level verdict today.
- A replay endpoint that creates a new run from variant choices and returns its hash; no such control exists in the client.
- A stream-address projection (seed/stream/day/phase/index and drawn value) - core RNG authority the UI cannot compute.
- Verifier result and artifact reference linked to each V-gate row; `release-panel.tsx:89-136` already has the drawer shape, but the link data is not published (`release-evidence.ts` lists the gaps).
- A seed-set common/replicate check with the offending seeds named; `CompareScreen.tsx:131` only has a descriptive warning.
- Standard-versus-realism parity artifacts served by a route; `release-evidence.ts:51-54` says they are on disk but not served.
- Snapshot ids and hashes keyed for replay frames; `history-desk.tsx:569-651` has commits but no frame-level index.
- Redaction: seeds as digests (`evidence-card.tsx:464-505`), full hash copy available only to an operator; no raw verifier id on a student surface.

## Accessibility

- Keyboard path through the run list, compare pairs and gate board; each gate row expands with Enter and Escape closes the drawer and returns focus (`release-panel.tsx:81-84` opens rows via a button; `action-dialog.tsx:262-285` is the focus pattern).
- Status is icon + text + colour: identical, divergent, unverified, rejected (`release-panel.tsx:19-26` already words every state).
- Hashes are monospace with a copy button and a stated prefix length (`farm-summary.tsx:306-319`; add the length in words).
- Reduced motion: no hash scramble animation; values settle immediately. This is a level-0 evidence surface (`juice.ts:11-16`: AI 0/1, manual 1; evidence stays ledger-like).
- Diffs are text with context lines readable by a screen reader; at 360 px compare stacks A above B, long hashes wrap inside a labelled box, and the gate board is one column.
- 44 px targets on the copy and Evidence buttons; `release-panel.tsx:81-84` uses `size="sm"` today.

## Player mental model and learnability

- **Prerequisites:** the same seed should produce the same run, and a benchmark's score depends on that.
- **Likely misconception:** a green summary means the gate ran. Correction: every gate expands to its verifier and an unlinked gate reads `not-evaluated` (`release-panel.tsx:19-26,106-109`).
- **First success:** replay one run with different call ids and see the identical final hash, or see the honest "not published" where the artifact is missing.
- **Teaching order:** run identity → call-pattern invariance → cross-process/locale hash → stream isolation → ruleset contract → system order → gate evidence.
- **Safe practice:** all read-only evidence; a replay creates a new run and never mutates the original (`release-panel.tsx` is display-only).

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every aggregate expands to gate rows (`release-panel.tsx:124-135`); recovery: the failing row links to evidence.
- **A diff is misread as a regression** - prevention: each side is labelled with run, mode and ruleset (`CompareScreen.tsx:242` shows Ruleset); recovery: open the replay for the exact frame.
- **A provisional result is read as final** - prevention: distinguish provisional and final in words (`evidence-card.tsx:464-...` says "not recomputed"); recovery: compare against the next run.
- **A hash prefix is trusted as the whole identity** - prevention: state `12 of 64 characters` and offer full copy (`integrity-plan.ts:402-403`); recovery: compare full values.
- **An empty gate status is read as passed** - prevention: `not-evaluated` in words with a neutral shape (`release-panel.tsx:19-26`); recovery: a request-evidence action starts the harness.
- **Two runs compared across rulesets** - prevention: disable the other ruleset in the picker with the reason (today it is only a text warning at `CompareScreen.tsx:136-149`); recovery: offer the nearest same-ruleset run.
- **A mixed-ruleset warning is dressed as a verdict** - prevention: keep the `descriptive only` wording (`:131`) and add a `not ranked` chip; recovery: the same-ruleset alternative.

## Emotional experience and pacing

- **Before:** healthy skepticism.
- **During:** diligence tracing a value to its stream and a gate to its verifier - calm, level 0.
- **After:** confidence when numbers reconcile; useful unease when they do not, with an honest "not published" where the server has no artifact.
- **Peak and ending:** the peak is an identical hash after a deliberately different call pattern; the ending is a release seal every gate row supports. Remove blind trust: no green without a trace (`release-panel.tsx:19-26`).

## Juice and feedback moments

- **Hashes match** (level 2 at most, on a Guided presentation of an evidence result): prefixes align with a check chip and the word "identical"; reduced motion: static; sound: none. Keep level 0 on the evidence surface itself.
- **Divergence found** (level 2): the differing field is held with both values; reduced motion: static; sound: one low note, opt-in.
- **Gate verified** (level 1): the row ticks with its verifier class, no celebration (`release-panel.tsx:73-75`); reduced motion: static; sound: none.
- **Release sealed** (level 3, earned, on a ceremony surface only): the seal settles with the run reference; reduced motion: static; sound: quiet completion, opt-in.

## Open questions

- How much of the evidence should a non-researcher ever see, and where is the "show proof" reveal?
- The compare view should not mix boards - but how is that made obvious before a player has read the warning text?
- Is a hash meaningful to a student, or should it always sit behind an expandable "show proof" disclosure?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (replay creates a new run, never mutates the original).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A replay with different call ids or batching reaches the same identity, or the first divergent frame is shown.
- [ ] Standard parity is shown only when the server publishes it; otherwise "not published" (`release-evidence.ts:51-54`).
- [ ] A mixed-ruleset comparison is refused with a reason, not just described (`CompareScreen.tsx:136-149`).
- [ ] Each gate row expands to a verifier result, and an unlinked gate reads `not-evaluated` (`release-panel.tsx:19-26,106-109`).
- [ ] A seed-set mismatch is rejected with the offending digests named.
- [ ] A system-order divergence stops the run with the names, never silently.
- [ ] No run id, stream key or raw tool name is the primary label; runs are picked by seed digest, ruleset and date.
- [ ] The hash shows its prefix length and the full value is copyable (`integrity-plan.ts:402-403`).
- [ ] The replay states what must match before it starts and the verdict stays until recorded.
- [ ] The compare view and gate board are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- RNG streams and canonical hashing are core authority; the UI displays addresses and hashes and never computes its own.
- Tick order and the divergence guard are engine authority; the UI reports a refusal payload only.
- Season seed derivation and common-set checks are season-manager authority; the UI shows accept or reject.
- Gate and harness verdicts come from the validity layer; the UI maps them to rows and never upgrades `not-evaluated` to a pass (`release-panel.tsx:19-26`).
- First-divergent-frame data, stream addresses and served parity artifacts are server projections that do not exist today; without them the compare drawer cannot be built as a UI-only change.
