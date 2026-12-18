# Catalog-pin and configuration-provenance probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/56-catalog-pin-and-config-provenance-probe.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported — the catalog hash is pinned at creation (`src/farmbench/engine/facade.ts:223`, `src/farmbench/persistence/run-store.ts:346-352`) and refused at resume/open when it differs (`src/_elysia/app/src/sessions/manager.ts:1708-1712`, `src/farmbench/runner/dispatcher.ts:394-404`); the pin is visible on the HUD (`farm-summary.tsx:306-317`), in the manifest (`src/_astro/src/islands/RunDetail.tsx:356-384`) and as a bound/mismatch badge with both hashes in the Records tab (`RunDetail.tsx:897-926`); provenance fields include ruleset, difficulty, observability, perturbation and cell size (`src/_elysia/app/src/redact.ts:26-45`); and Compare names each side's seed, ruleset and catalog and computes no combined rank (`CompareScreen.tsx:62`, `:126-151`, `:246-248`). But there is no swap control or refusal receipt, no per-flag configuration list with board keys, no "can rank together?" verdict, and Replay never shows the catalog hash it read. Notably, `isRankable` keys on outcome/failure/verification only — not on configuration (`src/farmbench/runner/rankability.ts:70-90`), so a config-driven publication gate is not enforced in core, only described in the UI.

## What the prompt asks for

- Pin at creation: `createRun` records the catalog hash and refuses a mismatched hash at open.
- No hot swap: replacing the catalog file mid-season cannot silently reprice the live run.
- Config in provenance: ruleset, cell size, fairness knob and observability profile in the manifest or forcing a separate row.
- Publication gate: two differently configured runs cannot share one ranked board.
- Replay uses the pin, not the file on disk later.
- Learning goal: explain why "same seed" is not "same run".
- A pin seal (name, hash, creation tick, verified/mismatched badge) and a per-flag configuration table with board keys.
- A swap dialog showing pinned and candidate hashes and a refusal receipt that stays in place.
- A compare drawer with "can rank together?" in words and a manifest restore check.
- Replay beside the pin; empty state "No run open. Create one to pin its catalog."
- Accessibility: monospaced copyable hashes, real table, keyboard dialog with Escape/focus return, 360 px stacked hashes, axe-clean.

## Current UX support

Legend: yes = fully served; partial = fragment visible but task incomplete; no = nothing serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pin recorded at creation | yes | yes | yes | `catalogHash: catalog.hash` finalized (`facade.ts:223`); run meta stores it (`run-store.ts:346-352`); provenance published (`redact.ts:116-134`) |
| Mismatch refused at open/resume | yes | yes | yes | Resume compares run meta to loaded catalog (`manager.ts:1708-1712`); replay/resume guard (`dispatcher.ts:394-404`); restore guard (`facade.ts:262-264`) |
| Pin visible on an active run | partial | partial | partial | Copyable catalog chip on HUD (`farm-summary.tsx:306-317`); manifest card (`RunDetail.tsx:377-382`); Records tab hash pair (`RunDetail.tsx:917-926`) |
| Bound/mismatch verdict on both hashes | partial | partial | no | "catalog bound/mismatch" badge with run and current hashes (`RunDetail.tsx:897-926`) |
| Configuration list with board keys | partial | partial | partial | Manifest shows ruleset, difficulty, observability, perturbation (`RunDetail.tsx:367-382`); provenance carries cell size and fairness-like knobs (`redact.ts:26-45`); no board-key column |
| Mid-season swap control / dialog | no | no | no | Create form sends mode/participant/seed only (`start-farm-screen.tsx:47-49`); schema has no catalog field (`protocol.ts:1033-1050`) |
| Refusal receipt | no | no | no | Mismatch surfaces as a resume error string (`manager.ts:1709-1712`) or destructive badge (`RunDetail.tsx:897-903`) |
| Compare two runs with pins | partial | partial | partial | Same-seed/same-ruleset verdicts and mixed-ruleset warning (`CompareScreen.tsx:126-151`); catalog hash in each side header (`:246-248`); no catalog verdict |
| "Can rank together?" verdict | partial | no | no | "No combined rank is computed" (`CompareScreen.tsx:62`); mixed rulesets are "descriptive only" (`:142-151`) — a policy statement, not a board-key answer |
| Publication gate by configuration | no | no | no | `isRankable` keys on outcome/failure/verification (`rankability.ts:70-90`), not catalog or ruleset; no board key shown |
| Manifest entry and restore check | partial | partial | partial | Manifest card lists the four flags and catalog/state hash (`RunDetail.tsx:356-384`); Records tab shows schema version and catalog binding (`:887-926`) |
| Replay reads and shows the pin | partial | partial | no | Pin enforced in core (`dispatcher.ts:394-404`); Replay panel shows index/tick/day/phase/state hash only (`RunDetail.tsx:390-520`) |
| Empty state "No run open…" | no | no | no | No pin/swap card exists to carry it |

## Gaps

- **No seal with creation tick / verified-since-restore state.** The HUD chip carries only a short hash and copy action (`farm-summary.tsx:306-317`); the full provenance is two or three layers down.
- **Run setup cannot express a configuration.** `CreateSessionRequestSchema` accepts `observability`, `perturbation`, `stance` and `seed` (`protocol.ts:1033-1050`), but the guided create form sends only mode, participant and seed (`start-farm-screen.tsx:47-49`); no catalog path, ruleset or cell size is selectable.
- **No configuration table with board keys.** The manifest lists four flags (`RunDetail.tsx:367-382`) and the provenance allowlist names cell size and fairness-like knobs (`redact.ts:26-45`), but nothing renders value + manifest presence + board key per flag, and an absent flag has no "not recorded" state.
- **No swap attempt, so no teaching moment.** A student cannot put two hashes side by side and see a refusal; the core guard (`manager.ts:1708-1712`) is invisible except as an error string.
- **Compare stops at seed and ruleset.** `sameSeed` and `sameRuleset` drive the copy (`CompareScreen.tsx:127-151`); the catalog hash is printed but not compared, and no flag diff or board verdict is written.
- **Publication gate is descriptive only.** `isRankable` (`rankability.ts:88-90`) does not consider catalog, ruleset, cell size, fairness or observability, so the core does not actually force differently configured runs onto separate boards — a genuinely notable finding against the prompt.
- **Replay hides the catalog it used.** The Replay panel exposes frames and state hashes (`RunDetail.tsx:390-520`) with no catalog row, so a reproducible-looking replay cannot prove which catalog was read.
- **No receipt.** A mismatch yields a badge or an error, not a held row with both hashes and a next valid action.

## Proposed UX

Reuse the HUD chip, manifest card, Records tab, Compare drawer and Replay panel; no new desk.

- **Pin seal:** promote the `catalog` chip (`farm-summary.tsx:306-317`) to a seal with icon + word "Pinned at creation" + catalog name + 12-character monospace hash + copy control; expanding shows full hash, creation tick and "verified at open" or amber "not verified since restore".
- **Configuration list:** a real two-column table under the seal — flag, value, "in manifest" yes/no, board-key chip (`board: realism_v1 · 1m · full`). A missing flag reads "not recorded in the manifest", never the default. Source the rows from the manifest card (`RunDetail.tsx:367-382`) and provenance (`redact.ts:26-45`).
- **Swap dialog:** reached from the seal; pinned hash and candidate hash aligned as two labelled monospace rows, warning "A different catalog reprices every field, contract and machine", and a disabled confirm on mismatch with "Open the pinned catalog" as the secondary action.
- **Refusal receipt (stays in dialog):** both hashes, the pin's creation tick, "refused: catalog hash differs from the pin" and the next valid action; the run stays open behind it.
- **Compare drawer:** each side keeps its pin and adds a flag-diff table (flag, left, right, same/different) and a verdict strip — "Same board" or "Separate boards: catalog, cell size" in words, reusing the mixed-ruleset warning style (`CompareScreen.tsx:142-151`).
- **Manifest / restore card:** keep the four flags and catalog/state hash (`RunDetail.tsx:356-384`), add the missing-field list and a restore row with distinct "matches", "mismatch: catalog", "mismatch: state" verdicts, reusing the Records badge (`:897-903`).
- **Replay header:** "Catalog read: <hash>" beside the pin, a check when equal and an amber divergence row when not.
- **Primary flow:** open a farm → read the seal → try a swap → read both hashes and the refusal → change a flag → read "separate board" → compare two runs → read the verdict → replay → confirm the pin was the catalog read.

## Data and server needs

- Add `catalogName`, `pinRecordedTick` and `pinVerifiedAtOpen` to the session/manifest view; the hash is already published (`redact.ts:116-134`, `RunDetail.tsx:917-926`).
- Publish a curated config subset with board keys in the run detail; provenance fields already exist server-side (`redact.ts:26-45`) but not as a per-flag table.
- Add a catalog-hash comparison and `sameBoard` verdict to the compare view beside `sameSeed`/`sameRuleset` (`CompareScreen.tsx:127-151`).
- Split catalog mismatch from state/archive mismatch in `VerifyRunView` (`protocol.ts:780-797`) so the Records badge can say which check failed.
- Add the catalog hash read to the replay header/frames (`RunDetail.tsx:390-520`).
- Surface board-separation reasons on any leaderboard grouping; the core `isRankable` currently ignores configuration (`rankability.ts:88-90`).
- Privacy: hashes and provenance are an explicit display allowlist (`redact.ts:26-45`); never expose the seed when `seedVisible` is false, and show only a hash prefix with copy for the full value.

## Accessibility

- Pin state is seal icon + word ("pinned", "mismatch", "not verified since restore") + colour, never colour alone.
- Hashes are monospace, selectable and copyable, with a label stating the displayed prefix length.
- The configuration list is a real table with row headers; board keys are text, not tooltip-only.
- The swap dialog traps focus, Escape closes without changing the pin, focus returns to the swap control; pinned/candidate hashes are two labelled rows.
- Compare verdicts are announced as text in a polite live region; the drawer is keyboard navigable.
- Reduced motion: seal and mismatch badge appear without stamp/shake; sound opt-in.
- At 360 px the seal and two hashes stack, the configuration table does not overflow, and axe stays serious/critical clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** a run has a seed and prices come from a catalog.
- **Likely misconception:** "same seed means same run." Correction: the configuration table and board verdict beside the seed.
- **First success:** attempting a mid-season swap and getting a clean refusal that shows both hashes and leaves the farm playable.
- **Teaching order:** pin at creation → no hot swap → config in provenance → board separation → replay uses the pin.
- **Safe practice:** a scratch run where the swap is harmless and the pinned catalog is untouched.

## Usability risks

- **A swapped catalog silently reprices the run** — prevention: pin checked at open and at every replay/resume (`manager.ts:1708`, `dispatcher.ts:399`); recovery: mismatch dialog links to the pinned file and keeps the run open.
- **A flag change hides in a shared board row** — prevention: every behaviour-affecting flag gets a board key; recovery: compare drawer diffs the flags and names the forced row.
- **Trust risk — replay looks reproducible but used the disk file** — prevention: replay header shows the catalog hash it read beside the pin; recovery: divergence recorded as a finding. Today the hash is absent from Replay (`RunDetail.tsx:390-520`).
- **The pin seal reads as decoration** — prevention: the seal states "pinned at creation" and its hash; recovery: the manifest card expands it.
- **A disabled swap control with no visible reason** — prevention: keep it enabled and let the dialog explain the mismatch; recovery: pinned-file action.
- **A missing flag value reads as the default** — prevention: "not recorded in the manifest", never a default; recovery: the manifest/restore card.

## Emotional experience and pacing

- **Before:** confidence that the run is what it says.
- **During:** a small shock at the refused swap, then understanding as both hashes sit side by side.
- **After:** trust in the pin; concern if a board ever mixes configurations.
- **Peak and ending:** the peak is the refusal showing two different hashes; the ending is a compare view where every difference has its own row. Remove the feeling that the game is being pedantic — the pin is why a board means anything.

## Juice and feedback moments

- **Pin seal closes** (level 1): the seal settles with hash and creation tick; reduced motion: seal appears with values; sound: none.
- **Swap refused** (level 2): the dialog settles on the mismatch with both hashes aligned; reduced motion: static mismatch rows; sound: one low click, opt-in.
- **Silent repin — a finding** (level 3): the run row is held amber with old and new hash until acknowledged; reduced motion: static held row; sound: none — this must not feel like a reward.

## Open questions

- Which configuration flags must force a separate board, and which may share one with a label — especially given `isRankable` currently ignores all of them?
- Should a student ever be allowed to swap a catalog in a practice run without a refusal?
- How much of the pin machinery belongs in the first-run experience versus the integrity desk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable — the Records tab shows catalog binding and snapshots (`RunDetail.tsx:897-966`).
- [ ] `createRun` records the catalog hash and refuses a mismatched hash at open — enforced in core (`facade.ts:223`, `manager.ts:1708`).
- [ ] A mid-season catalog swap cannot silently reprice the live run.
- [ ] Every behaviour-affecting flag appears in the manifest or forces a separate row — four flags are in the manifest (`RunDetail.tsx:367-382`); cell size/fairness only in provenance (`redact.ts:26-45`).
- [ ] Two differently configured runs cannot share one ranked board — Compare computes no combined rank (`CompareScreen.tsx:62`), but core rankability does not key on config.
- [ ] Replay reads the pinned catalog rather than the current disk file — enforced (`dispatcher.ts:399`) but not displayed.
- [ ] The swap dialog shows both hashes and the refusal rule before the attempt, and the refusal receipt stays in the dialog.
- [ ] Every flag shows value, board key and manifest presence; a missing one is "not recorded".
- [ ] The compare drawer answers "can rank together?" in words and never puts two pins on one board.
- [ ] Replay shows the catalog hash it read beside the pin.
- [ ] At 360 px the pin seal and hashes do not overflow, and a test asserts a mid-season swap is refused.

## Core dependencies (out of scope)

- Catalog loading and hash computation are engine authority; the UI displays the pin and mismatch (`facade.ts:223`, `loader.ts`).
- Manifest verification and archive comparison are persistence/validity authority; the Records tab reports them.
- Rankability and publication gates decide board membership; `isRankable` is core policy (`rankability.ts:88-90`) and a config-keyed gate would be an engine/scoring change — the UI can only report the verdict.
- Replay's catalog read is decided by the dispatcher (`dispatcher.ts:394-404`); the UI can only surface the hash it is given.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
