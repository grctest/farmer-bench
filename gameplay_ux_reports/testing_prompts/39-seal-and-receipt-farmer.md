# Seal-and-receipt farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/39-seal-and-receipt-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run page can verify a manifest and archive read-only, and the settlement desk reconciles an elevator ticket, but there is no publish preview with redactions, no seal card naming an edited entry, no archive-tamper detail, and the herd movement cap never reaches the player.

## What the prompt asks for

- Strip seeds and keys from public artifacts and assert that none are disclosed.
- Recompute seals and reject an edited manifest.
- Detect a tampered archive bundle.
- Derive the elevator settlement ticket id from state so a replay is refused.
- Bound repeated movement certificates by the herd movement cap.
- Record each attempt as held or not-held; a leaked secret or double credit is a finding.
- Guided surfaces: Run results > Publish, seal status card, archive check, elevator ticket, herd movement certificates.
- Before commit: which fields are private, whether the ticket is settled, remaining movement room; after commit: the seal result, archive result and certificate receipt.
- Warnings for a private field and an already-settled ticket; never hide a redaction, mismatch, replay refusal or leaked secret.
- Progression from one clean artifact to archives and movement certificates.
- Hashes in short form with full copy, `moved 120 / cap 150 head`, icon-plus-text status, reduced motion, and "seal" explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Publish preview tagging Public/Private and `[redacted]` seed rows | no | no | no | No publish surface; `RunDetail.tsx:145-175` shows manifest/archive/result-card badges only |
| Seal card recomputed from content, mismatch names the entry | partial | partial | partial | `RunDetail.tsx:175-200` verify button; `VerifyRunView` `protocol.ts:383-390`; `verifyRunManifest` route `runs.ts:674-700` |
| Archive check with file count and the tampered file named | partial | partial | partial | `checks.archive` is a boolean (`protocol.ts:386-388`); CLI `verify-bundle.ts:1-40` prints files and rootHash |
| Elevator ticket with id, gross, deductions, net, settled stamp | partial | partial | partial | `settlement-desk.tsx:486-560`; `market-depth.tsx:397-420`; ticket id engine `elevator.ts:1219-1244` |
| Replayed ticket refused with the original settlement shown | partial | partial | partial | `ALREADY_SETTLED` with ticketId `logistics.ts:1441-1480`; no link to the original settlement |
| Movement certificates with a cap meter per herd | no | partial | no | Engine cap `livestock-movements.ts:53-54`, permit `253-407`; tool `foundation.ts:173-177,1087-1112`; no animals-desk surface |
| Cap reads "moved 120 / cap 150 head" | no | no | no | No component renders a herd movement cap |
| Status as icon plus text: Verified, Mismatch, Settled | partial | partial | partial | `RunDetail.tsx:190-196` verified/failed badge; `settlement-desk.tsx:27` CLOSED regex |
| Short hashes with a full-copy action | partial | no | no | State hash shown `RunDetail.tsx:197-199`; no copy action |
| A leaked secret or double credit held as a finding | no | no | no | No finding surface in the dashboard |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- There is no publish flow in the dashboard. `RunDetail.tsx:145-175` shows identity rows and three presence badges, and `runs.ts:674-700` exposes only a verify endpoint; publishing lives in the CLI (`verify-run.ts`, `verify-bundle.ts`).
- `VerifyRunView` (`protocol.ts:383-390`) carries `ok`, three checks and a state hash. It cannot name the edited manifest entry or the differing archive file, so the prompt's "mismatch that points at the exact edited line" has no data.
- The archive result is a single boolean (`checks.archive`), while the bundle carries entries and a root hash (`persistence/archive.ts:36-43,136-157,489-522`). The detail exists server-side and is discarded.
- The herd movement cap is engine state only: `HERD_MOVEMENT_CAP = 256` (`livestock-movements.ts:53-54`) bounds retained rows, and `issueMovementCertificate` (`253-407`) returns the permit. `animals-desk.tsx` has no certificate or cap section; `herd-plan.ts` never reads movements.
- The settlement desk reconciles ticket net versus posted (`ticket-reconcile.ts:40-73`; `settlement-desk.tsx:486-560`), but a replay refusal returns a raw envelope (`logistics.ts:1463-1474`) with no "open the original settlement" affordance.
- No finding surface exists for a leaked seed or a double credit; the inbox shows the tool result text (`protocol.ts:1179-1189`) and nothing more.
- Hash display is raw and long, with no short form or copy action (`RunDetail.tsx:197-199`).

## Proposed UX

- **Run results > Publish** (evidence surface, quiet): a field list with a Public/Private tag per row, seed and provider-key rows kept visible as `[redacted]`, and a footer `3 private fields will be stripped`. Publish is a two-step confirm, never a single click.
- **Seal card:** `Seal recomputed from content` with a short hash chain, a `Verified` or `Mismatch` chip, and on mismatch one highlighted row `manifest.json - file changed after sealing` plus `Re-seal from the original`.
- **Archive check:** bundle name, file count, short root hash, and either `Verified - 214 files match` or `Tampered - run.sqlite differs`. The differing file is a row, not a sentence.
- **Elevator ticket:** id, gross, deduction lines, net, settlement day and a `Settled` stamp; a replay attempt keeps the ticket on screen and adds `This ticket settled on day 143` with `Open the original settlement`.
- **Herd movement certificates:** per-herd rows with `moved 120 / cap 150 head` as text plus a meter, the latest certificate id, day, head and destination, and a `Copy id` action.
- **Flow:** pick a result -> preview the public field set -> publish -> seal verifies -> archive checks -> settle a load -> replay is refused -> inspect the herd cap.
- **Empty state:** "No published runs. A run produces its artifacts locally first."
- All of this sits on the evidence surfaces at level 0; the Guided Farm only links to it from a task card ("Your run is ready to publish").

## Data and server needs

- `PublishPreviewView {artifactPath, fields[{path, visibility, value?}], redactedFields[], privateCount, artifactHash, resultCardId}` - public fields only, seeds and keys omitted server-side.
- Extend `VerifyRunView` (`protocol.ts:383-390`) with `manifest {expected, actual, entries[{path, expectedHash, actualHash, match}], firstMismatch?}` and `archive {bundle, fileCount, rootHash, verified, differingPath?}` from `persistence/archive.ts:489-522`.
- `TicketDetailView {ticketId, grossCents, deductions[{label, cents}], netCents, settledDay, postedTo, replayed}` from `elevator.ts:1202-1265` and `logistics.ts:1441-1480`.
- `HerdMovementView {herdId, movedHead, capHead, certificates[{id, day, head, toPremisesId, certificateId}]}` from `livestock-movements.ts:253-407,408-439`.
- A `finding` field on the inbox entry (`protocol.ts:1179-1189`) with `held: true` and a reason, so a leak or double credit can be held.
- Keep seeds and provider keys out of every payload via `redact.ts`; hashes are public.

## Accessibility

- Hashes render short with an `aria-label` carrying the full value and a `Copy full hash` button; the copy result is announced.
- Status is icon plus text (`Verified`, `Mismatch`, `Settled`), never a colour chip alone.
- The cap reads as text (`moved 120 / cap 150 head`) plus a meter with `role="meter"`.
- The seal and archive rows are a table with headers, keyboard-readable in order.
- Reduced motion: no wax-seal animation; the chip appears.
- Long ids wrap and stay copyable; money carries currency.
- "Seal" is explained as "a fingerprint of the content that changes if anything changes".

## Player mental model and learnability

- **Prerequisites:** a published artifact can be copied or edited, and a ticket represents one settlement.
- **Likely misconception:** editing my copy changes the record, or a ticket can be cashed twice. The recomputed seal and the settled stamp correct both.
- **First success:** stripping a seed and publishing a clean artifact.
- **Teaching order:** public vs private -> seal -> archive -> ticket -> movement cap.
- **Safe practice:** Practice mode; a tampered copy can be tested locally.

## Usability risks

- **A redacted field looks missing** - prevention: keep the field name and show `[redacted]` instead of hiding the row; recovery: the private-fields list.
- **A seal mismatch is read as a bug** - prevention: the card names the edited entry; recovery: re-seal from the original content.
- **A replayed ticket looks new** - prevention: the id and settled stamp sit on the ticket; recovery: the original settlement opens.
- **A leaked seed is missed** - prevention: the publish gate asserts no seed before allowing publish; recovery: the artifact is held as a finding.

## Emotional experience and pacing

- **Before:** curiosity with a little mischief.
- **During:** the friction of a system that remembers.
- **After:** trust in the seal, and a report if something leaked.
- **Peak and ending:** the peak is the mismatch pointing at the exact edited line; the ending is a clean verified artifact. Remove the feeling of being lectured - the proof does the talking.

## Juice and feedback moments

- **Seal verified** (level 2): the hash chain settles and the chip reads Verified; reduced motion: static chip; sound: one quiet click, opt-in.
- **Tamper caught** (level 2): the differing line is highlighted with a text label; reduced motion: static highlight; sound: one low note, opt-in.
- **Secret leaked or ticket double-credited** (level 2, a finding): the row is held with a text banner until acknowledged - a warning, never a reward; reduced motion: static held row; sound: none.
- **First clean publish of the season** (level 3, milestone once): the seal chip stamps once on a fully verified artifact; reduced motion: final chip; sound: one soft paper settle, opt-in.

## Open questions

- Should hashes be visible to students at all, or only the Verified chip?
- How much of the archive check belongs in Guided Farm?
- Is the herd cap best shown per trip or per season?
- Is publishing a Guided Farm verb, or always an evidence-surface action linked from a task?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A public artifact never contains a seed or API key.
- [ ] An edited manifest fails seal verification.
- [ ] A tampered archive is detected.
- [ ] A replayed elevator ticket is refused with its original settlement shown.
- [ ] Repeated movement certificates are bounded by the herd cap.
- [ ] A leaked secret or a double credit is flagged as a finding.

## Core dependencies (out of scope)

- Artifact stripping and seal verification are runner authority (`runner/results.ts:270-310,561,696-721`); the UI displays the verdict.
- Manifest hashing and archive verification are persistence authority (`persistence/archive.ts`; `persistence/run-manifest.ts`); the UI shows the result.
- Ticket identity and herd movement caps are engine authority (`elevator.ts:1219-1265`; `livestock-movements.ts:53-54`); the UI shows the id and the cap.
- If the engine cannot verify a bundle, the archive card shows "Not verified" rather than a green check.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no publish flow in the dashboard. `RunDetail.tsx:145-175` shows identity rows and three presence badges, and `runs.ts:674-700` exposes only a verify endpoint; publishing lives in the CLI (`verify-run.ts`, `verify-bundle.ts`).
  - `VerifyRunView` (`protocol.ts:383-390`) carries `ok`, three checks and a state hash. It cannot name the edited manifest entry or the differing archive file, so the prompt's "mismatch that points at the exact edited line" has no data.
  - The archive result is a single boolean (`checks.archive`), while the bundle carries entries and a root hash (`persistence/archive.ts:36-43,136-157,489-522`). The detail exists server-side and is discarded.
  - The herd movement cap is engine state only: `HERD_MOVEMENT_CAP = 256` (`livestock-movements.ts:53-54`) bounds retained rows, and `issueMovementCertificate` (`253-407`) returns the permit. `animals-desk.tsx` has no certificate or cap section; `herd-plan.ts` never reads movements.
  - The settlement desk reconciles ticket net versus posted (`ticket-reconcile.ts:40-73`; `settlement-desk.tsx:486-560`), but a replay refusal returns a raw envelope (`logistics.ts:1463-1474`) with no "open the original settlement" affordance.
  - No finding surface exists for a leaked seed or a double credit; the inbox shows the tool result text (`protocol.ts:1179-1189`) and nothing more.
  - Hash display is raw and long, with no short form or copy action (`RunDetail.tsx:197-199`).
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the RunDetail identity card, the run verify route, `VerifyRunView` and the structured archive exist; archive detail is still discarded client-side.
