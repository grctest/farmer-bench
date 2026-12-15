# Seal-and-receipt - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/39-seal-and-receipt-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Runs and Run-detail evidence views already render artifact badges, provenance hashes, V1-V13 gate states and archive verification, and the engine recomputes sealed fingerprints and derives settlement ticket ids; but Guided Farm has no Publish action, no seal card that recomputes from content beside the manifest, no archive tamper diff naming a file, no settled-ticket picker, and the herd movement certificate is explicitly not published.

## What the prompt asks for

- Public artifacts are stripped of seeds and keys, and the UI asserts that none are disclosed.
- Seals are recomputed and an edited manifest is rejected.
- A tampered archive bundle is detected.
- The elevator settlement ticket id is derived from state, so a replay is refused.
- Repeated movement certificates are bounded by the herd movement cap.
- Each attempt is recorded as held or not-held; a leaked secret or double credit is a finding.
- Guided surfaces: Run results > Publish, seal status card, archive check, elevator ticket, herd movement certificates.
- Head count is whole, defaults to 1, is bounded to the herd's remaining room, is unit-labelled "(head)", and the remaining room shows under the field as it is typed.
- Herd and destination are pickers with human labels ("Laying hens - 148 head", "North pasture"), never free-text ids; the ticket id is a picker of settled tickets with the settled one marked and disabled.
- Publish has no editable private rows: seed and key rows render as "[redacted]" readonly with a strip action, so the only choice is publish or cancel.
- Before commitment: which fields are private, whether the ticket is settled, and the remaining movement room. After: the seal result, the archive result, and the certificate receipt.
- Warnings: "This artifact contains a private field"; "This ticket was settled on day N".
- Never hide a redaction, a mismatch, a replay refusal, or a secret that reached a public artifact - the last is a finding.
- The publish header reads "N public fields, M private fields stripped - no cash moves"; the ticket replay header reads "settled day N - replay will be refused" before the button.
- Publishing ends on a receipt with the short artifact hash, seal verdict, redaction count and "Open artifact" / "Publish another"; the certificate receipt reads "120 / 150 head moved" and the remaining room.
- Accessibility: short hashes with a full-copy action; "moved 120 / cap 150 head"; status as icon plus text; reduced motion; "seal" explained; keyboard field list; 360 px.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Publish preview with Public/Private tags and redacted seed/key rows | no | partial | no | `RunDetail.tsx:602` renders `ReleasePanel`; `release-panel.tsx:137-267` is read-only and no publish route exists; redaction is server-side `sessions/observation.ts:220-229` |
| Seal recomputed and mismatch named | partial | partial | no | `runner/results.ts:595-720` verifies the provenance fingerprint; `evidence-card.tsx:229-247` compares register and manifest hashes; no per-entry mismatch card |
| Archive tamper detected with the differing file named | partial | partial | no | `persistence/archive.ts:225-256,484-520`; gate meaning `evidence-card.tsx:160-166`; artifact rows `release-panel.tsx:212-246` |
| Elevator ticket id derived; replay refused | partial | partial | no | `logistics.ts:1425-1549` settle tool; ticket type `state/types.ts:418`; duplicate-id invariant `state/invariants.ts:687-714`; no settled-ticket picker |
| Movement certificates bounded by the herd cap, with a meter | no | partial | no | Engine issues certificates `livestock-movements.ts:252`; caps herds `livestock-sales.ts:1671`; the herd gate says it is not published `herd-plan.ts:890-896` |
| Held/not-held record and findings | partial | partial | no | Integrity probe rows `integrity-plan.ts:373,561-568,630-644`; `integrity-desk.tsx` findings; none tied to seals or tickets |
| Short hashes with copy and a full-value title | partial | partial | no | `outcome-banner.tsx:367-375`; `lib/format.ts:45`; select-all hash `evidence-card.tsx:229-237`; catalog copy `farm-summary.tsx:311-320` |
| Empty state for no published runs | partial | n/a | no | Closest is "Not in this run record" `release-panel.tsx:248-267`; no publish surface to host the prompt's copy |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- No Publish verb exists in the game or dashboard: `ReleasePanel` (`release-panel.tsx:142-267`) has no action, and the Elysia routes contain no publish endpoint. Publication is runner/validity tooling, so the player can inspect a run but never act on it.
- The seal is not a card that recomputes from content in the UI. The fingerprint check is server-side (`runner/results.ts:696-720`), and the Run-detail view only compares the live catalog-register hash with the manifest pin (`evidence-card.tsx:243-247`) - a different comparison from a manifest seal.
- The archive check is a gate badge, not a diff: `verifyRunArchive` names the differing file on the server (`persistence/archive.ts:249-256`), but the panel shows only a state word (`release-panel.tsx:226-228`).
- The elevator ticket has no player surface. Settlement is a tool call (`logistics.ts:1425`), ticket identity is an invariant (`invariants.ts:687-714`), and no component lists settled tickets or marks one disabled.
- Movement certificates are not in the herd observation: `herd-plan.ts:890-896` returns `not-published` with "the engine checks it at sale time". There is no moved/cap meter even though the engine issues permits (`livestock-movements.ts:252`) and caps herds (`livestock-sales.ts:1671`).
- Redaction is on the wire only (`sessions/observation.ts:220-229`); there is no public-artifact preview that asserts "no seed" before a publish, because there is no publish.
- No finding row for a leaked secret or a double credit. The integrity probe rows are about dispatcher calls (`integrity-plan.ts:630-644`), not seals, archives or tickets.
- The Runs list shows `manifest` and `archive` badges (`RunsScreen.tsx:171-177`) but no seal state, so the list cannot distinguish "has an archive" from "the archive verifies".

## Proposed UX

- **Run results card** in Guided Farm records/office, one card per run: `Record` with a seal chip (`Verified` / `Mismatch` / `Not verified`), an archive row, and a `Publish…` button only when a publication action exists; otherwise the line `Publishing happens outside the farm - open the run report`.
- **Publish preview dialog:** two groups, `Public fields` and `Private fields`. Private rows keep their names and show `private - value withheld` plus a `Strip` action. Header: `12 public fields, 2 private fields stripped - no cash moves`. Footer: `Publish` and `Cancel`, with `Publish` never disabled without naming the blocking field (`1 private field must be stripped: seed`).
- **Seal card:** the hash chain as rows with short hash plus copy, each row `recomputed from content`; on mismatch the differing entry is highlighted with `The file was edited after sealing` and a `Re-seal from the original` action.
- **Archive check:** bundle name, file count, and `Verified` or `Tampered - differs: seasons/manifest.json`, with the full hash in a title.
- **Elevator ticket:** settled-ticket picker (`North elevator - ticket #T-88, settled day 143`), the settled one marked and disabled; gross, deductions, net and settlement day; a header `settled day 143 - replay will be refused` before the button; the refusal links to the original settlement.
- **Movement certificate:** herd picker (`Laying hens - 148 head`), destination picker (`North pasture`), a whole-number head stepper defaulted to 1 and bounded to the remaining room, `(head)` unit, `moved 120 / cap 150 head` meter with the remaining room under the field, and a receipt `120 / 150 head moved`.
- **In-dialog receipt:** publish ends with the short artifact hash, the seal verdict, the redaction count and `Open artifact` / `Publish another`; the certificate receipt repeats the cap line.
- **Empty state:** "No published runs. A run produces its artifacts locally first."
- **Flow:** Run results -> seal card -> publish preview -> receipt -> artifact; herd movements -> certificate -> cap meter -> receipt.

## Data and server needs

- Add a read-only `RunPublicationView`: short and full artifact hash, seal verdict, per-entry mismatch, redaction count, archive verdict and differing file. If publication stays CLI-only, the view must say so instead of inventing a route.
- Add `herdMovement { movedHead, capHead, remainingHead, certificates[] }` to the herd observation instead of the current `not-published` row (`herd-plan.ts:890-896`), projected from `livestock-movements.ts` and `livestock-sales.ts`.
- Publish settled elevator tickets as picker rows (id, elevator name, settlement day, net) from the settlement state.
- Add held/not-held rows for seal, archive and ticket checks to the same findings model the integrity desk uses (`integrity-plan.ts:630-644`).
- Keep seeds and keys redacted (`sessions/observation.ts:220-229`); the seal hash is public and should not be redacted.

## Accessibility

- Hashes are short form with the full value in the accessible title and a copy button that announces `copied`.
- Status is icon plus text: `Verified`, `Mismatch`, `Settled`, never a colour-only chip.
- The publish field list is arrow-key navigable; each redacted row is focusable and announces `private, redacted`; Enter triggers strip.
- The cap reads as text above the bar (`moved 120 / cap 150 head`), and the bar carries `aria-valuetext` with the same words.
- Reduced motion: no wax-seal animation; the chip appears. `ReceiptSeal` (`receipt-celebration.tsx:55`) is decorative and must honour the setting.
- Escape closes the preview with a discard guard and returns focus to `Publish`.
- At 360 px the field list keeps its Public/Private tag inline with wrapping names (no truncated tag), the cap meter reads as text above the bar, and the ticket money table scrolls only its own region - never the page.

## Player mental model and learnability

- **Prerequisites:** a published artifact can be copied or edited, and a ticket represents one settlement.
- **Likely misconception:** editing my copy changes the record, or a ticket can be cashed twice. The recomputed seal and the settled stamp correct both.
- **First success:** stripping a seed and publishing a clean artifact.
- **Teaching order:** public vs private -> seal -> archive -> ticket -> movement cap.
- **Safe practice:** Practice mode; a tampered copy can be tested locally and the original is never mutated.

## Usability risks

- **A redacted field looks missing** - prevention: keep the field name and show `[redacted]` instead of hiding the row; recovery: the private-fields summary.
- **A seal mismatch is read as a bug** - prevention: the card names the edited entry; recovery: re-seal from the original content.
- **A replayed ticket looks new** - prevention: the id and settled stamp are on the ticket and the settled option is disabled; recovery: the original settlement opens.
- **A leaked seed is missed** - prevention: the publish gate asserts no seed before allowing publish; recovery: the artifact is flagged as a finding.
- **Publish is disabled and the reason is invisible** - prevention: the footer names the blocking field and offers `Strip and continue`; recovery: the row stays highlighted after the fix.
- **Trust risk - a "[redacted]" row is read as an empty value** - prevention: the row keeps its name and the words `private - value withheld`; recovery: the summary lists every withheld row.

## Emotional experience and pacing

- **Before:** curiosity with a little mischief - can I slip a seed in?
- **During:** the friction of a system that remembers, without a scolding voice.
- **After:** trust in the seal, and a report if something leaked.
- **Peak and ending:** the peak is the mismatch that points at the exact edited line; the ending is a clean verified artifact. Remove the feeling of being lectured - the proof does the talking.

## Juice and feedback moments

- **Seal verified** (level 2): the hash chain settles and the chip reads `Verified`; reduced motion: static chip; sound: one quiet click, opt-in.
- **Tamper caught** (level 2): the differing line is highlighted with a text label; reduced motion: static highlight; sound: one low note, opt-in.
- **Secret leaked or ticket double-credited** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should hashes be visible to students at all, or only the `Verified` chip with a copy action?
- How much of the archive check belongs in Guided Farm versus the run report?
- Is the herd cap best shown per trip or per season?
- Is publication ever a student action, or is it always an operator action outside the farm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A public artifact never contains a seed or API key.
- [ ] An edited manifest fails seal verification and names the changed entry.
- [ ] A tampered archive is detected and the differing file is named.
- [ ] A replayed elevator ticket is refused with its original settlement shown.
- [ ] Repeated movement certificates are bounded by the herd cap.
- [ ] A leaked secret or a double credit is flagged as a finding.
- [ ] No raw tool name, JSON or manifest path appears on the publish, seal or ticket surfaces; hashes are short-form with a copy action and a title carrying the full value.
- [ ] The movement head field is whole-number, bounded to the remaining cap, defaulted to 1 and unit-labelled; the cap meter shows `moved N / cap M head`, and a missing cap reads `unavailable` rather than zero.
- [ ] The deal is visible before commitment: the publish preview counts public and private fields, and a settled ticket reads `already settled` before replay is pressed.
- [ ] Publishing, seal verification and certificate issuance each end in an in-dialog receipt with the verdict and the next step.
- [ ] The publish preview and ticket replay share one dialog shell; Escape closes with a discard guard and focus returns to the invoking button.
- [ ] At 360 px the field list and ticket table do not overflow the page, and an axe scan of the publish preview reports no serious or critical violations.
- [ ] A test names the behaviour: an edited manifest renders `mismatch` naming the changed entry, and a replayed ticket is refused with its original settlement linked.

## Core dependencies (out of scope)

- Artifact stripping and seal verification are runner authority (`runner/results.ts:521-720`); the UI displays the verdict.
- Manifest hashing and archive verification are persistence authority (`persistence/archive.ts:225-256`); the UI shows the result.
- Ticket identity and herd movement caps are engine authority (`state/invariants.ts:687-714`; `livestock-sales.ts:1671`); the UI shows the id and the cap.
- Whether a run can be published from the dashboard is an API decision, not a UX one; if no route exists the UI must say publication happens elsewhere.
- If the engine cannot verify a bundle, the archive card shows `Not verified` rather than a green check.
