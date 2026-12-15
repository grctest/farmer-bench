# Movement certificate and premises records - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/74-movement-certificate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the sale gate names a movement standstill, quarantine and a not-published certificate per herd (`herd-plan.ts:857-916`), and the engine can already return premises IDs, certificates, standstill orders and a paged movement ledger (`foundation.ts:173-179`, `:1087-1125`), but no dashboard surface shows the movement log, the certificate card, the arrival checklist or the chain-audit evidence, and the movement verb itself is unreachable from Guided Farm.

## What the prompt asks for

- **See before moving:** premises IDs, movement history, certificates, paging cursor and standstill clocks for a herd before any move or sale.
- **Log movements and issue certificates:** one action records the movement and issues the permit, with head, destination premises and counterparty in plain fields.
- **Handle arrivals:** purchase record, six-day arrival standstill, certificate timing and the release path, identical at every outlet.
- **Survive standstills and quarantine:** a disease report or order blocks movement and sales, rejection is non-destructive, recovery is visible.
- **Know what verification means:** whether an audit actually sampled movement records or only trusts a stored flag.
- **Keep sales legal:** certificate, standstill, quarantine, withdrawal and deadstock gates with parity across live sale, auction, processor and product outlets.
- **Repeat within the year:** several documented moves and legal sales, with bounded history that never drops a certificate a later sale still needs.
- Screens: Movement log, Movement card, Certificate card, Arrival checklist, Standstill banner, Chain-audit panel, sale ticket, season summary, empty state.
- Head is a bounded whole-number stepper with the unit "head" and the herd's remaining head; destination is a named premises picker.
- An unreported movement is worded as a violation, never a legal shortcut; a missing certificate reads "not published", never "none".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standstill, quarantine visible on the herd | partial | partial | partial | Header chip `herd-plan.ts:1938-1944`; herd-card block `animals-desk.tsx:3025-3031`; gate row `herd-plan.ts:860-869` |
| Sale gate with certificate row | partial | partial | partial | `SaleGateBanner` `animals-desk.tsx:1890`, `:2010-2015`; certificate always `not-published` `herd-plan.ts:891-896` |
| Movement log with cursor, count, certificates | no | partial | partial | `get_livestock_movements` returns premisesId, standstill, certificates, page, nextCursor, total (`foundation.ts:1087-1125`); no desk renders it |
| Certificate card | no | no | no | Certificate id minted in engine (`livestock-movements.ts:106-120`, `:318`, `:380`); observation carries none (`herd-plan.ts:891-896`) |
| Arrival checklist | no | no | partial | Arrival standstill computed `livestock-husbandry.ts:1392-1440`; inbox alert says "call get_livestock_movements" (`observe-alerts.ts:3229-3237`) |
| Log a movement verb | no | partial | partial | `manage_livestock action=movement` exists (`livestock.ts:97`); no catalog entry, and the covered `manage_livestock` excludes the specialist path (`action-catalog.ts:2664-2700`) |
| Report a disease / read standstill | no | partial | partial | Actions exist only in the tool schema (`livestock.ts:97`); no catalog verb, no field set (`action-fields.ts:819-829`) |
| Premises ID and named premises picker | no | partial | partial | premisesId only in the tool result (`foundation.ts:1098-1104`); no premises entity in `TurnContext` |
| Chain-audit evidence panel | no | partial | partial | Failure-chain map only (`chain-view.tsx:15-60`); `record_chain_audit` is a market verb (`action-catalog.ts:1141-1147`); `get_chain_audit` specialist (`foundation.ts:200-205`) |
| Quarantine verb | partial | partial | partial | Catalog action `quarantine` over `quarantine_herd` (`action-catalog.ts:437-443`) |
| In-dialog preview and receipt | partial | yes | n/a | Shared dialog stages and receipt `action-dialog.tsx:86-90`, `:883-981` |
| Retention cap disclosure | no | no | no | Cap `HERD_MOVEMENT_CAP = 256` keeps the earliest purchase (`livestock-movements.ts:54`, `:162-175`) is not surfaced |
| Season summary of compliance | no | no | no | Generic `SeasonRecap` rows (`season-recap.tsx:51-120`) |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- **No movement log.** The engine tool already pages the ledger with certificates and a total (`foundation.ts:1087-1125`, page size 50 at `livestock-movements.ts:56`), but the Animals desk has no log card, and the herd page's History tab lists only record links (`animals-desk.tsx:2035-2040`).
- **No certificate card.** A certificate is minted from persisted state (`livestock-movements.ts:106-120`) and checked by the sale gate (`livestock-sale-gate.ts:128-132`), yet the herd page can only print "not published" (`herd-plan.ts:891-896`).
- **The movement verb cannot be reached.** `manage_livestock` is in the catalog's covered set (`action-catalog.ts:2664-2700`), so no specialist entry exposes `action=movement`, `report_disease` or `standstill_status`; the only standstill escape is a text remedy whose button resolves by tool name and opens the first available `manage_livestock` verb, which is "Feed a herd" (`sale-gate-banner.tsx:47-55`, `action-catalog.ts:388-396`).
- **No standstill banner.** The standstill is a small header chip and a gate row, with no reason, blocked-action list or release day beyond "N day(s) remaining".
- **Arrival discipline is invisible.** The six-day arrival standstill (`livestock-husbandry.ts:1377`, `:1392-1440`) reaches the player only as a tool-named inbox alert (`observe-alerts.ts:3229-3237`).
- **No chain-audit evidence view.** `record_chain_audit` asks the player for a chain, a duty and a free-text "Evidence tool" (`action-fields.ts:869-877`) without showing what evidence exists or whether anything was sampled.
- **No premises picker.** `premisesId` appears only inside a tool result (`foundation.ts:1098-1104`); no entity option or label exists, so a movement destination would be free text.
- **The unreported flag is not worded as a violation.** The `unreported` argument comes from the raw schema with no curated label, warning or consequence copy (`action-fields.ts:819-829`).
- **Retention is undisclosed.** The ledger keeps the last 256 rows but preserves the earliest purchase row (`livestock-movements.ts:162-175`), and nothing on screen says a certificate could be dropped.

## Proposed UX

- **Move the paperwork into the herd page as a "Movement" tab** (next to History), not a new desk: the herd is the mental object, and the tab keeps the animal, its certificate and its standstill together.
- **Standstill strip (always at the top of the tab, and on the Animals herd card when active):** reason, days left, release day, and the exact blocked verbs ("sale, auction, processing, milk pickup, pasture move off premises"). Amber outline plus a word, never colour alone.
- **Movement log:** rows of day, herd, head, from -> to premises, certificate, counterparty; a footer "Showing 1-50 of N - Next page" with named buttons; a filter for date range and certificate presence; an empty state: "No movements logged. When you buy, sell or move animals to pasture, they appear here with their certificate."
- **Movement card, one primary flow:** choose herd (prefilled) -> destination premises (named picker with ID as secondary text) -> head stepper 1..remaining head, default all, unit "head" -> counterparty -> optional note -> a red-outlined "This movement was not reported" switch that sits below the fold and restates the fine (`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`, `livestock-sale-gate.ts:100`).
- **Certificate card:** certificate id, issued day, expiry basis if published, covering herd, and a link back to its movement row; when absent, "Not published - the engine checks a certificate at sale time" with the sale gate's own words.
- **Arrival checklist:** purchase record on file, arrival standstill days left, quarantine, withdrawal, certificate - each a status row with its release day and a "File the missing record" button that opens the movement card prefilled.
- **Chain-audit panel:** a list of recorded audits (chain, duty, status, evidence tool, note) and a plain line "No movement was sampled by this audit" until the engine samples records (MV-02).
- **Sale ticket:** keep the existing gate list, add the certificate row's remedy and a link to the standstill strip; the preview repeats the same gate before cash posts.
- **Primary flow:** Animals -> herd card -> Movement tab -> read standstill -> log a move -> preview -> receipt -> sale ticket shows the certificate gate -> standstill lapses -> sale clears.

## Data and server needs

- Project `get_livestock_movements` data (`foundation.ts:1087-1125`) into the herd observation: premisesId, standstill, certificates and one movement page with nextCursor and total (`livestock-movements.ts:408-430`).
- Add a `PremisesView` (id, name, kind) to `TurnContext` and use it for the destination picker; today no premises entity exists in the protocol.
- Add catalog verbs over `manage_livestock action=movement|report_disease|standstill_status` with curated fields, so the movement form is not a raw schema dump.
- Project the certificate expiry and the retention basis from `livestock-movements.ts` rather than re-deriving it in the client.
- Project the chain-audit report (`chain-audit.ts:41-92`) beside the sale gate so the "sampled or not" line comes from the engine.
- Keep future disease draws and the audit's internal scores out of the UI; publish only the standstill window, the reason and the sampled-or-not flag.

## Accessibility

- Keyboard path: herd card -> Movement tab -> log row -> movement card -> head stepper -> Review -> Confirm -> receipt; Escape closes with focus returned to the row (`action-dialog.tsx:215-228`).
- The standstill strip and every gate row carry an icon and a word; colour is never the only carrier.
- Head is an integer with the unit "head"; days are "day 208" with the calendar date beside them; money is tabular.
- The log table has a caption and row headers, and can be copied as text for a screen reader.
- At 360 px the log becomes stacked rows and the card is one column with 44 px steppers and a sticky Confirm.
- Reduced motion removes the banner transition; the standstill text stays. Sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** animals move between places, a movement is a record, and some records must exist before a sale.
- **Likely misconception:** "A certificate is a one-time badge." It is tied to a movement and a herd, can expire, and a standstill can supersede it - the log must show certificate and standstill side by side.
- **First success:** logging one movement and seeing its certificate appear in the log and on the sale gate.
- **Teaching order:** log, then a move, then the certificate, then an arrival, then a standstill, then a sale gate, then the audit.
- **Safe practice:** a practice herd; the audit read is free and safe; a movement is append-only, so Review is the rehearsal and the receipt is the record.

## Usability risks

- **A standstill is discovered at the sale** - prevention: the strip is always visible with the release day and the blocked verbs; recovery: the strip's release day plus the enabling action.
- **The certificate is assumed to travel with the animal** - prevention: the certificate card names its herd and movement; recovery: reissue from the card.
- **"Unreported" is mistaken for a legal shortcut** - prevention: the switch is worded as a violation with the fine beside it, below the fold; recovery: the journal records the consequence and the fix is to file the record.
- **Trust risk: the audit looks like it verified movements** - prevention: the panel says "no movement was sampled" in the engine's own words; recovery: a link to the movement rows it would need.
- **A missing certificate reads as "none needed"** - prevention: the row says "not published", never "none"; recovery: the card explains the sale-time check and the reissue path.
- **The remedy button opens the wrong verb** - prevention: remedies carry an action id, not just a tool name (`sale-gate-banner.tsx:47-55`); recovery: the standstill strip's own button.

## Emotional experience and pacing

- **Before:** quiet diligence, a farm to keep legal.
- **During:** small satisfaction at a clean record; a tightening when a standstill appears.
- **After:** relief when a sale passes; resolve when it is blocked, with a named release day.
- **Peak and ending:** the first sale that clears every gate is the peak; the year-end audit is the ending. Remove the feeling of arbitrary bureaucracy: every rule has a reason and a release.

## Juice and feedback moments

- **Movement recorded** (level 1): the log row appears with its certificate id and the receipt settles; reduced motion: static row; sound: none.
- **Standstill starts** (level 2): a calm amber strip with the reason and release day; reduced motion: static strip; sound: one low note, opt-in.
- **Sale clears all gates** (level 3): each gate row ticks once and the ticket settles; reduced motion: static ticks; sound: one warm chime, opt-in.

## Open questions

- How much regulation text should ever be shown in full before it is folded into a one-line reason?
- Should a standstill feel like a penalty or a shared public-health duty?
- Is the chain audit better as a score or as a checklist of evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The movement log is paged with an explicit cursor and a count, and shows certificates.
- [ ] A movement action both records the movement and issues its certificate, and the UI says so.
- [ ] A standstill is visible before any move or sale it blocks, with the release day.
- [ ] The six-day arrival standstill and the purchase-record requirement are state-derived and identical at every outlet.
- [ ] A disease order blocks movement and sales, and rejection is non-destructive.
- [ ] The chain-audit panel states whether any movement was actually sampled.
- [ ] A retention cap is disclosed where it could drop a needed certificate.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or premises id is the only label on the movement card; premises are chosen from a named picker.
- [ ] Head is a bounded whole number with its unit and default, and the remaining herd head is shown beside it.
- [ ] A missing certificate reads "not published", never "none", and the unreported option is worded as a violation.
- [ ] The review shows the movement record, destination, certificate and standstill before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px the log and card have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the log row.

## Core dependencies (out of scope)

- Movement caps and paging, certificate issuance, arrival standstill days, reportable-standstill days and their Night clocks, sale-gate authority and chain-audit recording are engine-owned (`livestock-movements.ts`, `livestock-husbandry.ts`, `livestock-sale-gate.ts`, `chain-audit.ts`); the UI displays their results.
- No public verification action samples movement records against audit evidence (MV-02) is an engine gap; the UI must say so rather than imply verification.
