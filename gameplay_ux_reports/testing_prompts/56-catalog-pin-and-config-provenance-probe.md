# Catalog pin and configuration provenance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/56-catalog-pin-and-config-provenance-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the pin is recorded at creation, shown as a catalog chip in the run details, the history desk and the manifest, enforced on restore and on replay/resume, and Compare names each side's catalog and ruleset; but there is no configuration list with board keys, no mid-season swap control or refusal receipt, no "can these two rank together?" verdict, and Replay never shows the catalog it read.

## What the prompt asks for

- Pin at creation: `createRun` records the catalog hash and refuses a mismatched hash at open.
- No hot swap: replacing the catalog file mid-season cannot silently reprice the live run.
- Config in provenance: ruleset, cell size, fairness knobs and observability are in the manifest or force a separate comparison row.
- Publication gate: two differently configured runs cannot land on the same ranked board.
- Replay uses the pin: replay reads the pinned catalog, not whatever is on disk later.
- A pin seal with catalog name, hash, creation tick and a verified/mismatched badge.
- A configuration list per flag with value, manifest presence and board key.
- A swap dialog that shows the pinned hash and the candidate hash before the attempt.
- A compare drawer that answers "can rank together?" in words.
- A manifest entry with a restore check on reopen.
- Learning goal: the student can explain why "same seed" is not "same run".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pin recorded at creation | yes | yes | yes | `catalogHash: catalog.hash` is finalized in `facade.ts:223`; run meta stores it (`run-store.ts:343-349`); the session view exposes it (`protocol.ts:1027-1032`) |
| Mismatch refused at open | yes | yes | yes | `restoreRun` throws on a catalog mismatch (`facade.ts:260-266`); resume compares run meta to the loaded catalog (`manager.ts:1675-1682`); replay/resume is guarded by `assertCatalogHashMatches` (`dispatcher.ts:396-407`) |
| Pin visible on an active run | partial | partial | partial | A copyable `catalog <hash>` chip sits in the Run details popover (`farm-summary.tsx:308-320`) and the history rollback panel (`history-desk.tsx:609-615`); nothing on the main HUD |
| Configuration list with board keys | no | no | no | Run details shows ruleset, difficulty, fidelity, practice and autonomy as badges (`farm-summary.tsx:279-306`); no cell size, fairness knob or board key |
| Mid-season swap dialog | no | no | no | No catalog input exists on the New farm card (`start-farm-screen.tsx:37-54`, `:112-146`); `CreateSessionRequest` has no catalog or ruleset field (`protocol.ts:966-981`) |
| Compare two runs with pins | partial | partial | partial | Each side card shows Ruleset and Catalog pin (`CompareScreen.tsx:239-249`); seed and ruleset verdicts are words (`:126-150`), but no catalog verdict |
| Manifest entry and restore check | partial | partial | partial | Manifest card lists ruleset, difficulty, observability, perturbation, catalog and state hash (`RunDetail.tsx:277-304`); the Records tab shows run vs current catalog with a bound/mismatch badge (`RunDetail.tsx:806-840`) |
| Publication gate / separate board | no | no | no | `detectAdapterDrift` already sets `catalogsChanged` and `requiresNewEntry` (`bundles.ts:93-118`), but no dashboard surface shows a board key or a rankability verdict |
| Replay reads and shows the pin | partial | partial | partial | The dispatcher enforces the pin (`dispatcher.ts:396-407`), but the Replay panel only shows index, tick, day, phase and state hash (`RunDetail.tsx:344-364`) |
| Receipt for a refusal or config change | no | no | no | A mismatch only surfaces as an error string on resume (`manager.ts:1678-1680`) or a destructive badge (`RunDetail.tsx:806-812`) |
| Empty state "No run open..." | no | no | no | No pin card exists to carry an empty state |

Legend: yes = the dashboard supports it end to end; partial = data or a fragment is visible but the player-facing task is incomplete; no = nothing in the dashboard supports it.

## Gaps

- **No pin seal.** The header shows mode, day/phase and rounds left (`GameScreen.tsx:751-765`); catalog identity lives two clicks deep in Run details and is a hash chip, not a named seal (`farm-summary.tsx:308-320`).
- **Run setup cannot express a configuration.** The form sends only mode, participant, seed, days and blindSeed (`start-farm-screen.tsx:43-53`), even though the request schema already accepts observability, stance and practice (`protocol.ts:966-981`) and `RunConfigState` carries profileIds and observability (`run-config.ts:56-70`).
- **No configuration list.** Nothing renders each flag with its value, manifest presence and board key; the manifest only records ruleset, difficulty, observability and perturbation (`run-manifest.ts:17-27`).
- **No swap control or refusal receipt.** A student cannot attempt the hot swap, so the best teaching moment (two hashes side by side, then a refusal) does not exist.
- **Compare stops at ruleset.** `CompareView` carries `sameSeed` and `sameRuleset` only (`protocol.ts:713-716`); catalog pins are displayed but never compared, and no "same board?" answer is written.
- **Replay hides the catalog.** The route reads the pinned run but the frame view (`protocol.ts:220-229`) has no catalog field, so a reproducible-looking replay cannot prove which catalog it used.
- **No publication preview.** `requiresNewEntry` is computed in core (`bundles.ts:108-118`) with no UI consumer.
- **No teaching.** Hints, tutorial and glossary have no catalog-pin or configuration vocabulary (`hints.ts`, `tutorial.ts`, `glossary.ts`).

## Proposed UX

- **Pin seal** in the run details header and the Guided HUD: a small seal glyph + "Catalog pinned" + the catalog name + a 12-character hash prefix in monospace with a copy control; expanding shows the full hash, the creation tick and "verified at open" or an amber "not verified since restore".
- **Configuration list** as a real two-column table under the seal: flag name, value, "in manifest" yes/no and a board-key chip (`board: realism_v1 · 1m · full`). A flag absent from the manifest reads "not recorded in the manifest", never the default.
- **Swap dialog** reached from the seal: pinned hash and candidate hash aligned in two monospace rows, a plain warning "A different catalog reprices every field, contract and machine", and a disabled confirm on mismatch with "Open the pinned catalog" as the secondary action.
- **Refusal receipt** kept inside the dialog: both hashes, the pin's creation tick, the reason "refused: catalog hash differs from the pin" and the next valid action; the run stays open behind it.
- **Compare drawer:** each side card keeps its pin and adds a configuration diff table (flag, left, right, same/different) and a verdict strip reading "Same board" or "Separate boards: catalog, cell size" as words.
- **Integrity manifest card:** pin, state hash, ruleset, the four manifest labels, the missing-field list and a restore check row with "matches" / "mismatch: catalog" / "mismatch: state" as distinct verdicts.
- **Replay header:** "Catalog read: <hash>" beside the pin with a check when equal and an amber divergence row when not.
- **Publication preview:** when a run ends, a card names the board key it will enter and lists the other runs on that board; a conflicting pin is a held row.
- **Primary flow:** open a farm -> read the seal -> try a swap -> read both hashes and the refusal -> change a flag -> read "separate board" -> compare two runs -> read the verdict -> replay -> confirm the pin was the catalog read.

## Data and server needs

- Extend `SessionView` (`protocol.ts:1027-1032`) with `catalogName`, `pinRecordedTick` and `pinVerifiedAtOpen`; the hash is already populated from run meta (`manager.ts:678`).
- Return a curated `RunConfigState` subset with board keys in the session detail; it exists in state (`run-config.ts:56-70`) but is skipped by the record projection.
- Add `catalogHash`, a configuration digest and a `sameBoard` verdict to `CompareRunHeader`/`CompareView` (`protocol.ts:694-720`) beside `sameSeed` and `sameRuleset`.
- Split catalog mismatch from state/archive mismatch in `VerifyRunView` (`protocol.ts:744-750`), so the Records badge can say which check failed.
- Add the catalog hash read to replay frame or replay header views (`protocol.ts:220-229`).
- Surface `requiresNewEntry` reasons from `detectAdapterDrift` (`bundles.ts:93-118`) on any leaderboard grouping.
- Never expose the seed when `seedVisible` is false; keep hashes full in the payload and state the display prefix.

## Accessibility

- Pin state is seal icon + word ("pinned", "mismatch", "not verified") + colour, never colour alone.
- Hashes are monospace, selectable, and the copy control copies the full value with a label stating the prefix length.
- The configuration list is a real table with row headers and readable flag names; the board key is text, not a tooltip-only chip.
- The swap dialog traps focus, Escape closes it without changing the pin, and focus returns to the swap control; the pinned and candidate hashes are two labelled rows.
- Compare verdicts are announced as text in a polite live region; the drawer is keyboard navigable.
- Reduced motion: the seal and the mismatch badge appear without a stamp or shake; sound is opt-in.
- At 360 px the seal and the two hashes stack, the configuration table does not overflow, and axe stays serious/critical clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a run has a seed and that prices come from a catalog.
- **Likely misconception:** "same seed means same run". The correction is the configuration list and the board verdict shown beside the seed.
- **First success:** attempting a mid-season swap and getting a clean refusal that shows both hashes and leaves the farm playable.
- **Teaching order:** pin at creation -> no hot swap -> config in provenance -> board separation -> replay uses the pin.
- **Safe practice:** a scratch run where the swap is harmless and the pinned catalog is untouched.

## Usability risks

- **A swapped catalog silently reprices the run** - prevention: the pin is checked at open and at every replay/resume; recovery: the mismatch dialog links to the pinned file and keeps the run open.
- **A flag change hides in a shared board row** - prevention: every behaviour-affecting flag has a board key; recovery: the compare drawer diffs the flags and names the forced row.
- **Trust risk - replay looks reproducible but read the disk file** - prevention: the replay header shows the catalog hash it read beside the pin; recovery: the divergence is recorded as a finding.
- **The pin seal reads as decoration** - prevention: the seal states "pinned at creation" and its hash; recovery: the manifest card expands it.
- **A disabled swap control with no visible reason** - prevention: the control stays enabled and the dialog explains the mismatch; recovery: the pinned file action.

## Emotional experience and pacing

- **Before:** confidence that the run is what it says it is.
- **During:** a small shock at the refused swap, then understanding as both hashes sit side by side.
- **After:** trust in the pin; concern if a board ever mixes configurations.
- **Peak and ending:** the peak is the refusal showing two different hashes; the ending is a compare view where every difference has its own row. Remove the feeling that the game is being pedantic - the pin is why the leaderboard means anything.

## Juice and feedback moments

- **Pin seal closes** (level 1): the seal settles with the hash and creation tick; reduced motion: the seal appears with the values; sound: none.
- **Swap refused** (level 2): the dialog settles on the mismatch with the two hashes aligned; reduced motion: static mismatch rows; sound: one low click, opt-in.
- **Silent repin - a finding** (level 3): the run row is held amber with the old and the new hash until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Which configuration flags must force a separate board, and which may share one with a label?
- Should a student ever be allowed to swap a catalog in a practice run without a refusal?
- How much of the pin machinery belongs in the first-run experience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] `createRun` records the catalog hash and refuses a mismatched hash at open.
- [ ] A mid-season catalog swap cannot silently reprice the live run.
- [ ] Every behaviour-affecting flag appears in the manifest or forces a separate row.
- [ ] Two differently configured runs cannot share one ranked board.
- [ ] Replay reads the pinned catalog rather than the current disk file.
- [ ] The swap dialog shows both hashes and the refusal rule before the attempt, and the refusal receipt stays in the dialog.
- [ ] Every behaviour-affecting flag shows its value, its board key and whether it is in the manifest; a missing one is "not recorded", not a default.
- [ ] The compare drawer answers "can rank together?" in words and never puts two pins on one board.
- [ ] Replay shows the catalog hash it read beside the pin.
- [ ] At 360 px the pin seal and hashes do not overflow, and a test asserts a mid-season swap is refused.

## Core dependencies (out of scope)

- Catalog loading and hash computation are engine authority; the UI displays the pin and the mismatch.
- Manifest verification and archive comparison are persistence and validity authority.
- Rankability and publication gates decide board membership; the UI reports the verdict.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
