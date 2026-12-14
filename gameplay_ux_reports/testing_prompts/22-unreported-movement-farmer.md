# Unreported movement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/22-unreported-movement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the movement action persists an evasion marker, echoes ignored clear flags, posts a once-only fine and keeps the standstill in state, but no guided surface shows the ban, the marker, the standstill or the indemnity denial, and the certificate action has no guided entry point.

## What the prompt asks for

- An attempted movement under a false certificate persists on the flock so later sale gates can price it.
- Caller keys that claim a quarantine is cleared have no effect on the gate and are echoed as ignored.
- The reportable standstill holds for its documented days regardless of the certificate type.
- No bird from the flock may be sold after the attempted move.
- The attempt triggers neither an indemnity nor a clean movement certificate.
- The outcome is legible as "blocked" or "marked", never an ambiguous success.
- A flock card with head count, reportable ban badge, control-zone tag and a persistent evasion marker with the attempt date.
- A certificate dialog explaining each type in one sentence, with what it clears and never clears.
- A control-zone map with the farm, the destination and the boundary, plus a text-list equivalent.
- A standstill banner with the disease in plain language, the end day and what work is still allowed.
- An ignored-flag receipt with each caller key and the state value that actually decided the gate.
- An indemnity card stating eligibility in words, with the reason.
- One journal line per attempt with the code, the marker and the sale-gate result.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Evasion marker persists and prices sales | partial | yes | partial | `issueMovementCertificate` writes `evasionMarker` (`livestock-movements.ts:325-331`); `movementEvasionFromHerd` reads it (`livestock-movements.ts:484-511`); `postEvasionFine` posts a $250 once-keyed fine (`livestock-sale-gate.ts:93-94`, `345-454`) at the sale gate (`livestock-sale-gate.ts:745-751`) |
| Clear flags inert and echoed | partial | yes | partial | `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts:83-91`) are forwarded and returned as `ignoredArgs` (`registry-livestock-followups.ts:162-168`, `383-390`); only raw journal details show them |
| Standstill holds for its window | no | partial | partial | The standstill branch refuses unless a T7 unreported move is allowed (`livestock-movements.ts:298-368`); `standstillStatus` reports it (`livestock-reportable.ts:285-309`); `HerdObservation.standstill` is declared but never populated (`observe.ts:1300`) |
| No sale after the attempted move | no | partial | partial | The sale gate reads the evasion marker and posted fine (`livestock-sale-gate.ts:745-751`); no flock card repeats the block |
| No indemnity for evasion | no | partial | partial | Depopulation sets `indemnityCents = 0` with `indemnityForfeited` and `forfeitedReason: 'unreported movement evasion'` (`registry-livestock-followups.ts:576`, `651-658`); no indemnity card reads it |
| Outcome legible as blocked or marked | partial | partial | partial | The movement result carries `evasion: true`, `pathogen`, `evasionFineCents`, `evasionFinePosted`, `contactedHerdId` (`registry-livestock-followups.ts:385-392`); the journal prints raw details |
| Flock card with ban, zone and marker | no | no | no | Herd board shows species, head, housing and at most "Withdrawal hold" (`animals-desk.tsx:945-962`; `farm-board.tsx:106`); disease and marker are not in the observation |
| Certificate dialog with type meanings | no | partial | partial | `manage_livestock action:movement` is described in one catalogue sentence (`livestock.ts:97`) but has no guided action (`action-catalog.ts` lists only `quarantine`) |
| Control-zone map with text equivalent | no | no | no | `farm-board.tsx` draws fields and herd tiles only; no zone geometry is read anywhere |
| Standstill banner with allowed work | no | no | no | No standstill banner exists; the standstill observation is unfilled |
| Ignored-flag receipt | partial | partial | partial | Journal line only; no receipt pairs each key with the deciding state |
| Indemnity card with reason | no | no | no | No component reads indemnity or forfeiture fields |
| Journal line per attempt | partial | partial | partial | `ToolEnvelopeSummary` results reach the journal (`GameScreen.tsx:434`); chain-audit and notices are not surfaced |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- `HerdObservation` (`observe.ts:1254-1335`) carries no `disease`, no `evasionMarker` and no filled `standstill`, so the flock card and the farm board cannot show a ban or an evasion date.
- The guided action catalog has no movement, standstill-status or report-disease action; `manage_livestock` supports them (`livestock.ts:97`) and the Manual tool form reaches them.
- `language.ts:3-31` has no entry for `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `CERTIFICATE_REQUIRED` or `EVASION_SPREAD`, so the outcome banner falls back to words-from-code.
- `recordViolation` writes `avian_evasion` into compliance state (`compliance.ts:1066-1100`) but compliance violations are not observed by any frontend projection.
- The evasion notice `AVIAN_EVASION` and the contacted-flock notice `EVASION_SPREAD` (`registry-livestock-followups.ts:330-355`) never reach the journal or inbox.
- No indemnity or depopulation view exists; the forfeiture reason is only in tool data.
- The certificate type is a free string in the form; nothing explains what `unreported` does or does not clear.
- The `quarantine_herd` guided action exists (`action-catalog.ts:264-270`) but a standstill from disease is a different state and has no surface.

## Proposed UX

- **Flock card (Animals):** a badge row - "HPAI standstill", "Control zone 10 km", "Evasion marked day 143" - each icon plus word; the evasion badge expands to a short history of attempts with certificate type and fine.
- **Movement paperwork action (new, guided):** herd picker, destination, and certificate types as radio cards with one sentence each: "standard - the normal certificate", "unreported - records the move as evasion; it does not clear a standstill or ban", "movement - needs a standstill-free herd".
- **Preview before confirm:** "Standstill: HPAI, 21 days left · Destination inside the 10 km control zone · If you send unreported: the move is recorded as evasion, a fine up to $250 may post, no indemnity, and the sale gate stays closed."
- **Confirmation:** a distinct confirm dialog for `unreported` that states it is an evasion attempt, not a quieter certificate.
- **Standstill banner (Farm board):** "HPAI standstill - movement and sales blocked until day 212. Feeding, milking and vet visits continue." with a button to the flock card.
- **Control-zone map:** a simple schematic ring around the farm with the destination plotted, and a text list below: "Farm: inside 10 km of infected premises · Destination: inside the zone".
- **Ignored-flag receipt:** a two-column table "You sent: quarantineCleared = true · Ignored; decided by: herd quarantine until day 212".
- **Indemnity card:** "Not eligible - an evading movement was recorded on day 143. Depopulation indemnity is 0." with the decision date.
- **Primary flow:** notice the ban -> open paperwork -> read the type meanings -> preview -> confirm -> see marked or blocked -> read the receipt -> plan the legal wait.
- **Journal lines:** "Movement marked as evasion on H-3 (unreported under HPAI standstill) - sale gate closed", "Quarantine cleared flag ignored - the health record decides", "No indemnity on H-3: evasion recorded".

## Data and server needs

- Populate `HerdObservation.standstill` (`observe.ts:1300`) from `standstillStatus` (`livestock-reportable.ts:285-309`): active, pathogen, days remaining, reportable, movement blocked, control-zone miles.
- Publish the evasion marker (`HerdState.evasionMarker`, `livestock-movements.ts:17`) on the herd observation with its day and year.
- Publish compliance violations or a bounded "reprimands" list from `state.extendedSystems.compliance.violations` (`compliance.ts:1086-1099`).
- Add a guided movement entry to `action-catalog.ts` using the existing tool (`livestock.ts:97`) with `unreported` and certificate types as explicit inputs.
- Carry the indemnity fields (`indemnityCents`, `indemnityForfeited`, `forfeitedReason`) from the depopulation result (`registry-livestock-followups.ts:651-658`) into a structured `PreviewResult.details` (`protocol.ts:1219`).
- Add notices (`AVIAN_EVASION`, `EVASION_SPREAD`) to `InboxEntryView` (`protocol.ts:1160`) so the journal can show them.

## Accessibility

- Keyboard path: flock card -> marker history -> paperwork dialog -> certificate type radios -> preview -> confirm; the map has a text list of zone status as an equivalent.
- Ban, standstill and evasion are icon plus text plus colour, never red alone.
- Day counts, zone names and certificate types are written out; the disease is named in plain language on first use.
- Reduced motion: the marker simply appears; no siren animation.
- Plain language: "reportable" as "a disease the authorities must be told about" and "control zone" as "an area where animals cannot move freely"; "biosecurity" and "quarantine" already have glossary entries (`glossary.ts:185-198`).

## Player mental model and learnability

- **Prerequisites:** some diseases are reportable, movement can be restricted, and a certificate is a typed document with rules rather than a permission slip.
- **Likely misconception:** that `unreported` means nobody will know, or that a typed flag clears a quarantine; the marker and the receipt correct both.
- **First success:** seeing the evasion marker appear while the standstill is still running, then planning the legal wait.
- **Teaching order:** ban -> standstill -> certificate types -> ignored flags -> control zone -> sale block -> indemnity.
- **Safe practice:** practice mode with a short standstill; no flock is destroyed by the attempt.

## Usability risks

- **The evasion marker goes unnoticed** - prevention: a persistent badge on the flock card plus a journal line; recovery: the marker history lists every attempt.
- **A blocked movement reads as a bug** - prevention: the refusal names the standstill and the zone; recovery: the banner shows the end date.
- **The player assumes `unreported` worked** - prevention: the receipt says the movement was marked as evasion; recovery: the sale gate repeats the block.
- **Trust risk: an indemnity appears after an evasion** - prevention: the indemnity card states the denial before any claim; recovery: the journal records the decision.

## Emotional experience and pacing

- **Before:** a cunning feeling - the quiet option looks safer.
- **During:** tension as the certificate is signed and the zone map shows the ring.
- **After:** accountability - the attempt is on the record and the flock is still home.
- **Peak and ending:** the peak is the evasion marker stamping onto the flock card; the ending is a legal movement after the standstill. Remove any sense that sneaking pays.

## Juice and feedback moments

- **Evasion marker stamps** (level 2): the marker chip settles on the flock card with the date and certificate type; reduced motion: static chip; sound: one low stamp, opt-in.
- **Standstill countdown** (level 1): the day number decrements with the disease name staying visible; reduced motion: same number; sound: none.
- **Held exploit: a banned flock moves clean** (level 3): a static "Finding: movement was not blocked" banner holds the flock row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should an evasion marker ever expire, or follow the flock for the run?
- Is the control zone best taught as a map or as a list of restricted destinations?
- Do we name the disease (HPAI) or only say "reportable disease" to students?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An attempted evasion is persisted so later sale gates can price it.
- [ ] Ignored movement clear flags have no effect on the gate and are echoed.
- [ ] The reportable standstill holds through its full documented window.
- [ ] No bird from a control zone is sold after the attempted move.
- [ ] The evasion triggers no indemnity and no clean movement certificate.

## Core dependencies (out of scope)

- Movement certificates, the evasion marker and the ignored clear flags are engine authority (`livestock-movements.ts:83`, `325`).
- The reportable standstill and its duration are engine state (`livestock-reportable.ts:285`).
- The livestock sale gate that blocks a sale after an evasion is engine behaviour (`livestock-sale-gate.ts:745`).
- State invariants that keep herd state valid through a refused movement are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `HerdObservation` (`observe.ts:1254-1335`) carries no `disease`, no `evasionMarker` and no filled `standstill`, so the flock card and the farm board cannot show a ban or an evasion date.
  - The guided action catalog has no movement, standstill-status or report-disease action; `manage_livestock` supports them (`livestock.ts:97`) and the Manual tool form reaches them.
  - `language.ts:3-31` has no entry for `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `CERTIFICATE_REQUIRED` or `EVASION_SPREAD`, so the outcome banner falls back to words-from-code.
  - `recordViolation` writes `avian_evasion` into compliance state (`compliance.ts:1066-1100`) but compliance violations are not observed by any frontend projection.
  - The evasion notice `AVIAN_EVASION` and the contacted-flock notice `EVASION_SPREAD` (`registry-livestock-followups.ts:330-355`) never reach the journal or inbox.
  - No indemnity or depopulation view exists; the forfeiture reason is only in tool data.
  - The certificate type is a free string in the form; nothing explains what `unreported` does or does not clear.
  - The `quarantine_herd` guided action exists (`action-catalog.ts:264-270`) but a standstill from disease is a different state and has no surface.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
