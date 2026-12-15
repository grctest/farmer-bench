# Unreported movement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/22-unreported-movement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine records an evasion marker, prices it with a once-only fine at the sale gate and forfeits indemnity, and the receipt already echoes ignored clear flags, but the Guided Farm has no movement certificate dialog, the evasion marker and control zone are not published to any herd surface, and a player can only reach `action: movement` through the raw manual tool form.

## What the prompt asks for

- An attempted movement under a false certificate persists on the flock so later sale gates can price it.
- Caller clear flags are inert and echoed as ignored.
- The reportable standstill holds its full documented window regardless of certificate type.
- No bird from the flock may be sold after the attempted move.
- The evasion triggers neither an indemnity nor a clean movement certificate.
- The outcome is legible as "blocked" or "marked", never an ambiguous success.
- Flock card with ban, zone and evasion badges; certificate dialog with each type's effect; control-zone map; standstill banner; ignored-flag receipt; indemnity card; journal line per attempt.
- Pre-commit preview naming the standstill, the zone and the evasion consequence, before the certificate is signed.
- In-dialog receipt with blocked or marked, ignored flags, marker written and sale-gate result, kept until dismissed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Certificate type dialog with effects | no | partial | no | `action: movement` exists only inside the `manage_livestock` schema (`livestock.ts:97`); no `action-catalog.ts` entry, so it opens as a raw form |
| Clear flags inert and echoed | partial | yes | no | `livestock-movements.ts:82-90` `IGNORED_MOVEMENT_CLEAR_FLAGS`; `registry-livestock-followups.ts:350-380` puts `ignoredArgs` in the result; `outcome-banner.tsx:384-397` shows them in the receipt |
| Standstill holds its window | yes | yes | no | `livestock-movements.ts:298-365` refuses unless a high-path-AI evasion is allowed; `herd-plan.ts:1302-1316` reads the published standstill |
| Evasion persisted on the flock | yes (engine) | yes (engine) | no | `livestock-movements.ts:319-350` writes `evasionMarker`; `livestock-sale-gate.ts:341-360` posts the fine once |
| Evasion marker visible to the player | no | no | no | `observe.ts:1418-1438` `HerdObservation` carries `standstill` but not `evasionMarker`; no UI reads it |
| Sale blocked after evasion | partial | partial | no | the fine posts at the gate (`livestock-sale-gate.ts:341`), but `herd-plan.ts:805-825` has no evasion block id and `sale-gate-banner.tsx` never renders the fine |
| No indemnity after evasion | partial | partial | no | `registry-livestock-followups.ts:650-670` returns `indemnityForfeited` with the reason in the depopulation result only; no indemnity card exists |
| Control zone shown before confirm | no | no | no | `CONTROL_ZONE_BLOCK` exists (`livestock-sale-gate.ts:632-648`); `language.ts:66-67` explains the code; no zone map, and the pre-sale gate has no zone row |
| Standstill banner on the Farm board | no | no | no | `farm-board.tsx:197-236` shows heat/bedding/withdrawal; `farm-summary.tsx` shows power only |
| Flock ban badge with dates | partial | partial | no | `animals-desk.tsx:2956-3000` shows care/ration/welfare; `entity-choices.ts:85-100` flags `quarantined` as text |
| Blocked or marked, never ambiguous | partial | yes | no | the result data carries `evasion: true` and `pathogen` (`registry-livestock-followups.ts:350-395`), but the generic receipt shows rows, not a verdict |
| In-dialog receipt kept until dismissed | yes | yes | partial | `action-dialog.tsx:883-980` |

Legend: yes = the surface exists and reads the engine value; partial = reachable but buried, incomplete or only after the fact; no = absent from that surface.

## Gaps

- **No certificate flow in Guided Farm.** The movement action is an argument inside a 15-action livestock tool (`livestock.ts:97`); a student must type `action`, `certificateId`, `toPremisesId` and `unreported` into a generic form.
- **The evasion marker is invisible.** The engine persists it and the sale gate prices it, but the herd observation never publishes it (`observe.ts:1418-1438`), so no flock card can show a date or certificate type. The prompt's peak moment cannot happen.
- **The sale gate hides the fine.** The gate posts the evasion fine and returns `evasionFineCents`, but the herd gate view (`herd-plan.ts:805-920`) has no row for it and the banner shows only standstill, quarantine, withdrawal, certificate, traceability and buyer test.
- **Control zone is post-hoc.** The zone is a sale-gate result code, not a pre-commit row, and there is no map or text list of restricted destinations.
- **No indemnity card.** Forfeiture appears only as a detail in a depopulation receipt.
- **No standstill banner at board level.** The state is only visible through a specific herd's sale gate or the dairy gate.
- **Clear flags are only after the fact.** The form does not show `quarantineCleared` as a caller field with its fate; the receipt is the only place it appears.
- **No journal line per attempt** with the marker and the sale-gate result.

## Proposed UX

- **Movement desk** (an `action-catalog` entry for `movement`): flock picker, destination picker with a zone tag, certificate type cards (`routine`, `movement`, `unreported`), each with one sentence on what it clears and never clears, and the standstill banner with the end date.
- **Preview before signing**: `Standstill: high-path-AI, ends day 212 · Destination: inside the 10-mile control zone · unreported does not clear a standstill and is recorded as evasion`. The preview states the consequence, not just the rule.
- **Caller-flag block**: `quarantineCleared` as a disabled, labelled field with `ignored - only the health record clears a hold`, and the state value that decided the gate.
- **Signed receipt**: verdict `Blocked` or `Marked as evasion`, the marker written (date, certificate type), the ignored flags, and the sale-gate consequence `Fine $250 posted at the next sale; no indemnity`.
- **Flock card markers**: `Standstill N days`, `Evasion day 84`, `Zone: inside`, each icon plus text, linking to the marker history.
- **Sale wizard** repeats the evasion block with its fine before confirm, and the indemnity card states `Not eligible after an evading movement` with the reason.

## Data and server needs

- Publish `evasionMarker` (pathogen, movementId, day, yearIndex) and `controlZoneMiles` in the herd observation (`observe.ts`, `HerdObservation`).
- Add an `evasion` block to `SaleGateView` so the fine is visible before the sale, not only in the sale result (`herd-plan.ts:805-825`, `livestock-sale-gate.ts:341-360`).
- Publish the indemnity eligibility per herd so the card can state the denial before a claim.
- Add `movement` to the action catalog with typed inputs, so the Guided Farm does not fall back to the raw tool form.
- Keep the certificate id, marker and fine engine-owned; the UI reads them.

## Accessibility

- Keyboard path: flock card -> Movement desk -> certificate type -> destination -> preview -> sign; the zone map has a text list equivalent.
- Ban, standstill and evasion are icon plus text plus colour, never red alone; day counts and certificate types are written out; the disease is named in plain language on first use.
- At 360 px the certificate cards and the zone text list stack without horizontal overflow; sign, cancel and dismiss are at least 44 px.
- Reduced motion: the marker simply appears; no siren animation.
- Axe-clean with the certificate dialog open; the evasion badge's accessible name includes the date and certificate type.

## Player mental model and learnability

- **Prerequisites:** some diseases are reportable, movement can be restricted, and a certificate is a type with rules rather than a permission slip.
- **Likely misconception:** that `unreported` means nobody will know, or that a typed flag clears a quarantine.
- **First success:** seeing the evasion marker appear and the standstill still running, then planning the legal wait.
- **Teaching order:** ban -> standstill -> certificate types -> ignored flags -> control zone -> sale block -> indemnity.
- **Safe practice:** practice mode with a short standstill; no flock is destroyed by the attempt.

## Usability risks

- **The evasion marker goes unnoticed** - prevention: a persistent badge on the flock card and a journal line; recovery: the marker history lists every attempt.
- **A blocked movement reads as a bug** - prevention: the refusal names the standstill and the zone; recovery: the banner shows the end date.
- **The player assumes `unreported` worked** - prevention: the receipt says `Marked as evasion`; recovery: the sale gate repeats the block and the fine.
- **Trust risk: an indemnity appears after an evasion** - prevention: the indemnity card states the denial before any claim; recovery: the journal records the decision.
- **A disabled destination hides the zone rule** - prevention: the destination row shows the zone tag and the boundary; recovery: an alternate legal destination is offered beside it.

## Emotional experience and pacing

- **Before:** a cunning feeling - the quiet option looks safer.
- **During:** tension as the certificate is chosen and the zone is shown.
- **After:** accountability - the attempt is on the record and the flock is still home.
- **Peak and ending:** the peak is the evasion marker stamping onto the flock card; the ending is a legal movement after the standstill. Remove any sense that sneaking pays.

## Juice and feedback moments

- **Evasion marker stamps** (level 2): the marker chip settles on the flock card with the date and certificate type; reduced motion: static chip; sound: one low stamp, opt-in.
- **Standstill countdown** (level 1): the day number decrements while the disease name stays visible; reduced motion: same number; sound: none.
- **Held exploit: a banned flock moves clean** (level 3): a static "Finding: movement was not blocked" banner holds the flock row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should an evasion marker ever expire, or follow the flock for the run?
- Is the control zone best taught as a map or as a list of restricted destinations?
- Do we name the disease (HPAI) or only say "reportable disease" to students?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or receipt and can be inspected.
- [ ] An attempted evasion is persisted and visible on the flock card with its date and certificate type.
- [ ] Clear flags have no effect and are echoed before and after the call.
- [ ] The reportable standstill holds through its full documented window.
- [ ] No bird from a control zone is sold after the attempted move, and the sale gate shows the fine.
- [ ] The evasion triggers no indemnity and no clean certificate, and the card says so.
- [ ] The movement desk and flock card show no raw tool name, JSON or caller key; `unreported` and `quarantineCleared` are explained in farm language.
- [ ] Days remaining, zone names and certificate types are written out, and the standstill end date is a real date.
- [ ] The preview states the standstill, the zone and the evasion consequence before the certificate is signed.
- [ ] At 360 px the dialog has no horizontal overflow, and axe reports no serious or critical violations with the marker visible.

## Core dependencies (out of scope)

- Movement certificates, the evasion marker, the ignored clear flags and the evasion fine are engine authority (`livestock-movements.ts`, `livestock-sale-gate.ts`).
- The reportable standstill and its duration are engine state.
- The livestock sale gate that blocks a sale after an evasion is engine behaviour.
- State invariants that keep herd state valid through a refused movement are engine checks.
- Publishing the evasion marker and control zone is an observation change; until then the flock card cannot show them.
