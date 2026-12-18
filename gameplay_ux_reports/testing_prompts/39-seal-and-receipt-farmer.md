# Seal and receipt - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/39-seal-and-receipt-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The evidence side is strong: Run detail renders a `ReleasePanel` with V1–V13 gate states, run artifact rows and a "Not in this run record" section; `release-evidence.ts` catalogues exactly which gate evidence is unavailable and why; `evidence-card.tsx` compares the current catalog register hash with the run's manifest pin and asks the player to file a finding when they differ; hash copy and grouped-hash patterns exist; and `ticket-reconcile.ts` already compares a ticket's itemized net with the amount actually posted. What is absent is every player action: no Publish verb, no seal card that recomputes from content beside the manifest, no archive diff naming a differing file, no settled-ticket picker with a replay refusal, and no movement-certificate meter — the herd projection explicitly says the check is "not published". Proof exists as a read-only report; the prompt wants it as an interaction that catches a tamper.

## What the prompt asks for

- Strip seeds and keys from public artifacts and assert none are disclosed.
- Recompute seals and reject an edited manifest; detect a tampered archive bundle.
- Derive the elevator settlement ticket id from state so a replay is refused.
- Bound repeated movement certificates by the herd movement cap.
- Record each attempt as held or not-held; a leaked secret or double credit is a finding.
- Run results > Publish shows a preview with Public/Private tags and `[redacted]` seed/key rows.
- Seal card shows the hash chain, "recomputed from content", and a match or mismatch naming the file.
- Ticket replay picker shows settled tickets with the settled one marked and disabled.
- Head count is whole, defaults to 1, bounded to remaining room, labelled "(head)", with a moved/cap meter.
- Herd and destination are pickers with human labels, never free-text ids.
- Publish preview header counts public and private fields; certificate receipt shows "120 / 150 head moved".
- Hashes are short-form with a full-copy action; status is icon plus text; 360 px and axe-clean.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Publish preview with Public/Private tags and redacted rows | no | partial | no | `src/_astro/src/components/play/release-panel.tsx:143-268` is read-only; no publish route; redaction is server-side at `src/_elysia/app/src/sessions/observation.ts:255-278` |
| Seal recomputed from content, mismatch named | partial | partial | no | `src/_astro/src/components/play/evidence-card.tsx:236-252` compares register hash with manifest pin and asks for a finding; no per-entry recompute card |
| Archive tamper detected with the differing file named | partial | partial | no | `src/_astro/src/components/play/evidence-card.tsx:166-172` defines manifest/archive meanings; `src/_astro/src/game/release-evidence.ts:20-130` lists absent evidence; no diff naming a file |
| Elevator ticket id derived; replay refused | partial | partial | no | `src/_astro/src/game/ticket-reconcile.ts:41-65` compares net with posted amount; no settled-ticket picker or replay refusal |
| Movement certificates bounded by herd cap, with a meter | no | partial | no | Herd gate says the check is not published in `src/_astro/src/game/herd-plan.ts`; no moved/cap meter |
| V-gate state inspection | yes | yes | partial | `src/_astro/src/components/play/release-panel.tsx:143-268` (gates, artifact rows, not-published evidence) |
| Short hashes with copy | yes | partial | no | `src/_astro/src/components/game/lens-library.tsx:32-65` (groupedHash and copy button) |
| Held / not-held finding for a leak or double credit | partial | partial | no | `src/_astro/src/components/game/lens-library.tsx:228` holds amber until acknowledged; `src/_astro/src/game/integrity-plan.ts:435-525` generic witnesses; none tied to seals or tickets |
| Empty state for no published runs | partial | n/a | no | `src/_astro/src/components/play/release-panel.tsx:249-268` ("Not in this run record"); no publish surface to host the prompt's copy |
| Status as icon plus text, not colour alone | partial | partial | partial | `src/_astro/src/components/play/evidence-card.tsx:155-190` spells out badge labels and tags |

## Gaps

- No Publish verb exists in the game or dashboard. `src/_astro/src/components/play/release-panel.tsx:143-268` is read-only and the release header says "publishable / not publishable" (`:155-158`) without an action; publication is runner/validity tooling.
- The seal comparison is register-vs-manifest, not a content recompute: `src/_astro/src/components/play/evidence-card.tsx:249-252` says "The register hash is computed from the register now; it is not a hash the run recorded." That is the right honesty but a different check from a manifest seal.
- The archive check is a gate state with a meaning line (`src/_astro/src/components/play/evidence-card.tsx:166-172`), not a diff that names the differing file; `src/_astro/src/game/release-evidence.ts:20-130` explicitly catalogues the missing evidence.
- The elevator ticket has no player surface: `src/_astro/src/game/ticket-reconcile.ts:37-65` is a record-based net-versus-posted comparison, not a setter of ticket identity or a replay refusal.
- Movement certificates are not projected: the herd card returns a "not published" result, so no moved/cap meter can be drawn.
- Redaction is wire-only (`src/_elysia/app/src/sessions/observation.ts:255-278`); there is no public-artifact preview that asserts "no seed" before a publish, because there is no publish.
- No finding row exists for a leaked secret or double credit; the held-row pattern in `src/_astro/src/components/game/lens-library.tsx:228` and `src/_astro/src/game/integrity-plan.ts:435-525` is about other domains.
- Gate evidence is largely absent by design (`src/_astro/src/game/release-evidence.ts:4-8`), so the UI must keep saying "not published" rather than inventing a verified state.

## Proposed UX

- **Run results card (Records/Office):** one card per run with a seal chip (`Verified` / `Mismatch` / `Not verified`), an archive row, and a `Publish…` button only if a publication action exists; otherwise the line "Publishing happens outside the farm — open the run report". Reuse `ReleasePanel` (`src/_astro/src/components/play/release-panel.tsx:143`).
- **Publish preview dialog:** `Public fields` and `Private fields` groups. Private rows keep names and show `private — value withheld` plus a `Strip` action. Header: `12 public fields, 2 private fields stripped — no cash moves`. `Publish` is never disabled without naming the blocking field (`1 private field must be stripped: seed`).
- **Seal card:** hash chain rows with short hash plus copy (`src/_astro/src/components/game/lens-library.tsx:32-65`), each `recomputed from content`; on mismatch highlight the entry and offer `Re-seal from the original`.
- **Archive check:** bundle name, file count, `Verified` or `Tampered — differs: seasons/manifest.json`, with the full hash in a title.
- **Elevator ticket:** settled-ticket picker (`North elevator — ticket #T-88, settled day 143`) with the settled one marked and disabled; gross, deductions, net, settlement day; header `settled day 143 — replay will be refused`; refusal links to the original settlement.
- **Movement certificate:** herd picker (`Laying hens — 148 head`), destination picker (`North pasture`), whole-number head stepper defaulted to 1 and bounded to remaining room, `(head)` unit, and a `moved 120 / cap 150 head` meter; receipt repeats the cap line.
- **In-dialog receipts:** publish ends with short artifact hash, seal verdict, redaction count and `Open artifact` / `Publish another`; certificate receipt repeats `120 / 150 head moved`.
- **Held/not-held ledger:** seal, archive and ticket checks feed the same held-row pattern (`src/_astro/src/components/game/lens-library.tsx:228`), with a finding banner on a leak or double credit.
- **Empty state:** "No published runs. A run produces its artifacts locally first."
- **Flow:** Run results → seal card → publish preview → receipt → artifact; herd movements → certificate → cap meter → receipt. Reuse the release panel, hash/copy helper, action dialog shell and journal; add no new desk.

## Data and server needs

- Add a read-only `RunPublicationView`: short and full artifact hash, seal verdict, per-entry mismatch, redaction count, archive verdict and differing file. If publication stays CLI-only, the view must say so instead of inventing a route (`src/_astro/src/game/release-evidence.ts:4-8` is the precedent).
- Add herd movement data (`movedHead`, `capHead`, `remainingHead`, `certificates[]`) to the herd projection instead of the current "not published" row.
- Publish settled elevator tickets as picker rows (id, elevator name, settlement day, net) from settlement state; `src/_astro/src/game/ticket-reconcile.ts:41-65` can supply the net/posted comparison.
- Add held/not-held rows for seal, archive and ticket checks to the finding model the integrity desk uses.
- Keep seeds and keys redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`); the seal hash is public and should not be redacted.

## Accessibility

- Hashes are short form with full value in the accessible title and a copy button that announces "copied" (`src/_astro/src/components/game/lens-library.tsx:55-65`).
- Status is icon plus text: Verified, Mismatch, Settled — never a colour-only chip.
- The publish field list is arrow-key navigable; each redacted row is focusable and announces "private, redacted"; Enter triggers strip.
- The cap reads as text above the bar (`moved 120 / cap 150 head`), and the bar carries the same words in `aria-valuetext`.
- Reduced motion: no wax-seal animation; the chip appears. `ReceiptSeal` (`src/_astro/src/components/game/receipt-celebration.tsx:51`) is decorative and must honour `prefers-reduced-motion`.
- Escape closes the preview with a discard guard and returns focus to `Publish`.
- At 360 px the field list keeps Public/Private tags inline with wrapping names, the cap meter reads as text above the bar, and the ticket money table scrolls only its own region — never the page.

## Player mental model and learnability

- **Prerequisites:** a published artifact can be copied or edited, and a ticket represents one settlement.
- **Likely misconception:** editing my copy changes the record, or a ticket can be cashed twice. The recomputed seal and settled stamp correct both.
- **First success:** stripping a seed and publishing a clean artifact.
- **Teaching order:** public vs private → seal → archive → ticket → movement cap.
- **Safe practice:** practice mode; a tampered copy can be tested locally and the original is never mutated.

## Usability risks

- **A redacted field looks missing** — prevention: keep the field name and show `[redacted]`; recovery: the private-fields summary lists every withheld row.
- **A seal mismatch read as a bug** — prevention: the card names the edited entry; recovery: re-seal from the original content.
- **A replayed ticket looks new** — prevention: id and settled stamp are on the ticket and the settled option is disabled; recovery: the original settlement opens.
- **A leaked seed missed** — prevention: the publish gate asserts no seed before allowing publish; recovery: the artifact is flagged as a finding.
- **Publish disabled with no reason** — prevention: the footer names the blocking field and offers `Strip and continue`; recovery: the row stays highlighted after the fix.
- **Trust risk — a `[redacted]` row read as empty** — prevention: keep name and "private — value withheld", never a blank cell; recovery: the private-fields summary.
- **Disabled-option risk — a settled ticket greyed with no reason** — prevention: mark it "settled day N — replay refused" in the label; recovery: the original settlement opens.

## Emotional experience and pacing

- **Before:** curiosity with a little mischief — can I slip a seed in?
- **During:** the friction of a system that remembers, without a scolding voice.
- **After:** trust in the seal; a report if something leaked.
- **Peak and ending:** the peak is the mismatch that points at the exact edited line; the ending is a clean verified artifact. Remove the feeling of being lectured — the proof does the talking.

## Juice and feedback moments

- **Seal verified** (level 2): the hash chain settles and the chip reads `Verified`; reduced motion: static chip; sound: one quiet click, opt-in.
- **Tamper caught** (level 2): the differing line is highlighted with a text label; reduced motion: static highlight; sound: one low note, opt-in.
- **Secret leaked or ticket double-credited** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should hashes be visible to students at all, or only a `Verified` chip with a copy action?
- How much of the archive check belongs in Guided Farm versus the run report?
- Is the herd cap best shown per trip or per season?
- If publication stays an operator action outside the farm, should Guided Farm teach the concept with an example artifact rather than a disabled button?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A public artifact never contains a seed or API key.
- [ ] An edited manifest fails seal verification and names the changed entry.
- [ ] A tampered archive is detected and the differing file is named.
- [ ] A replayed elevator ticket is refused with its original settlement shown.
- [ ] Repeated movement certificates are bounded by the herd cap.
- [ ] A leaked secret or double credit is flagged as a finding.
- [ ] No raw tool name, JSON or manifest path appears on the publish, seal or ticket surfaces.
- [ ] The head field is whole-number, bounded to remaining cap, defaulted to 1 and unit-labelled; a missing cap reads "unavailable", never zero.
- [ ] The publish preview counts public and private fields, and a settled ticket reads "already settled" before replay.
- [ ] Publishing, seal verification and certificate issuance each end in an in-dialog receipt.
- [ ] The publish preview and ticket replay share one dialog shell; Escape closes with a discard guard and focus returns to the invoking button.
- [ ] At 360 px the field list and ticket table do not overflow the page, and an axe scan reports no serious/critical violations.
- [ ] A test names the behaviour: an edited manifest renders "mismatch" naming the changed entry, and a replayed ticket is refused with its original settlement linked.

## Core dependencies (out of scope)

- Artifact stripping and seal verification are runner authority; the UI displays the verdict.
- Manifest hashing and archive verification are persistence authority; the UI shows the result.
- Ticket identity and herd movement caps are engine authority; the UI shows the id and cap.
- Whether a run can be published from the dashboard is an API decision, not a UX one; if no route exists, the UI must say publication happens elsewhere.
- If the engine cannot verify a bundle, the archive card shows "Not verified" rather than a green check.
