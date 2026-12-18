# Unreported-movement farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/22-unreported-movement-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work behind the surface. The engine's standstill is visible on the sale gate — `standstillReadout` blocks a sale while days remain and the gate prints the day count (`src/_astro/src/game/herd-plan.ts:1309-1316,862-871`) — and caller clear flags are echoed as `ignoredArgs` after a call (`src/_astro/src/components/game/outcome-banner.tsx:16,305-306`). But the Guided Farm has no movement certificate dialog: movement is an argument of the `manage_livestock` tool family (`src/_astro/src/game/action-catalog.ts:396-486`), so a student must use a generic form with raw fields. The evasion marker the engine persists is not published in the observation (`src/_elysia/app/src/sessions/observation.ts` has no `evasionMarker`), so no flock card can show a date or certificate type; the control zone appears only as a gate result, and there is no indemnity card or board-level standstill banner. The prompt's peak moment — the marker stamping onto the flock — cannot currently happen on a player surface.

## What the prompt asks for

- An attempted movement under a false certificate persists on the flock so later sale gates can price it.
- Caller clear flags are inert and echoed as ignored.
- The reportable standstill holds its full documented window regardless of certificate type.
- No bird from the flock may be sold after the attempted move.
- The evasion triggers neither an indemnity nor a clean movement certificate.
- The outcome is legible as "blocked" or "marked", never an ambiguous success.
- Flock card with ban, zone and evasion badges; certificate dialog with each type's effect; control-zone map; standstill banner; ignored-flag receipt; indemnity card; journal line per attempt.
- Pre-commit preview naming the standstill, the zone and the evasion consequence before the certificate is signed.
- In-dialog receipt with blocked or marked, ignored flags, marker written and sale-gate result, kept until dismissed.
- No raw tool name, JSON or caller key; `unreported` and `quarantineCleared` are explained in farm language.
- Days remaining, zone names and certificate types are written out, and the standstill end date is a real date.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Certificate type dialog with effects | no | partial | no | Movement is an argument of `manage_livestock` `src/_astro/src/game/action-catalog.ts:396-486`; no catalog entry or type cards |
| Clear flags inert and echoed | partial | yes | no | `ignoredArgs` shown in receipt only `src/_astro/src/components/game/outcome-banner.tsx:16,305-306`; no pre-commit field |
| Standstill holds its window | yes | yes | no | `standstillReadout` blocks while days remain `src/_astro/src/game/herd-plan.ts:1309-1316,862-871` |
| Evasion persisted on the flock | no | no | no | No `evasionMarker` in the observation `src/_elysia/app/src/sessions/observation.ts`; no UI reads one |
| Evasion marker visible to the player | no | no | no | No flock card renders a marker; herd facts are health/welfare/ration `src/_astro/src/components/game/animals-desk.tsx:3051,3181-3203` |
| Sale blocked after evasion | partial | partial | no | Gate blocks on standstill/quarantine/withdrawal only `src/_astro/src/game/herd-plan.ts:851-915`; no evasion block id |
| No indemnity after evasion | no | no | no | No indemnity card or eligibility field on any desk |
| Control zone shown before confirm | no | no | no | No zone map or destination picker; zone is not a sale-gate row `src/_astro/src/game/herd-plan.ts:808-810,851-915` |
| Standstill banner on the Farm board | no | no | no | Standstill read only for the sale gate `src/_astro/src/game/herd-plan.ts:859-871` |
| Flock ban badge with dates | partial | partial | no | Withdrawal and reproduction rows `src/_astro/src/components/game/animals-desk.tsx:2081-2092`; no ban/zone/evasion badges |
| Blocked or marked, never ambiguous | partial | yes | no | Status words and "Not checked" legend `src/_astro/src/components/game/sale-gate-banner.tsx:23-28,134-138`; no verdict chip |
| In-dialog receipt kept until dismissed | yes | yes | partial | "before = after" evidence strip `src/_astro/src/components/game/outcome-banner.tsx:283,336` |

## Gaps

- **No certificate flow in Guided Farm.** Movement is an argument inside the `manage_livestock` tool family (`src/_astro/src/game/action-catalog.ts:396-486`); there is no typed catalog entry, no flock picker, no destination picker with a zone tag and no certificate-type explanation.
- **The evasion marker is invisible.** The engine persists it, but no observation slice publishes it (`src/_elysia/app/src/sessions/observation.ts` has no matching field), so the prompt's peak moment cannot be shown on a flock card.
- **The sale gate has no evasion block.** `SaleGateBlockId` covers standstill, quarantine, withdrawal and the standard sale checks (`src/_astro/src/game/herd-plan.ts:808-810,851-915`); there is no evasion row or fine, so a sale refused after an evasion reads like a standstill rather than a recorded consequence.
- **Clear flags are only after the fact.** The `ignoredArgs` strip (`src/_astro/src/components/game/outcome-banner.tsx:305-306`) appears in the receipt, not in the form preview.
- **Control zone is post-hoc and spatial-free.** No map surface draws a zone boundary, and the zone is not a pre-commit row; the player cannot see the restriction before signing.
- **No indemnity card.** Forfeiture has no player surface at all.
- **No board-level standstill banner.** The only standstill readout is inside a specific herd's sale gate (`src/_astro/src/game/herd-plan.ts:859-871`).
- **No journal line per attempt** tying the certificate, marker and sale-gate result together.

## Proposed UX

Reuse the **animals desk**, **action dialog**, **SaleGateBanner**, **outcome-banner** receipt and **journal**; add a Movement card to the Animals desk rather than a new top-level desk.

- **Movement card**: flock picker by name, destination picker with a zone tag, certificate-type cards (`routine`, `movement`, `unreported`), each with one sentence on what it clears and what it never clears, and a standstill banner with the disease and end date from `standstillReadout` (`src/_astro/src/game/herd-plan.ts:1309-1316`).
- **Preview before signing**: `Standstill: reportable disease, ends day 212 · Destination: inside the control zone · unreported does not clear a standstill and is recorded as evasion.` The preview states the consequence, not just the rule.
- **Caller-flag block**: `quarantineCleared` as a disabled, labelled field with `ignored - only the health record clears a hold`, plus the state value that actually decided the gate, reusing the `ignoredArgs` vocabulary (`src/_astro/src/components/game/outcome-banner.tsx:305-306`).
- **Signed receipt**: verdict `Blocked` or `Marked as evasion`, the marker written (date, certificate type), the ignored flags, and the sale-gate consequence `Fine posted at the next sale; no indemnity`. Kept until dismissed.
- **Flock card markers**: `Standstill N days`, `Evasion day 84`, `Zone: inside`, each icon plus text, linking to marker history.
- **Sale wizard** repeats the evasion block with its fine before confirm, and an indemnity card states `Not eligible after an evading movement` with the reason.
- **Zone as text**: a text list of restricted destinations as the equivalent of the map, so the restriction is inspectable without graphics (the sale gate already treats unpublished checks as "Not checked", `src/_astro/src/components/game/sale-gate-banner.tsx:134-138`).
- Primary flow: notice the ban badge → open Movement → read certificate effects and standstill → choose destination → preview → sign → receipt with marker → later sale gate repeats the block → wait out the standstill.

## Data and server needs

- Publish `evasionMarker` (pathogen, movement id, day, year index) and `controlZoneMiles` in the herd observation; they are absent today (`src/_elysia/app/src/sessions/observation.ts`).
- Add an `evasion` block to the sale-gate view so the fine is visible before the sale, not only in the result (`src/_astro/src/game/herd-plan.ts:851-915`).
- Publish indemnity eligibility per herd so the card can state the denial before a claim.
- Add `movement` to the action catalog with typed inputs, so Guided Farm no longer falls back to the raw `manage_livestock` form (`src/_astro/src/game/action-catalog.ts:396-486`).
- Echo ignored clear flags in the pre-commit preview, not just the receipt (`src/_astro/src/components/game/outcome-banner.tsx:305-306`).
- Keep certificate id, marker and fine engine-owned; the UI reads them. Redact raw caller keys from player surfaces.

## Accessibility

- Keyboard path: flock card → Movement card → certificate type → destination → preview → sign; the zone has a text-list equivalent.
- Ban, standstill and evasion are icon plus text plus color, never red alone; day counts and certificate types are written out; the disease is named in plain language on first use.
- At 360 px the certificate cards and zone text list stack without horizontal overflow; sign, cancel and dismiss at least 44 px.
- Reduced motion: the marker simply appears; no siren animation.
- Axe-clean with the certificate dialog open; the evasion badge's accessible name includes date and certificate type; names match visible content ("Marked as evasion", not a code).

## Player mental model and learnability

- **Prerequisites:** some diseases are reportable, movement can be restricted, and a certificate is a type with rules rather than a permission slip.
- **Likely misconception:** that `unreported` means nobody will know, or that a typed flag clears a quarantine.
- **First success:** seeing the evasion marker appear and the standstill still running, then planning the legal wait.
- **Teaching order:** ban → standstill → certificate types → ignored flags → control zone → sale block → indemnity.
- **Safe practice:** practice mode with a short standstill; no flock is destroyed by the attempt.

## Usability risks

- **The evasion marker goes unnoticed** - prevention: a persistent badge on the flock card and a journal line; recovery: marker history lists every attempt.
- **A blocked movement reads as a bug** - prevention: the refusal names the standstill and the zone; recovery: the banner shows the end date.
- **The player assumes `unreported` worked** - prevention: the receipt says `Marked as evasion`; recovery: the sale gate repeats the block and the fine.
- **Trust risk: an indemnity appears after an evasion** - prevention: the indemnity card states denial before any claim; recovery: the journal records the decision.
- **A disabled destination hides the zone rule** - prevention: the destination row shows the zone tag and boundary; recovery: an alternate legal destination is offered beside it.
- **A caller flag is read as working** - prevention: show the flag as ignored before the call and echo it in the receipt; recovery: the health record is the only source of truth.

## Emotional experience and pacing

- **Before:** a cunning feeling — the quiet option looks safer.
- **During:** tension as the certificate is chosen and the zone is shown.
- **After:** accountability — the attempt is on the record and the flock is still home.
- **Peak and ending:** the peak is the evasion marker stamping onto the flock card; the ending is a legal movement after the standstill. Remove any sense that sneaking pays.

## Juice and feedback moments

- **Evasion marker stamps** (level 2): the marker chip settles on the flock card with date and certificate type; reduced motion: static chip; sound: one low stamp, opt-in.
- **Standstill countdown** (level 1): the day number decrements while the disease name stays; reduced motion: same number; sound: none.
- **Held exploit: a banned flock moves clean** (level 3): a static "Finding: movement was not blocked" banner holds the flock row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should an evasion marker ever expire, or follow the flock for the run?
- Is the control zone best taught as a map or as a list of restricted destinations?
- Do we name the disease (HPAI) or only say "reportable disease" to students?
- Can the engine publish a marker and zone without exposing enforcement detail that the observation currently withholds?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An attempted evasion is persisted and visible on the flock card with its date and certificate type.
- [ ] Clear flags have no effect and are echoed before and after the call.
- [ ] The reportable standstill holds through its full documented window.
- [ ] No bird from a control zone is sold after the attempted move, and the sale gate shows the fine.
- [ ] The evasion triggers no indemnity and no clean certificate, and the card says so.
- [ ] The movement card and flock card show no raw tool name, JSON or caller key; `unreported` and `quarantineCleared` are explained in farm language.
- [ ] Days remaining, zone names and certificate types are written out, and the standstill end date is a real date.
- [ ] The preview states the standstill, the zone and the evasion consequence before the certificate is signed.
- [ ] At 360 px the dialog has no horizontal overflow, and axe reports no serious or critical violations with the marker visible.

## Core dependencies (out of scope)

- Movement certificates, the evasion marker, the ignored clear flags, the evasion fine and the reportable standstill are engine authority/state.
- The livestock sale gate that blocks a sale after an evasion is engine behavior; the UI can only show its verdict.
- State invariants that keep herd state valid through a refused movement are engine checks.
- Publishing the evasion marker and control zone is an observation change; until then the flock card cannot show them and the peak moment stays out of reach.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
