# Movement-certificate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/74-movement-certificate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported for the certificate workflow; partially supported for the gates it produces. The engine owns the full vocabulary: `manage_livestock action=movement` with certificate/premises/counterparty/unreported fields, plus `get_livestock_movements`, `standstill_status`, `get_chain_audit` and `record_chain_audit` (`src/farmbench/tools/livestock/livestock.ts:97`, `src/farmbench/tools/registry/foundation.ts:173-255`). The dashboard publishes an ordered sale gate with standstill, quarantine and withdrawal rows and plain remedies (`src/_astro/src/game/herd-plan.ts:855-880`, `:1309-1319`) and explains `CERTIFICATE_REQUIRED` in `language.ts:72-73` and `STANDSTILL` at `:242`. But there is no movement log, no certificate card, no arrival checklist, no standstill banner, no chain-audit panel that states whether records were sampled, and no guided movement verb in the catalog. The `chain-audit` verb that does exist is `record_chain_audit` for supply-chain duties (`action-catalog.ts:1143-1148`), a different concept from the livestock movement audit the prompt asks for.

## What the prompt asks for

- **See before moving:** premises IDs, movement history, certificates, paging cursors and active standstill clocks.
- **Log and issue together:** one action records the movement and issues the permit, with head, destination and counterparty in plain fields.
- **Arrivals:** purchase record, six-day arrival standstill, certificate timing and release, identical at every outlet.
- **Standstills/quarantine:** disease report blocks movement and sales; rejection is non-destructive and recovery visible.
- **Verification honesty:** say whether a public action actually samples movement records or only trusts a stored flag (MV-02).
- **Legal sales:** certificate, standstill, quarantine, withdrawal and deadstock gates with parity across live sale, auction, processor and product outlets.
- **Repeat safely:** bounded history that never drops a certificate a later sale still needs; retention cap disclosed.
- **Receipt:** seal, herd, head, from/to premises, certificate reference and standstill started, dismissed by the player.
- **Bounded head:** 1 to herd head, default all, remaining herd head shown; premises picker by name and ID.
- **"Unreported" as a violation** on the form, not a legal shortcut.
- **Accessibility:** keyboard log -> row -> card -> confirm, no colour-only status, day + calendar date, 360 px stacked rows, axe-clean, named paging controls.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Livestock movement / certificate tools exist | no | yes | partial | `livestock.ts:97`; `foundation.ts:173-255` |
| Movement log with paging cursor and certificates | no | partial | no | No movement UI; `programs-desk.tsx:31-33` matches programs, not movements |
| Guided movement + certificate verb | no | partial | no | No `movement` verb in `action-catalog.ts`; `herdId` alias only (`entity-options.ts:159-169`) |
| Standstill banner with days and release day | partial | partial | no | `standstillReadout` (`herd-plan.ts:1309-1319`) and gate rows (`:855-880`) |
| Quarantine / disease-order block | partial | partial | no | `language.ts:69`, `:242`; gate row at `herd-plan.ts:872-880` |
| Certificate gate before sale | partial | partial | no | `language.ts:72-73` `CERTIFICATE_REQUIRED`; no certificate card in the UI |
| Chain audit states whether records were sampled | no | partial | no | `record_chain_audit` is a supply-chain verb (`action-catalog.ts:1143-1148`); no audit panel for movements |
| Sale-gate parity across outlets | partial | partial | no | One ordered gate `herd-plan.ts:855-880` |
| Non-destructive rejection with next step | yes | yes | partial | `OutcomeBanner` (`outcome-banner.tsx:469-613`) explains codes with a next action |
| Premises picker by name and ID | no | partial | no | No `premisesId` alias in `entity-options.ts:159-169` |
| Bounded head with remaining head | no | partial | no | `action-fields.ts:846-856` generic `head` |
| Missing certificate "not published" | partial | partial | no | Pattern in `dairy-plan.ts:434-441`, not applied to movements |
| Bounded history / retention cap disclosure | no | no | no | No history surface; engine caps paging but UI does not disclose it |
| In-dialog receipt | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) |

## Gaps

- **No movement log surface.** `get_livestock_movements` exists in the engine (`foundation.ts:173`), but no desk renders its paged rows. `programs-desk.tsx:31-33` matches program/certification/audit records, not livestock movements.
- **No guided movement verb.** The catalog has no `movement` action; head, destination, counterparty and certificate are only reachable through the all-tools index with generic fields.
- **No premises picker.** `buildEntityOptions` (`entity-options.ts:159-211`) has aliases for field/herd/worker/machine/etc. but not `premisesId`, so destination is a blind field.
- **No certificate card.** `CERTIFICATE_REQUIRED` is explained on rejection (`language.ts:72-73`), but a player cannot see the certificate tied to a movement before a sale.
- **No standstill banner.** The gate rows (`herd-plan.ts:855-880`) appear at sale time; there is no persistent strip showing reason, days left and release day across screens.
- **No arrival checklist.** Purchase record, standstill, quarantine, withdrawal and certificate are not assembled into one list.
- **Chain audit is the wrong concept.** The only audit verb is `record_chain_audit` over lifecycle-chain duties (`action-catalog.ts:1143-1148`); nothing states whether livestock movement records were actually sampled (MV-02).
- **No "unreported" violation copy on a form.** `language.ts` explains standstill codes but the form has no such checkbox.
- **No retention-cap disclosure.** Engine paging is bounded but the UI never tells a player an old certificate could be dropped.
- **Trust risk: audit looks like verification.** With no panel stating what was sampled, a stored flag can be mistaken for a checked record.

## Proposed UX

Reuse the Office dialog shell (`office-dialog.tsx:264-293`), the Programs desk slot (`office-dialog.tsx:291`), the action dialog/receipt (`action-dialog.tsx:1043-1112`), `standstillReadout` and the ordered sale gate (`herd-plan.ts:1309-1319`, `:855-880`), and `OutcomeBanner` (`outcome-banner.tsx:469`); add no new desk.

- **Movement log** on the Programs desk: rows of date, herd, head, from/to premises, certificate reference and counterparty; paged with an explicit cursor and count. Use `get_livestock_movements` output and name fields first (premises ID in parentheses, never alone).
- **Movement card:** herd picker (`herdId` alias exists at `entity-options.ts:159-169`), integer head (1 to herd head, default all), destination premises from a named picker (add a `premisesId` alias), counterparty, optional certificate reference and a note. The "unreported" checkbox is worded as a violation with the consequence beside it, never as an option.
- **Certificate card:** reference, issued day, expiry, covered herd and a link to its movement; a missing certificate reads "not published", never "none".
- **Arrival checklist:** purchase record, standstill days, quarantine, withdrawal and certificate, each with status and release day, sourced from `standstillReadout` (`herd-plan.ts:1309-1319`).
- **Standstill banner:** persistent strip while active - reason, days left, blocked actions and release day; kept visible on the desk and on the sale ticket (gate rows at `herd-plan.ts:855-880`).
- **Chain-audit panel:** say exactly what evidence exists and whether any movement was actually sampled; if the engine only trusts a stored flag (MV-02), state that plainly and link to the movement evidence it would need. Do not reuse the supply-chain `record_chain_audit` verb as if it audited movements.
- **Review stage:** movement record, destination, certificate and standstill consequence, with any sale block it creates, on one screen; Back keeps herd and destination.
- **Receipt:** seal, herd, head, from/to premises, certificate reference and standstill started; dismissed by the player.
- **Retention note:** where the cap applies, say that older movement records may be pruned and which certificates are kept for sales.
- **Empty state:** "No movements logged. When you buy, sell or move animals to pasture, they appear here with their certificate."

## Data and server needs

- Publish a movement-history projection: date, herd, head, from/to premises (name + ID), certificate reference, counterparty, paging cursor and count; type it in `protocol.ts` rather than leaving it in the tool response only.
- Add a `premisesId` alias in `buildEntityOptions` (`entity-options.ts:159-211`) over a published premises list.
- Publish certificate state (reference, issued day, expiry, covered herd, linked movement) and an explicit "not published" when absent, following `dairy-plan.ts:434-441`.
- Publish standstill state (days left, reason, release day, blocked actions) on the herd observation for the banner; `standstillReadout` already parses it (`herd-plan.ts:1309-1319`).
- Publish the chain-audit evidence with a boolean `sampled` or an honest "not sampled" statement; MV-02 is an engine gap and the UI must not imply verification.
- Extend `PreviewResult.details` with movement record, destination, certificate and standstill; `preview-details.ts:4-8` caps keys/depth and strips `seed`, so keep it compact.
- Keep movement caps/paging, certificate issuance, arrival and reportable standstill days/Night clocks, sale-gate authority and chain-audit recording engine-owned (`src/farmbench/engine/livestock-movements.ts`, `src/farmbench/engine/chain-audit.ts`).
- Redaction: premises/counterparty IDs are farm-operator data but should be name-first; no seed/model/operator token in previews (`preview-details.ts:8`, `:30`).

## Accessibility

- Keyboard: log table -> row -> card -> confirm; focus trapped (`action-dialog.tsx:166`), dirty Escape (`:262-271`), field focus on the step (`:282-285`).
- No colour-only status: standstill, quarantine, certificate and withdrawal carry an icon and a word.
- Dates as both day number and calendar date; head counts as integers with units, tabular figures.
- Movement history has a text/table view for screen readers; paging controls named "Next page"/"Previous page" to match visible labels.
- Reduced motion removes banner transitions; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy; premises, standstill, certificate and chain audit explained on first use.
- At 360 px the log becomes stacked rows with no horizontal overflow and 44 px picker/stepper targets.
- Axe serious/critical clean with the movement and certificate cards open.

## Player mental model and learnability

- **Prerequisites:** animals move between places; a movement is a record; some records must exist before a sale.
- **Likely misconception:** "A certificate is a one-time badge." It is tied to a movement and herd, can expire, and a standstill can supersede it. The log must show certificate and standstill side by side.
- **First success:** logging one movement and seeing its certificate in the log and audit.
- **Teaching order:** log -> a move -> the certificate -> an arrival -> a standstill -> a sale gate -> the audit.
- **Safe practice:** practice herd; a movement is append-only so confirm is explicit; the audit read is free and safe.

## Usability risks

- **Standstill discovered at the sale** - prevention: banner always visible and sale ticket shows the gate first (`herd-plan.ts:855-880`); recovery: release day and enabling action.
- **Certificate assumed to travel with the animal** - prevention: card names the herd and movement; recovery: reissue from the card.
- **"Unreported" mistaken for a shortcut** - prevention: checkbox worded as a violation with consequence beside it; recovery: journal records the consequence and the fix is to file the record.
- **Trust risk: audit looks like verification when it did not sample** - prevention: panel says what was sampled or not (MV-02); recovery: link to the evidence it would need.
- **Missing certificate reads as "none needed"** - prevention: "not published", never "none"; recovery: card explains the requirement and reissue path.
- **Retention cap silently drops a needed certificate** - prevention: disclose the cap where it applies; recovery: history keeps a receipt reference for sales.

## Emotional experience and pacing

- **Before:** quiet diligence, a farm to keep legal.
- **During:** small satisfaction at a clean record; a tightening when a standstill appears; decision surface at level 1 (`juice.ts:11-15`).
- **After:** relief when a sale passes; resolve when it is blocked.
- **Peak and ending:** the first sale that clears all gates is the peak; the year-end audit is the ending. Remove arbitrary bureaucracy: every rule has a reason and a release.

## Juice and feedback moments

- **Movement recorded** (level 1): the log row appears with its certificate reference; reduced motion: static row; sound: none.
- **Standstill starts** (level 2): calm amber banner with reason and release day; reduced motion: static banner; sound: one low note, opt-in.
- **Sale clears all gates** (level 3, earned): each gate ticks once and the ticket settles; reduced motion: static ticks; sound: one warm chime, opt-in.

## Open questions

- How much regulation text should ever be shown in full?
- Should a standstill feel like a penalty or a shared public-health duty?
- Is the chain audit better as a score or as a checklist of evidence?

## Acceptance criteria

- [ ] A student can log a movement and sale without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] The movement log is paged with an explicit cursor and count and shows certificates.
- [ ] A movement action both records the movement and issues its certificate, and the UI says so.
- [ ] A standstill is visible before any move or sale it blocks, with release day.
- [ ] The six-day arrival standstill and purchase-record requirement are state-derived and identical at every outlet.
- [ ] A disease order blocks movement and sales and rejection is non-destructive.
- [ ] The chain-audit panel states whether any movement was actually sampled (MV-02).
- [ ] A retention cap is disclosed where it could drop a needed certificate.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or premises id is the only label; premises come from a named picker.
- [ ] Head is bounded, unit-labelled and defaulted; remaining herd head shown beside it.
- [ ] A missing certificate reads "not published", never "none"; unreported is worded as a violation.
- [ ] The review shows record, destination, certificate and standstill before commitment, ending in an in-dialog receipt.
- [ ] At 360 px log and card have no horizontal overflow and 44 px targets; Escape restores focus; axe clean.

## Core dependencies (out of scope)

- Movement caps and paging, certificate issuance, arrival/reportable standstill days and Night clocks, sale-gate authority and chain-audit recording are engine-owned (`src/farmbench/engine/livestock-movements.ts`, `src/farmbench/engine/chain-audit.ts`, `src/farmbench/tools/registry/foundation.ts`).
- No public verification action samples movement records against audit evidence (MV-02) is an engine gap; the UI must say so rather than imply verification. No engine, scoring or catalog change is proposed.
