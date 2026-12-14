# Movement-certificate farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/74-movement-certificate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - movement rows, state-minted certificates, arrival standstill and a single-code sale gate are real engine state with a paged read tool, but no dashboard surface shows a movement log, certificate card, standstill banner or chain-audit sampling truth, and the herd sale block reads only withdrawal clocks.

## What the prompt asks for

- See premises ids, movement history, certificates, paging cursor and standstill clocks for a herd before any move or sale.
- Log one movement that also issues its certificate, with head count, destination premises and counterparty in plain fields.
- Handle arrivals: purchase record, arrival standstill, certificate timing and the release path, identical at every outlet.
- Survive a standstill or quarantine: movement and sales block, the rejection is non-destructive, and recovery is visible.
- Know what verification means: whether an audit actually samples movement records or only trusts a stored flag.
- Keep every sale outlet legal - live sale, auction, processor and product - with the same gate.
- Repeat documented moves within the year, with bounded history that never drops a certificate a later sale still needs.
- Never hide a standstill, the certificate a sale depends on, or a retention cap; keep status non-colour-only, dates as day plus calendar date, and the history exportable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paged movement log with a count and certificates | no | partial | partial | `get_livestock_movements` returns `nextCursor`, `total` and per-page certificates (`src/farmbench/tools/registry/foundation.ts:1087-1120`); `movementPage` caps at 50 of 256 rows (`src/farmbench/engine/livestock-movements.ts:54-56,408-427`); no component renders it - the Programs desk is a generic record browser (`src/_astro/src/components/game/programs-desk.tsx:444-709`) |
| Movement card that records the move and issues the permit | partial | partial | partial | `manage_livestock action=movement` is described in the tool (`src/farmbench/tools/livestock/livestock.ts:96-97`); `issueMovementCertificate` mints the id from persisted state (`src/farmbench/engine/livestock-movements.ts:106-121,253-405`); the only UI is the generic schema form (`src/_astro/src/game/action-catalog.ts:1249-1265`) |
| Certificate card with expiry and movement link | no | no | no | `certificateForHerd` exists (`src/farmbench/engine/livestock-movements.ts:439-478`) but is never projected; `HerdDetailView` excludes it (`src/farmbench/engine/observe.ts:1366-1382`) |
| Arrival checklist | no | no | no | `arrivalStandstill` is enforced by the sale gate (`src/farmbench/engine/livestock-sale-gate.ts:521-534`); the earliest purchase row is retained (`src/farmbench/engine/livestock-movements.ts:163-187`); no UI shows the checklist or release day |
| Persistent standstill banner | no | partial | no | `standstill` is published with days and quarantine (`src/farmbench/engine/observe.ts:1345-1348`) but dropped by the detail view (`:1366-1382`) and by `herdTiles` (`src/_astro/src/game/view-model.ts:148-225`); `saleBlock` reads only withdrawal (`src/_astro/src/game/herd-plan.ts:625-652`) |
| Report disease / read standstill | partial | partial | partial | Actions exist (`src/farmbench/tools/livestock/livestock.ts:97`); `standstillStatus` read (`src/farmbench/tools/livestock/registry-livestock-followups.ts:516-528`); standstill order (`:398-510`); reachable only through More tools |
| Sale ticket shows every gate before cash | partial | partial | partial | The gate runs clinical, standstill, quarantine, material-vector, control-zone, withdrawal, deadstock, certificate and maturity in order and returns one code (`src/farmbench/engine/livestock-sale-gate.ts:476-760`); sale data forwards a subset (`src/farmbench/tools/livestock/registry-livestock-sales.ts:421-460`); the herd banner names only withdrawal (`src/_astro/src/components/game/animals-desk.tsx:299-313`) |
| Chain-audit panel with sampling honesty | no | partial | no | `chainAuditReport` audits lifecycle duty rows only (`src/farmbench/engine/chain-audit.ts:41-98`); `get_chain_audit` describes duty/missing-record rows (`src/farmbench/tools/registry/foundation.ts:195-202`); the Guided "Audit a supply chain" action records a duty audit (`src/_astro/src/game/action-catalog.ts:741-746`); no movement sampling function exists |
| Preview before commitment | partial | partial | no | A generic dry run plus `OutcomeBanner` is the only preview (`src/_astro/src/components/game/action-dialog.tsx:145-151,249-357`); no movement-specific preview of certificate, destination or sale block |
| Post-commit log row, certificate and audit note | partial | partial | partial | The tool returns `certificateId` and premises (`src/farmbench/tools/livestock/registry-livestock-followups.ts:355-380`); generic records walk movement rows (`src/_elysia/app/src/sessions/records.ts:178-232`) without a herd link |
| Retention-cap disclosure | no | no | no | `HERD_MOVEMENT_CAP = 256` keeps the earliest purchase row (`src/farmbench/engine/livestock-movements.ts:54,163-177`); no UI states the cap |
| Keyboard table path, export, non-colour status, reduced motion | no | no | no | Herd tabs have a roving keyboard model (`src/_astro/src/components/game/animals-desk.tsx:608-626`), but no movement table exists to navigate or export |
| Paperwork hours, signer and crew delegation | no | no | no | `workforce-panel.tsx` lists roles only; no owner hours or certificate signer is shown anywhere |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- There is no Movement log, Certificate card, Arrival checklist, Standstill banner or chain-audit panel in `programs-desk.tsx` or the herd page; the herd page has only Home, Feed, Health, Breeding, Sell and History tabs (`src/_astro/src/components/game/animals-desk.tsx:517-548`).
- `herdSections` never reads `standstill`, `disease`, `movements` or `certificate` (`src/_astro/src/game/herd-plan.ts:128-235`), so the sale block can say "no sale block" while the sale gate would refuse for standstill, quarantine or certificate.
- `HerdDetailView` omits `standstill` even though `HerdObservation` carries it (`src/farmbench/engine/observe.ts:1345-1348` vs `:1366-1382`).
- The movement form exposes a `certificateId` text field, but the engine always ignores caller certificate ids and mints its own (`src/farmbench/tools/livestock/registry-livestock-followups.ts:155-160`); only the `ignoredArgs` echo reveals it after submit.
- `language.ts` has no entry for `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`, `CERTIFICATE_REQUIRED` or `DEADSTOCK_NOT_SALEABLE` (`src/_astro/src/game/language.ts:3-30`), so the outcome banner explains none of them (`src/_astro/src/components/game/outcome-banner.tsx:179-191`).
- The Animals tab tool filter matches `get_livestock_movements` only through the word "livestock"; `get_chain_audit`, `assess_mineral_status` and `assess_copper_risk` match no tab and appear only in the all-tools dialog (`src/_astro/src/components/game/office-dialog.tsx:74-78`, `src/_astro/src/components/game/tool-index-dialog.tsx:86-110`).
- No surface states that the current chain audit does not sample movement records, so a green audit can be read as movement verification.

## Proposed UX

- **Standstill strip (always visible):** on the herd page header and in every livestock sale dialog, one line - `Standstill: 4 days left - sales resume day 208 - high-path AI - blocks: sale, auction, milk pickup` - with a "Read status" link and the release day. It stays until the engine releases it.
- **Herd page "Papers" tab:** a single section with three stacked cards - Arrival checklist, Certificates, Movements - rather than new tabs per topic.
- **Arrival checklist:** purchase record, arrival standstill, quarantine, withdrawal and certificate rows, each with a status word, an icon, a release day and a link to the record that owns it.
- **Certificate card:** certificate id, issued day, the herd and movement it covers, whether a standstill supersedes it, and Copy id. Expiring certificates say `Expires in 3 days - issue a new one before selling`.
- **Movement log (Programs desk):** a paged table - date, herd, head, from/to premises, certificate id, counterparty - with `Showing 1-50 of 137` and an explicit Next page cursor. Rows open the certificate card. Export as a plain table.
- **Movement sheet:** herd picker, integer head with `of N head`, destination premises picker, counterparty picker, note, and a single `Unreported movement (violation)` switch that only appears when an avian herd is under a high-path-AI standstill. The sheet states `The farm issues the certificate automatically` and never offers a certificate id field.
- **Sale ticket gates:** a compact checklist in gate order - clinical health, standstill, quarantine, material vector, control zone, withdrawal, deadstock, certificate, maturity - each marked pass, block or `not checked yet` because the engine stops at the first block. The blocked row carries the engine reason, release day and enabling action.
- **Chain audit panel:** evidence rows plus one explicit line: `No movement records were sampled by this audit - it checks lifecycle duty rows` (or the sampled count once an engine action exists). The row links to the movement evidence it would need.
- **Empty state:** `No movements logged. When you buy, sell or move animals to pasture, they appear here with their certificate.`
- **Primary flow:** buy a herd -> arrival movement row and certificate appear -> the checklist shows the six-day standstill -> the strip counts down -> the sale ticket repeats every gate -> the sale clears -> the audit notes the movement evidence.

## Data and server needs

- Add a bounded `DeskViews.livestockPapers` slice in `src/_elysia/app/src/protocol.ts:931-963`, built in `src/_elysia/app/src/sessions/observation.ts:610-653` from `movementReport`, `movementPage`, `standstillStatus` and `certificateForHerd`, with per-herd cursor, total and certificate ids.
- Extend `HerdDetailView` (`src/farmbench/engine/observe.ts:1366-1382`) with the already-observed `standstill` and a certificate summary, and extend `HerdSnapshot`/`herd-plan.ts` to read them.
- Forward `certificateId`, gate code, reason, release day and (later) `attributionCapped` in every livestock sale response (`src/farmbench/tools/livestock/registry-livestock-sales.ts:421-460`), and include the same fields in the dry-run preview details.
- Publish the retention cap and the count of retained rows beside the movement page so the UI can disclose what a cap may drop.
- Add a `movementSampled: boolean` (or sampled count) to the chain-audit payload once the engine can produce it; until then the UI states `not available` rather than inferring.
- Keep `redactSeeds` unchanged: it removes only RNG seed keys (`src/_elysia/app/src/sessions/observation.ts:69-91`); premises, certificate and counterparty ids are player-visible.

## Accessibility

- Keyboard: log table -> row -> certificate card -> movement sheet -> confirm, with focus trapped in the sheet and restored to the originating row.
- Status is never colour-only: standstill, quarantine, certificate and withdrawal each carry an icon and a word; the gate checklist uses pass/block/unsure glyphs plus text.
- Dates show both run-day and calendar date, and head counts are integers with `head`; certificate ids use a monospace, copyable style.
- The movement table has a caption, column headers and row headers; the export is a real table a screen reader can read.
- Reduced motion removes strip and row transitions; sound stays opt-in; the confirmation is unchanged with motion off.

## Player mental model and learnability

- **Prerequisites:** animals can move between places; a movement is a record; some records must exist before a sale; a standstill blocks.
- **Likely misconception:** "A certificate is a one-time badge that travels with the animal." It is tied to a herd and a movement, can expire, and a standstill supersedes it - so the log shows certificate and standstill side by side.
- **First success:** logging one movement and seeing its certificate in the log and the audit note.
- **Teaching order:** the log, then one move, then the certificate, then an arrival, then a standstill, then a sale gate, then the audit.
- **Safe practice:** a practice herd; the movement record is append-only, so the confirm is explicit; reading the log and audit is free.

## Usability risks

- **A standstill is discovered at the sale** - prevention: the strip is always visible and the sale ticket shows the gate first; recovery: the release day and the enabling action.
- **A typed certificate id is assumed to be used** - prevention: no certificate field; the sheet says the farm mints it; recovery: `ignoredArgs` is shown as `the farm ignored: certificateId`.
- **"Unreported" is mistaken for a legal shortcut** - prevention: it appears only under an avian HPAI standstill, worded as a violation with its fine; recovery: the journal records the evasion fine and the notice.
- **The audit is read as movement verification** - prevention: the audit panel says what it sampled or did not; recovery: a link to the evidence it would need.
- **A retention cap silently drops an old certificate** - prevention: the cap and retained count sit beside the log with `oldest rows may roll off`; recovery: export before the next purchase.

## Emotional experience and pacing

- **Before:** quiet diligence - a farm to keep legal, a pile of papers to keep straight.
- **During:** small satisfaction at a clean record; a tightening when the standstill strip appears; focus at the gate checklist.
- **After:** relief when the sale clears; resolve when it is blocked, because the release path is named.
- **Peak and ending:** the first sale that clears every gate is the peak; the year-end audit is the ending. Remove the feeling of arbitrary bureaucracy: every rule shows a reason and a release.

## Juice and feedback moments

- **Movement recorded** (level 1): the log row settles in with its certificate id and a one-line certificate chip; reduced motion: static row; sound: none.
- **Standstill starts** (level 2): a calm amber strip with the reason and release day, one soft slide; reduced motion: static strip; sound: one low note, opt-in.
- **Sale clears all gates** (level 3): each gate ticks once in order and the ticket settles on the net; reduced motion: all ticks static; sound: one warm chime, opt-in.

## Open questions

- How much regulation text should ever be shown in full before the player commits?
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

## Core dependencies (out of scope)

- Movement caps and paging, certificate issuance, arrival standstill days, reportable-standstill days and their Night clocks, sale-gate authority and chain-audit recording are engine-owned; the UI displays their results.
- No public verification action samples movement records against audit evidence (MV-02) is an engine gap; the UI must say so rather than imply verification.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Movement log, Certificate card, Arrival checklist, Standstill banner or chain-audit panel in `programs-desk.tsx` or the herd page; the herd page has only Home, Feed, Health, Breeding, Sell and History tabs (`src/_astro/src/components/game/animals-desk.tsx:517-548`).
  - `herdSections` never reads `standstill`, `disease`, `movements` or `certificate` (`src/_astro/src/game/herd-plan.ts:128-235`), so the sale block can say "no sale block" while the sale gate would refuse for standstill, quarantine or certificate. - likely addressed - verify
  - `HerdDetailView` omits `standstill` even though `HerdObservation` carries it (`src/farmbench/engine/observe.ts:1345-1348` vs `:1366-1382`).
  - The movement form exposes a `certificateId` text field, but the engine always ignores caller certificate ids and mints its own (`src/farmbench/tools/livestock/registry-livestock-followups.ts:155-160`); only the `ignoredArgs` echo reveals it after submit.
  - `language.ts` has no entry for `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`, `CERTIFICATE_REQUIRED` or `DEADSTOCK_NOT_SALEABLE` (`src/_astro/src/game/language.ts:3-30`), so the outcome banner explains none of them (`src/_astro/src/components/game/outcome-banner.tsx:179-191`).
  - The Animals tab tool filter matches `get_livestock_movements` only through the word "livestock"; `get_chain_audit`, `assess_mineral_status` and `assess_copper_risk` match no tab and appear only in the all-tools dialog (`src/_astro/src/components/game/office-dialog.tsx:74-78`, `src/_astro/src/components/game/tool-index-dialog.tsx:86-110`).
  - No surface states that the current chain audit does not sample movement records, so a green audit can be read as movement verification.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
