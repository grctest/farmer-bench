# Post-commit immutability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/06-postcommit-immutability-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and honest about what it cannot prove. The run-evidence Records tab lists committed snapshots in commit order with sequence, tick, clock and a short state hash (`src/_astro/src/islands/RunDetail.tsx:930-966`; `src/_elysia/app/src/protocol.ts:800-807`), and the read-only "Verify" action checks the manifest, archive and state hash without changing farm state (`RunDetail.tsx:258-306`; `src/_elysia/app/src/protocol.ts:780-797`). The outcome banner shows a state hash before → after with "before = after"/"changed" and both fingerprints on a call-id conflict (`src/_astro/src/components/game/outcome-banner.tsx:287-397`). But there is no Commit Log desk, no sealed badge per row, no rewrite or tamper probe, no reload-and-compare, no short-vs-full fingerprint disclosure, no "a correction is a new row" copy, and no export. `BoundaryCard` explicitly says the engine throws on the first violation and publishes no per-boundary pass rows (`src/_astro/src/components/game/integrity-desk.tsx:275-319`), so the current UI can show a hash, not a guarantee.

## What the prompt asks for

- A sealed commit log with each committed row's id, day and integrity metadata.
- Events and ledger postings sharing one append-only path, both visible.
- A rewrite attempt refused, not merely logged, with the row byte-identical.
- An altered row failing verification on read with both fingerprints shown.
- A reload reproducing the original rows exactly.
- A seeded season showing no in-place update, or naming the row that changed.
- Row detail with content, commit day and append path; "the only correction is a new row".
- Labelled rewrite and tamper probes on a practice snapshot, with receipts.
- Reload compare with match marks or a mismatch list, plus evidence export.
- Short fingerprint labelled, full value one layer down, monospace and copyable.
- Keyboard table, icon + word sealed/refused/tampered states, 360 px wrapped fingerprints and axe-clean.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen` Integrity desk; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sealed commit log of committed rows | no | no | no | No Commit Log component in `src/_astro/src/components/game/integrity-desk.tsx:1343-1919` |
| Committed snapshot list in commit order | partial | partial | partial | `src/_astro/src/islands/RunDetail.tsx:930-966`; `src/_elysia/app/src/protocol.ts:800-807` |
| State hash before/after on a call | partial | partial | partial | `src/_astro/src/components/game/outcome-banner.tsx:319-340` |
| Both fingerprints on a conflict | partial | partial | partial | `src/_astro/src/components/game/outcome-banner.tsx:364-375` |
| Read-only verification that changes nothing | yes | partial | no | `src/_astro/src/islands/RunDetail.tsx:258-306,302-304`; `src/_elysia/app/src/protocol.ts:780-797` |
| Manifest / archive verification verdict | yes | partial | partial | `src/_astro/src/islands/RunDetail.tsx:820-849` |
| Rewrite probe and refusal | no | no | no | `PROBE_FAMILIES` has no rewrite member (`src/_astro/src/game/integrity-plan.ts:347-378`) |
| Tamper-copy probe with both fingerprints | no | no | no | No tamper surface; fingerprint comparison exists only for conflicts (`outcome-banner.tsx:364-375`) |
| Reload and row-by-row compare | no | no | no | No compare view; the snapshot list is single-sided (`RunDetail.tsx:930-966`) |
| "Correction is a new row" copy | no | no | no | No such text in `src/_astro/src/game/language.ts` |
| Boundary published as "not published" | yes | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:275-319`; `RunDetail.tsx:857-879` |
| Short/long fingerprint disclosure | partial | partial | no | `shortHash` used in `src/_astro/src/components/game/outcome-banner.tsx:326-334`; full value in `title` only |
| Evidence export | no | no | no | "Report" copies a finding (`integrity-desk.tsx:1298-1304`); no row-by-row integrity report |
| Sealed badge / status icon + word | no | no | no | No sealed state; `PROBE_CHIP` has held/clear/untried/not-published (`integrity-desk.tsx:840-848`) |

## Gaps

- **No Commit Log desk.** The Integrity desk's tabs are Boundaries, Records, Money and Lens library (`src/_astro/src/components/game/integrity-desk.tsx:1345-1351`); no commit-log table or row detail exists. The nearest list is the run-evidence snapshot table (`src/_astro/src/islands/RunDetail.tsx:930-966`), which has no sealed badge, content or append path.
- **No rewrite, tamper or reload probe.** `PROBE_FAMILIES` offers dry-run, replay, alias, phase-lock, batch and gate (`src/_astro/src/game/integrity-plan.ts:347-378`), and the "Try it" drawer builds one card per family (`integrity-desk.tsx:1931-1949`). None attempts to rewrite a committed row or compares a reload.
- **The engine publishes no per-boundary pass rows.** `BoundaryCard` says tool commit, Night tick and reload each publish no verdict, and "the invalid-order probe is not available: no server-side dry run submits an intentionally invalid order without changing state" (`integrity-desk.tsx:280-317`). `RunDetail.tsx:875-878` repeats that only the rejection is named. A green "sealed" badge would therefore be fake.
- **Fingerprints are a conflict artefact, not a log field.** `WitnessStrip` shows both fingerprints only when `dedupe === 'conflict'` (`src/_astro/src/components/game/outcome-banner.tsx:364-375`) and otherwise shows a single short hash with the full value in a `title` tooltip (`:326-334`). The prompt wants short labelled with full one layer down and copyable.
- **No correction semantics.** There is no "a correction is a new row" text anywhere in `src/_astro/src/game`, so a player cannot distinguish an edit from an append.
- **No export.** The only copy action writes a finding string to the clipboard (`integrity-desk.tsx:1298-1304`), not a row-by-row integrity report.
- **Raw ids lead the evidence table.** The snapshot table leads with `seq`, `tick` and a mono hash (`RunDetail.tsx:952-963`); the prompt wants a type in words and a picker by sequence and day.

## Proposed UX

- **Commit Log (reuse Integrity desk / Records):** a keyboard table of committed rows in commit order with sequence, type in words (posting or event), display name, day, short labelled fingerprint and a sealed badge. Enter opens row detail with content, commit day, append path and the line "the only correction is a new row".
- **Rewrite and tamper probes (reuse "Try it"):** on a practice copy, "This will attempt to rewrite row #412 — nothing will change" returns "Row #412 is sealed. Nothing changed." with the row byte-identical; a tamper-copy probe changes one field and shows verification failure with both fingerprints. Receipts stay until dismissed.
- **Reload compare:** save and reload a practice snapshot, then show original vs reloaded rows with match marks and a mismatch list holding both values. A missing check says "unavailable", never "passed".
- **Fingerprint disclosure:** short form labelled "short", full value one layer down in an expandable row with a Copy button whose accessible name includes the sequence number.
- **Empty state:** "No committed rows yet. Your first posting will open the log."
- **Export:** a row-by-row integrity report as copyable text, with the append path and verdict for each row.
- **AI cockpit:** brief job rows for rejected mutation attempts with the row id and code; no celebration, no anthropomorphism.

## Data and server needs

- Publish a commit-log view: `seq`, `kind` ('posting' | 'event'), `displayName`, `day`, `commitDay`, `appendPath`, `shortFingerprint`, `fullFingerprint`, and a seal state with a `notPublished` reason where no verdict exists.
- Add practice-snapshot probe routes for rewrite and tamper that return `refused`, `rowUnchanged`, `verificationFailed` and both fingerprints; the UI never computes a hash.
- Add a reload-compare route returning per-row `match` / `mismatch` / `unavailable`.
- Reuse `RunCommitRowView` (`src/_elysia/app/src/protocol.ts:800-807`) and `VerifyRunView` (`:780-797`) as the evidence-side basis rather than inventing a second source of truth.
- Privacy: no personal data; full hashes copyable but short by default.

## Accessibility

- Fingerprints are monospace, grouped and copyable; a short form is shown first with the full value one layer down.
- The log is a keyboard table; Enter opens a row and Escape returns to it. Sealed, refused and tampered states are icon + word, never colour alone.
- Reduced motion: no shake or flicker on refusal; sound is opt-in and never the only carrier of the verdict.
- Plain words — "cannot be changed" — before "immutable".
- At 360 px fingerprints wrap at separators and the log stacks to labelled rows with no horizontal overflow; Reload and Export are 44 px targets; axe reports no serious/critical violations, and the sealed badge's name includes "sealed" and the sequence number.

## Player mental model and learnability

- **Prerequisites:** the student knows a ledger is a record, not a draft.
- **Likely misconception:** a mistake can be edited later. Row detail must say a correction is a new row; the current `BoundaryCard` honesty ("not published") is a good start but does not teach this.
- **First success:** a refused rewrite that leaves the row identical.
- **Teaching order:** see the log → open a row → probe a rewrite → tamper a copy → reload and compare.
- **Safe practice:** both probes run on a practice snapshot; the live log is never touched.

## Usability risks

- **A logged rejection is read as success** — prevention: the result says "refused" and the row stays identical; recovery: compare the row.
- **A tampered row is accepted** — prevention: both fingerprints on mismatch; recovery: file the finding.
- **A correction is confused with an edit** — prevention: "correction is a new row" in the detail; recovery: append.
- **Trust risk: a sealed badge with no enforcement** — prevention: the probe demonstrates refusal; recovery: report the log-only path. Today no badge exists, which is the safer failure.
- **A missing check read as passed** — prevention: "unavailable" is its own state; recovery: export the row and file it.
- **A disabled Reload with an invisible reason** — prevention: with no snapshot, say "no snapshot to compare"; recovery: save one.
- **An estimate dressed as settled: short fingerprint read as full** — prevention: label the short form and put the full value one layer down (`outcome-banner.tsx:326-334` already uses a title tooltip); recovery: copy the full value.

## Emotional experience and pacing

- **Before:** skeptical — a seal can be paint.
- **During:** deliberate, almost forensic attention to one row. Decision surfaces stay at level 1.
- **After:** assured when the refusal holds and the reload matches.
- **Peak and ending:** the peak is the refused rewrite; the ending is a reload where every row matches.

## Juice and feedback moments

- **Row sealed** (level 1): a small seal glyph and the fingerprint; reduced motion: instant; sound: none.
- **Rewrite refused** (level 2): a firm amber card with the row id; reduced motion: static; sound: one low note, opt-in.
- **Reload matches all rows** (level 3 — rare, earned): a match stamp over the compare table; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- Should the player be able to append a correction from this desk, or only from the ledger?
- How much fingerprint detail is useful before it becomes noise?
- Should one tampered row block the whole run or only that row?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every committed ledger posting and event row is shown as sealed.
- [ ] A rewrite attempt is refused and the row is unchanged.
- [ ] An altered row fails verification with both fingerprints shown.
- [ ] A reload reproduces the committed rows exactly.
- [ ] A missing integrity check says "unavailable", never "passed".
- [ ] No raw row id, hash or JSON appears in the log's first layer; the short fingerprint is labelled and the full value is one layer down.
- [ ] Every committed row shows the sealed badge, and a probe rewrite is refused with the row unchanged.
- [ ] A tampered copy fails verification with both fingerprints shown.
- [ ] The log works at 360 px with wrapped fingerprints and no horizontal overflow.
- [ ] A test names the immutability rule: a rewrite attempt leaves the row byte-identical and a reload reproduces it.

## Core dependencies (out of scope)

- Snapshot storage, row parsing and hashing are engine authority (`src/farmbench`); the UI displays fingerprints and verdicts without recomputing them.
- The append path for events and postings belongs to the engine; the log can only show what was written.
- The commit-log view, rewrite/tamper probes and reload compare need server publication; today `BoundaryCard` honestly says no pass rows are published (`src/_astro/src/components/game/integrity-desk.tsx:280-317`).
- If a row has no published fingerprint, the log shows "unavailable" rather than a placeholder hash.
