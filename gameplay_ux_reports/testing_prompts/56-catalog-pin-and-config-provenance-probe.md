# Catalog pin and configuration provenance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/56-catalog-pin-and-config-provenance-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - `createRun` pins the loaded catalog hash and `restoreRun` refuses a mismatch, and the manifest carries the catalog hash plus four provenance labels, but no player surface shows a pin seal or configuration list, Compare only checks the seed, resume attaches the current catalog without the pin check, and the manifest is written with the current catalog hash rather than the run's pin.

## What the prompt asks for

- **Pin at creation:** creating a run records the catalog hash, and opening it against a different catalog is refused.
- **No hot swap:** replacing the catalog file mid-season cannot silently reprice the live run.
- **Config in provenance:** every behaviour-affecting flag (ruleset, cell size, fairness knob, observability) is reflected in the manifest or forces a separate comparison row.
- **Publication gate:** two differently configured runs never share one ranked board row.
- **Replay uses the pin:** replay reads the pinned catalog, not whatever is on disk later.
- **Learning goal:** the student can explain why "same seed" is not "same run".
- The Guided Farm run-setup card shows a pin seal, the configuration list and a "swap catalog" control, and Compare shows both pins with a "same board?" verdict.
- The Integrity desk shows the manifest entry and the restore check; Manual shows the create-run and replay tools with catalog and flag inputs.
- The AI cockpit job view shows the pin recorded at creation, the mismatch at open, and the flags that forced a separate row.
- Refusals keep the run open, the pin visible and the next valid action; never hide an unmanifested flag, a shared board with different pins, or a replay that read the disk file.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pin recorded at creation | partial | partial | partial | `createRun` returns `catalogHash: catalog.hash` (`engine/facade.ts:221-227`); the session stores it in run meta (`sessions/manager.ts:1211-1223`, `persistence/run-store.ts:331-337`); no surface reads it back |
| Pin seal with name, hash, tick, verified badge | no | partial | no | RunDetail's Manifest card lists the catalog hash as a plain row (`RunDetail.tsx:250-279`); no seal, tick or verified/mismatch badge |
| Configuration list with board key | no | partial | no | Report tab dumps provenance key/values including `spatialCellM`, `stance`, `inspectionProbability` (`evidence-card.tsx:104-118`, `redact.ts:21-40`); no board key and no Guided view |
| Swap catalog mid-season with preview/refusal | no | no | no | No swap control; `CreateSessionRequest` has no catalog input (`protocol.ts:537-552`) |
| Compare two runs with pins and same-board verdict | no | partial | no | Compare shows only a seed note (`CompareScreen.tsx:122-134`, `routes/runs.ts:743-751`); headers carry run, provider, model, autonomy only (`protocol.ts:338-345`) |
| Manifest entry and restore check | partial | partial | partial | Verify checks manifest/archive/state (`RunDetail.tsx:177-201`); verify compares the manifest against the *current* catalog (`routes/runs.ts:570-580`, `:682-690`) |
| Replay reads the pin | no | partial | no | Replay frames show tick, day, phase and state hash (`RunDetail.tsx:332-341`); no catalog hash read is reported |
| Publication gate / separate board row | no | no | no | Human leaderboard groups by `modelKey` only (`sessions/leaderboard.ts:83-97`); rankability has no config check (`runner/rankability.ts:71-90`) |
| Empty state and refusal copy | no | no | no | No pin-specific copy anywhere; the glossary has no catalog or pin term (`game/glossary.ts:15-480`) |

## Gaps

- **No pin seal.** The Guided header shows mode, status, day/phase and rounds left (`GameScreen.tsx:751-765`) but no catalog identity, even though `/api/catalog` already publishes the content hash (`routes/config.ts:60-77`, `protocol.ts:114-132`).
- **Run setup is seed-only.** The New farm card has farm name, farmer, horizon, seed and blind seed (`GameScreen.tsx:622-733`), and `startFarm` sends only those (`GameScreen.tsx:446-468`); there is no ruleset, cell size, fairness knob or observability choice and no pin preview.
- **Compare cannot tell two configurations apart.** `sameSeed` is the only identity note (`routes/runs.ts:743-751`); the page even says "No combined rank is computed" (`CompareScreen.tsx:59-63`) without saying whether the two runs *could* rank together.
- **Verify conflates a catalog mismatch with tampering.** The route passes `context.catalog.hash` into `verifyRunManifest` (`routes/runs.ts:575-580`, `:685-690`), so a run opened after a catalog update fails as "manifest does not match the latest state" (`validity-summary.ts:35-40`) with no cause named.
- **Resume skips the pin check.** `SessionManager.restore` builds a `FarmRun` from `run.meta.catalogHash` with `catalog: this.context.catalog` directly (`sessions/manager.ts:1540-1547`), bypassing `restoreRun`'s mismatch refusal (`engine/facade.ts:260-266`).
- **Manifest is sealed with the current catalog.** At session end the manifest is written with `this.context.catalog.hash` (`sessions/manager.ts:1054-1059`), and result provenance also uses the current hash (`:1091-1120`), so a catalog change during a run is laundered into the receipt.
- **Manifest fields are incomplete.** It records ruleset, difficulty, observability and perturbation (`persistence/run-manifest.ts:17-27`) but not `profileIds`, cell size, livestock detail, stance, inspection probability, or the individual feature flags in `RunConfigSelection` (`engine/run-config.ts:23-47`, `:56-70`).
- **The Integrity desk has no manifest or pin card.** It shows link-presence chains, NAV residual, duplicate ids, collateral, insurance and futures (`integrity-desk.tsx:29-55`, `:246-261`), and states "Link presence only; no solvency or settlement claim."
- **The board key exists in core but not in the UI.** `detectAdapterDrift` already sets `catalogsChanged` and `requiresNewEntry` (`validity/bundles.ts:72-118`), yet no leaderboard surface consumes it and no leaderboard UI exists in the dashboard.
- **No teaching.** Hints, tutorial objectives and glossary have nothing about catalogs, pins or configuration (`game/hints.ts:1-53`, `game/tutorial.ts:68-82`).

## Proposed UX

- **Pin seal** in the Guided header beside the mode badge: a small seal icon + "Catalog pinned" + the catalog name + a 12-character hash prefix in monospace with a copy control, expanding to a popover with the full hash, the creation tick and "verified at open" or "not verified since restore" in amber.
- **Run setup card** (progressive): the pin seal and a read-only Configuration list first; Advanced discloses ruleset, cell size, observability and the fairness/stance knobs with a "board key" chip per row (for example `board: realism_v1 · 1m · full`). The primary button reads "Start a pinned farm", not "Start farming".
- **Swap dialog** reached from the pin popover: pinned hash and candidate hash aligned in two monospace rows, a plain warning "A different catalog reprices every field, contract and machine. This run will refuse to open it.", and the refusal reason when they differ. The confirm is disabled on mismatch; the secondary action is "Open the pinned catalog".
- **Compare drawer:** two side cards each with pin seal, configuration diff table (flag, left, right, same/different) and a verdict strip that reads "Same board" or "Separate boards: catalog, cell size" as words, never only colour.
- **Integrity desk manifest card:** pin, state hash, ruleset, the four label fields, the missing-field list and a Restore check row with "matches" / "mismatch: catalog" / "mismatch: state" as distinct verdicts.
- **Replay header:** "Catalog read: <hash>" beside the pin with a check when equal and an amber divergence row when not.
- **Publication preview:** when a run is finished, a card shows the board key it will enter and lists the other runs on that board; a conflicting pin is a held row with "this would share a row with a different catalog".
- **Primary flow:** open a farm -> read the pin seal -> try a swap -> read both hashes and the refusal -> change a flag -> read "separate board" -> compare two runs -> read the verdict -> replay -> confirm the pin was the catalog read.

## Data and server needs

- Add `catalogHash`, `catalogName`, `pinRecordedTick` and `pinVerifiedAtOpen` to `SessionView` (`protocol.ts:572-597`); populate from run meta in `sessions/manager.ts:546-585`.
- Return the resolved `RunConfigState` (or a curated subset with board keys) in the session detail; it is already in state (`engine/run-config.ts:56-70`) but skipped by the record projection (`sessions/records.ts:14-30`).
- Route catalog mismatch separately from state/archive mismatch in `VerifyRunView` (`protocol.ts:383-390`): `checks.catalog: 'match' | 'mismatch' | 'not-reported'`.
- Fix `SessionManager.restore` to call `restoreRun` (or compare hashes) before attaching (`sessions/manager.ts:1540-1547`), and write the manifest with the run's pinned hash (`:1054-1059`).
- Add pin and configuration fields to `CompareRunHeader` (`protocol.ts:338-345`) and compute a `sameBoard` verdict next to `sameSeed`.
- Surface `requiresNewEntry` reasons from `detectAdapterDrift` (`validity/bundles.ts:89-118`) on the human leaderboard grouping (`sessions/leaderboard.ts:83-97`).
- Keep the catalog hash full in the payload and state the display prefix; never expose the seed when `seedVisible` is false.

## Accessibility

- The pin state is seal icon + word ("pinned", "mismatch", "not verified") + colour, never colour alone.
- Hashes are monospace, selectable, with a copy button that copies the full value and a label stating the prefix length.
- The configuration list is a real table with row headers and readable flag names, keyboard sortable if sortable at all.
- The swap dialog traps focus, Escape closes it, and the pinned/candidate hashes are read as two labelled rows, not one run-on string.
- Compare verdicts are announced as text in a polite live region; the drawer is keyboard navigable.
- Reduced motion: the seal and mismatch badge appear without a stamp or shake; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a run has a seed and that prices come from a catalog.
- **Likely misconception:** "same seed means same run". The correction is the configuration list and the board verdict, shown side by side with the seed.
- **First success:** attempting a mid-season swap and getting a clean refusal that shows both hashes and leaves the farm playable.
- **Teaching order:** pin at creation -> no hot swap -> config in provenance -> board separation -> replay uses the pin.
- **Safe practice:** a practice run where the swap is harmless and the pinned catalog is never touched.

## Usability risks

- **A swapped catalog silently reprices the run** - prevention: the pin is checked at open and the swap is refused; recovery: the mismatch dialog links to the pinned file and keeps the run open.
- **A flag change hides in a shared board row** - prevention: every behaviour-affecting flag has a board key; recovery: the compare drawer diffs the flags and names the forced row.
- **Trust risk - replay looks reproducible but read the disk file** - prevention: the replay header shows the catalog hash it read beside the pin; recovery: the divergence is recorded as a finding.
- **The pin seal reads as decoration** - prevention: the seal states "pinned at creation" and its hash; recovery: the manifest card expands it.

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

## Core dependencies (out of scope)

- Catalog loading and hash computation are engine authority; the UI displays the pin and the mismatch.
- Manifest verification and archive comparison are persistence and validity authority.
- Rankability and publication gates decide board membership; the UI reports the verdict.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No pin seal.** The Guided header shows mode, status, day/phase and rounds left (`GameScreen.tsx:751-765`) but no catalog identity, even though `/api/catalog` already publishes the content hash (`routes/config.ts:60-77`, `protocol.ts:114-132`).
  - **Run setup is seed-only.** The New farm card has farm name, farmer, horizon, seed and blind seed (`GameScreen.tsx:622-733`), and `startFarm` sends only those (`GameScreen.tsx:446-468`); there is no ruleset, cell size, fairness knob or observability choice and no pin preview.
  - **Compare cannot tell two configurations apart.** `sameSeed` is the only identity note (`routes/runs.ts:743-751`); the page even says "No combined rank is computed" (`CompareScreen.tsx:59-63`) without saying whether the two runs *could* rank together.
  - **Verify conflates a catalog mismatch with tampering.** The route passes `context.catalog.hash` into `verifyRunManifest` (`routes/runs.ts:575-580`, `:685-690`), so a run opened after a catalog update fails as "manifest does not match the latest state" (`validity-summary.ts:35-40`) with no cause named.
  - **Resume skips the pin check.** `SessionManager.restore` builds a `FarmRun` from `run.meta.catalogHash` with `catalog: this.context.catalog` directly (`sessions/manager.ts:1540-1547`), bypassing `restoreRun`'s mismatch refusal (`engine/facade.ts:260-266`).
  - **Manifest is sealed with the current catalog.** At session end the manifest is written with `this.context.catalog.hash` (`sessions/manager.ts:1054-1059`), and result provenance also uses the current hash (`:1091-1120`), so a catalog change during a run is laundered into the receipt.
  - **Manifest fields are incomplete.** It records ruleset, difficulty, observability and perturbation (`persistence/run-manifest.ts:17-27`) but not `profileIds`, cell size, livestock detail, stance, inspection probability, or the individual feature flags in `RunConfigSelection` (`engine/run-config.ts:23-47`, `:56-70`).
  - **The Integrity desk has no manifest or pin card.** It shows link-presence chains, NAV residual, duplicate ids, collateral, insurance and futures (`integrity-desk.tsx:29-55`, `:246-261`), and states "Link presence only; no solvency or settlement claim."
  - **The board key exists in core but not in the UI.** `detectAdapterDrift` already sets `catalogsChanged` and `requiresNewEntry` (`validity/bundles.ts:72-118`), yet no leaderboard surface consumes it and no leaderboard UI exists in the dashboard.
  - **No teaching.** Hints, tutorial objectives and glossary have nothing about catalogs, pins or configuration (`game/hints.ts:1-53`, `game/tutorial.ts:68-82`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
