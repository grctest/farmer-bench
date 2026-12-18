# Canonical replay - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/10-canonical-replay-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a solid inspectability floor. The Replay tab renders a frame timeline with per-frame `stateHash`, frame inspection and a section-level diff (`src/_astro/src/islands/RunDetail.tsx:390-589`; `src/_elysia/app/src/protocol.ts:253-292`), and verification is explicitly read-only with manifest, archive and state-hash checks (`:258-306`; `src/_elysia/app/src/protocol.ts:780-797`). Crucially, a separate `stateInvariants` verdict is shown beside the hash checks (`RunDetail.tsx:857-879`), which is the current answer to "hash-valid but domain-invalid". What is missing is the *comparison* story: no first-divergence frame named with both hashes, no expected end hash before replay, no re-run/compare of two seeds, no sealed-vs-recorded manifest hashes side by side, no one-hash-per-action guarantee in the replay view, and the frame-state panel dumps raw JSON into a `<pre>` (`RunDetail.tsx:544-546`).

## What the prompt asks for

- A canonical hash chip shown before and after an action, with one value and a "canonical" badge.
- The facade hash being the canonical hash, not a second opinion.
- Replay reproducing frames and naming the first divergence.
- Manifest verification comparing the sealed artifact with the recorded hash.
- Re-running the same seed twice and comparing byte for byte.
- A hash-valid but domain-invalid state flagged as its own thing.
- Hash chip with copy button; frame timeline with match/mismatch and "unavailable" per cell.
- Replay preview naming frame count, expected end hash and that nothing is written.
- A receipt "N of N frames reproduced — end hash X — manifest verified" until dismissed.
- Keyboard grid navigation, icon + word states, grouped copyable hashes, 360 px wrapped hashes.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Canonical state hash on a call | partial | partial | partial | `src/_astro/src/components/game/outcome-banner.tsx:319-340`; `src/_elysia/app/src/protocol.ts:4798-4801` |
| One hash per action, no intermediate values | partial | partial | no | Replay frames show one hash each (`src/_astro/src/islands/RunDetail.tsx:438-447`); no facade-vs-canonical pair |
| Replay frame timeline with hashes | partial | partial | partial | `src/_astro/src/islands/RunDetail.tsx:414-520`; `src/_elysia/app/src/protocol.ts:253-265` |
| First divergence named with both hashes | no | no | no | No divergence computation; `FrameDiffView.fromHash/toHash` is published but unused (`src/_elysia/app/src/protocol.ts:286-292`) |
| Replay preview with expected end hash | no | no | no | Replay starts from a slider/buttons with no preview stage (`RunDetail.tsx:430-517`) |
| Read-only verification | yes | partial | no | `src/_astro/src/islands/RunDetail.tsx:258-268,302-304` |
| Manifest / archive / state-hash checks | yes | partial | partial | `src/_astro/src/islands/RunDetail.tsx:269-305,820-856` |
| Sealed vs recorded manifest hashes side by side | no | no | no | Only booleans for manifest/archive and one state hash (`src/_astro/src/islands/RunDetail.tsx:271-301`) |
| Separate domain-validity verdict | partial | partial | no | `stateInvariants` pass/rejected shown separately (`RunDetail.tsx:857-879`) |
| Re-run seed and compare frames | no | no | no | No re-run control; `src/_astro/src/game/integrity-plan.ts:354-357` only asks about repeated calls |
| Frame diff | partial | partial | partial | Section-level changed/summary (`RunDetail.tsx:552-586`); no field-level hashes |
| Frame inspection | partial | partial | no | `getReplayState` renders cash/debt/NAV and raw JSON (`RunDetail.tsx:524-549`) |
| No raw JSON on player surface | no | no | no | `JSON.stringify(state.observation, null, 2)` in a `<pre>` (`RunDetail.tsx:544-546`) |
| Replay receipt with end hash | no | no | no | No receipt component in the Replay tab |
| "Unavailable" cell instead of blank/match | partial | partial | no | Verify shows "not published" for missing state hash (`RunDetail.tsx:850-854`) |

## Gaps

- **No first-divergence story.** `FrameDiffView` publishes `fromHash` and `toHash` (`src/_elysia/app/src/protocol.ts:286-292`), but the diff card renders only section names, a changed badge and a text summary (`src/_astro/src/islands/RunDetail.tsx:569-584`). There is no "first divergence at frame 87" link and no comparison of two runs.
- **No replay preview or receipt.** The Replay tab offers a range slider, "Inspect frame", from/to inputs, "Compute diff" and paging (`RunDetail.tsx:430-517`); nothing states the frame count, the expected end hash or "nothing will be written", and no result stamp persists.
- **Manifest verification is a boolean, not two hashes.** `VerifyRunView.checks` has `manifest: boolean`, `archive: boolean | null` and one `stateHash` (`src/_elysia/app/src/protocol.ts:780-786`); the UI prints "verified"/"failed" (`RunDetail.tsx:269-301`). There is no sealed-vs-recorded pair to compare, so a green badge has no visible basis.
- **Hash-valid vs domain-invalid is only partially separated.** The `stateInvariants` row (`RunDetail.tsx:857-879`) is a genuine separate verdict, but it sits inside the same Boundaries tab and is described as "not published (no snapshot to check)" when absent; the prompt wants a persistent two-line gap card with "Hash matches" and "Invariant failed" never merged.
- **Raw JSON reaches the player.** `JSON.stringify(state.observation, null, 2).slice(0, 20_000)` is rendered in a `<pre>` (`RunDetail.tsx:544-546`), violating "no JSON on a player surface"; it is inside a `<details>` so it is one layer down, but it is still the only frame-state detail.
- **The replay family is about idempotency, not byte equality.** `replay` asks "Does a repeated call post twice?" (`src/_astro/src/game/integrity-plan.ts:354-357`), and the probe card reads journal witnesses (`src/_astro/src/components/game/integrity-desk.tsx:1931-1949`); it is not a canonical-replay verifier.
- **A missing frame hash is not a third state.** The replay timeline shows `frame.stateHash` directly (`RunDetail.tsx:444-446`); no "unavailable" cell exists for a frame whose hash was not published.

## Proposed UX

- **Canonical hash chip (reuse outcome banner witness strip):** one short labelled hash with "canonical" badge and a full-value copy; the same source feeds the chip before and after an action, with no intermediate values. Reuse `shortHash` (`src/_astro/src/components/game/outcome-banner.tsx:402-404`).
- **Replay preview and receipt:** before Start, name frame count, expected end hash and "nothing is written"; after, keep "142 of 142 frames reproduced — end hash 9f3a… — manifest verified" with links to first and last frame until dismissed.
- **Frame timeline (reuse Replay tab):** keyboard grid with up/down between frames, Enter to open a frame's action and hash, Escape back to the index. Each cell is match / mismatch / unavailable (icon + word). On a mismatch, name the first divergent frame with both hashes and one-click open it.
- **Manifest card:** show sealed hash and recorded hash together before any "verified" word; a mismatch is a worded finding. Reuse `RunManifestView.stateHash`/`catalogHash` (`src/_elysia/app/src/protocol.ts:219-228`) as the single source.
- **Domain gap card:** keep "Hash matches" and "Invariant failed" on separate lines, sourced from `stateInvariants` (`src/_elysia/app/src/protocol.ts:792-796`); never merge them into a pass.
- **Re-run compare:** run the same seed twice and show side A, side B and the first divergence; read-only, nothing overwritten.
- **Frame state:** replace the raw `<pre>` with a labelled summary (cash, debt, NAV, ledger rows, events) and an "Observation" expander whose text is a plain-language summary, with the raw payload kept one layer down for the operator only.
- **AI cockpit:** brief job rows with hash before/after; no celebration for a match.

## Data and server needs

- Publish a canonical-hash field explicitly identified as canonical, so the UI never chooses between a facade hash and a second source.
- Add a replay-verification endpoint returning `framesReproduced`, `expectedEndHash`, `actualEndHash`, and `firstDivergence { frame, expected, actual }` with an `unavailable` state for missing hashes.
- Extend `VerifyRunView` with `sealedManifestHash` and `recordedManifestHash` so "verified" has visible evidence; keep `stateInvariants` separate (`src/_elysia/app/src/protocol.ts:780-797`).
- Add a re-run/compare route for two run references with a first-divergence result; the UI must not replay the engine itself.
- Publish per-frame action names in words so a divergent frame can be opened meaningfully.
- Privacy: none; hashes are grouped and copyable, short by default.

## Accessibility

- Hashes are monospace, grouped and copyable; the short form is shown first with the full value one layer down.
- The frame table is keyboard navigable; a divergent frame is reachable from its index; match, mismatch and unavailable are icon + word, never colour alone.
- Reduced motion: the timeline does not auto-scroll; sound is opt-in (one low note on divergence) with a visual twin.
- Plain words — "same result" — before "bit-identical".
- At 360 px hashes wrap in grouped chunks without horizontal scroll; Copy and Verify are 44 px targets whose accessible names include the short hash; axe is clean.

## Player mental model and learnability

- **Prerequisites:** the student knows the same seed and the same actions should produce the same run.
- **Likely misconception:** a matching hash means the state is valid. The separate `stateInvariants` row (`RunDetail.tsx:857-879`) is the current correction; it needs a two-line gap card to make the distinction stick.
- **First success:** a replay that ends on the same hash as the run.
- **Teaching order:** hash → replay → manifest → re-run → domain gap.
- **Safe practice:** replay and compare are read-only; the validity probe runs on a practice state.

## Usability risks

- **A matching hash is read as valid** — prevention: separate validity row and gap card; recovery: open `stateInvariants`.
- **A frame mismatch is read as a different run** — prevention: show both hashes and the frame index; recovery: open the frame.
- **A manifest is trusted without verification** — prevention: surface the Verify action and both hashes; recovery: re-verify.
- **Trust risk: a "verified" badge with no verifier** — prevention: recorded and computed hashes shown together; recovery: report the mismatch.
- **A truncated hash mistaken for another run's** — prevention: label the short form and keep the full hash one focus away; recovery: open the manifest card with both values.
- **A missing frame hash reads as a match** — prevention: "unavailable" in the cell, never blank; recovery: the export keeps the frame with its gap named.

## Emotional experience and pacing

- **Before:** expectant — a run should be repeatable.
- **During:** forensic attention as frames pass; the surface stays at level 0-1 like all evidence views.
- **After:** settled on a clean match, or focused on the first divergence.
- **Peak and ending:** the peak is the first divergence or the clean end hash; the ending is a verified manifest. No confetti, no motion in the timeline.

## Juice and feedback moments

- **Hash matches** (level 1): the chip settles on one value; reduced motion: instant; sound: none.
- **Divergence found** (level 2): the frame row holds with both hashes; reduced motion: static; sound: one low note, opt-in.
- **Manifest verified** (level 3 — rare, earned, end of verification): the seal stamps the run reference; reduced motion: static seal; sound: quiet completion, opt-in. Evidence views default to level 0; level 3 is a deliberate exception for a completed verification, never a routine replay.

## Open questions

- How many frames before the timeline needs a summary layer?
- Should students see hashes at all, or only "matches" and "differs"?
- What is the right wording for hash-valid but domain-invalid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The hash shown before and after an action is the canonical hash.
- [ ] A replay reproduces every frame or names the first divergence.
- [ ] Manifest verification compares the sealed artifact with the recorded hash.
- [ ] A hash-valid but domain-invalid state is flagged separately.
- [ ] An unavailable check says "unavailable", never "verified".
- [ ] The hash chip shows one canonical value with its source, and the replay never shows intermediate hashes for one action.
- [ ] The first divergence is named by frame index with both hashes, and one click opens that frame.
- [ ] The manifest card shows the sealed and recorded hashes together before any "verified" word.
- [ ] The domain gap card keeps "Hash matches" and "Invariant failed" on separate lines, never merged into a pass.
- [ ] A test would fail if the facade hash and the canonical hash disagreed.

## Core dependencies (out of scope)

- Canonical hashing, the replay timeline and manifest verification are engine authority (`src/farmbench`); the UI displays hashes and verdicts.
- Domain validity is engine-owned; the gap card shows `stateInvariants` without re-running the invariants.
- The divergence, re-run compare and two-hash manifest projection need server publication; today only booleans and one hash are projected (`src/_elysia/app/src/protocol.ts:780-797`).
- If a hash or frame is not published, the view keeps an honest unavailable state.
