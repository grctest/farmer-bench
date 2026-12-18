# Grain-bin dust fire - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/51-grain-bin-dust-fire-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported — and the strongest finding of this re-audit is a wiring gap, not a missing model. The server publishes a `binDustRisk` row per lot with `riskIndex` and an `advisory` flag in `InfrastructureDeskView` (`src/_elysia/app/src/protocol.ts:2327-2331`) and forwards it in the observation (`src/_elysia/app/src/sessions/observation.ts:2562`), but **no file in `src/_astro/src` reads `binDustRisk`**. The client does show adjacent facts: lot passports carry moisture, wet-holding hours, mycotoxin index and silo-heating flags (`src/_astro/src/game/lot-quality.ts:151-168`, `:316-321`, `:498-544`; `src/_astro/src/components/game/storage-desk.tsx:167-226`), the Crop desk's bin strip shows lot ids, product, moisture, holding-window exceedance and silo heating (`src/_astro/src/components/game/crop-desk.tsx:2193-2223`), and the Manual storage form offers `enter_bin`, `assign_bin_observer`, `aerate` and `bin_prep_status` as action options (`src/_astro/src/game/action-fields.ts:185-198`). There is no dust-fire gauge, five-gate entry checklist, entry dialog, aeration projection or in-dialog ticket.

## What the prompt asks for

- A bin card with moisture, grain temperature, ambient RH, dust-fire index against its 60 line, mycotoxin index, wet-holding hours and spoilage bushels, all with units and probe timestamps.
- Entry as a checklist: oxygen, crusted grain, fall harness, standby observer and worker certification, each pass / fail / assumed with a plain reason.
- An assumed oxygen value visibly distinct from a measured reading — never rendered "safe".
- Prevention rewarded: aeration and drying lower the index, with cost and a projected index shown before spending.
- Worst case priced before the door opens: 10% of lot value, 2% of bushels and a `smoke_damaged` regrade.
- A Review step where Confirm stays disabled until every fail is cleared or explicitly acknowledged.
- An in-dialog entry ticket or refusal stage with gate results, settled index, bushels, grade and value, plus history.
- Pickers for bins, lots, observers and PPE with human labels, never ids.
- An oilseed threshold when published, or "not available for this lot" when not.
- Accessibility: gates as list semantics, units and tabular figures, stale-probe copy, 360 px stacking, 44 px buttons, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dust-fire index with 60 line | no | no | no | Published as `binDustRisk.riskIndex` but never consumed by the client (`protocol.ts:2327-2331`; `observation.ts:2562`) |
| Moisture / wet hours / mycotoxin on a bin card | partial | partial | partial | Lot facts carry moisture, wet hours and mycotoxin index (`lot-quality.ts:151-168`, `:316-321`; `storage-desk.tsx:167-226`) |
| Grain temperature + ambient RH | partial | partial | partial | Storage hints include temperature/humidity gates (`storage-desk.tsx:295-321`) |
| Probe timestamp / stale marker | no | no | no | No timestamp or stale flag on lot facts (`storage-desk.tsx:201-212`) |
| Five entry gates with pass/fail/assumed | no | partial | no | Engine enforces gates; client offers action options only (`action-fields.ts:185-198`) |
| Assumed oxygen distinct from measured | no | no | no | No oxygen row on any player surface; pond `oxygenPct` is unrelated (`animals-desk.tsx:1518-1526`) |
| Standby observer picker | no | partial | no | `assign_bin_observer` option exists in the storage form (`action-fields.ts:188`) |
| Aeration projection / cost | no | partial | no | `aerate` option exists; no projected index or fan-hours field (`action-fields.ts:193`, `:751-764`) |
| Drying batch preview | partial | partial | no | Dry-grain chore fixes `manage_storage.action = dry_batch` with no capacity/fuel preview (`action-catalog.ts:833-840`) |
| High-risk entry loss preview | no | no | no | No pre-entry loss or regrade numbers on the client |
| In-dialog ticket / refusal stage | no | partial | no | Generic receipt stage only (`action-dialog.tsx:1043-1082`) |
| Entry history with trim notice | no | no | no | No entry history surface |
| Oilseed threshold or unavailable state | no | no | no | Mycotoxin index is shown; no oilseed threshold row (`lot-quality.ts:316-321`) |
| Bin/lot/PPE pickers with labels | no | partial | no | Storage list prints raw lot ids (`storage-desk.tsx:190`) |
| Empty state | partial | no | no | "No grain lots are in storage." (`storage-desk.tsx:173-175`) |

## Gaps

- **The published index is orphaned.** `binDustRisk` reaches the wire but no component imports it, so the 60-line gauge the entire prompt rests on does not exist (`protocol.ts:2327-2331`; `observation.ts:2562`).
- **No gate checklist.** The confined-space decision is engine-owned and the actions are offered, but no surface shows oxygen, crust, harness, observer and certification with reasons.
- **No assumed-oxygen distinction.** Nothing renders an assumed fresh-air default; the only `oxygenPct` in the client belongs to fish ponds (`animals-desk.tsx:1518-1526`).
- **No entry deal or acknowledgement.** High-risk entry consequences and the Confirm gate are absent from the generic dialog (`action-dialog.tsx:115`, `:476-506`, `:827-836`).
- **No projection.** Aeration and drying have action options but no fan-hours, equilibrium target, cost or projected index in the Review block (`action-fields.ts:185-198`, `:751-764`).
- **No smoke-damage trace at sale.** The sale preview reconciles settlement lines but has no grade/regrade line tied to an entry (`action-dialog.tsx:1136-1137`; `settlement-preview.ts:416`).
- **Raw ids and no history.** The lot passport and bin strip print `lotId` and `structureId` in monospace (`storage-desk.tsx:190`; `crop-desk.tsx:2210-2213`).
- **AI trace has no bin domain.** `manage_storage` groups under `market`, so entry calls and denials are not filterable as a safety domain (`decision-trace.ts:84`).

## Proposed UX

- **Bin card on the Crop desk**, replacing the current bare bin strip (`crop-desk.tsx:2193-2223`). Wire the already-published `binDustRisk.riskIndex` into a 0-100 gauge with the 60 line marked, labelled advisory with a probe timestamp and a "stale" marker. Alongside it show moisture, grain temperature, ambient RH, mycotoxin index, wet-holding hours and spoilage bushels with units; an oilseed lot without a threshold reads "not available for this lot".
- **Bin safety panel.** Five gate rows — oxygen reading, crusted grain, fall harness, standby observer, worker certification — each pass / fail / assumed with an icon and sentence. An assumed oxygen row says "no probe reading on record - assuming fresh air", never "safe". Keep player claims out: the panel renders only recorded checks and the bin's own state.
- **Enter-bin dialog through the action dialog.** Reuse the **action dialog** as one shell: bin and lot pickers with name/crop/bushels, a worker picker grouped free/busy, PPE multi-select from stock and a short labelled why (inspection, sampling, cleaning). **Review** shows the index against 60, every gate row and the worst case (bushels, value, regrade) in one block; Confirm stays disabled until fails are cleared or explicitly acknowledged (`action-dialog.tsx:115`, `:476-506`, `:827-836`).
- **Entry ticket / refusal stage.** An allowed entry ends on a ticket inside the dialog with seal, bin, who entered, gate results, settled index and bushel/grade/value deltas, with "Enter another bin" and "Done". A refusal stays as a stage naming the failed gate and its enabling action (`action-dialog.tsx:1043-1082`).
- **Aeration and drying cards.** Fan hours, target moisture, equilibrium target, air temperature/humidity, hours, cost and a projected index tagged estimate; the settled index posts after the pass. Reuse the dry-grain chore as the entry point (`action-catalog.ts:833-840`) but stage the deal in the dialog.
- **History and sale.** Keep the last 40 entry records with an "older records trimmed" notice; carry the grade and applied loss onto the lot card and reconcile grade, dockage and price in one sale ticket (`storage-desk.tsx:167-226`).
- **Guided suggestion.** The first time a bin crosses the index line, show a **suggestion** card teaching cooling before offering entry (`suggestions.ts:205-216` already flags holding/heating lots).
- **Empty state.** Existing no-lots copy already works (`storage-desk.tsx:173-175`).

## Data and server needs

- Wire `InfrastructureDeskView.binDustRisk` (`lotId`, `riskIndex`, `advisory`) into the client projection and desk slice; it is published and forwarded but unused (`protocol.ts:2327-2331`; `observation.ts:2562`).
- A gate readout per bin: oxygen reading and source (measured vs assumed), crust, harness, observer and certification, each with pass/fail/assumed and a reason.
- Probe timestamps with a stale flag for temperature, moisture and oxygen.
- An aeration projection: equilibrium target, hours, cost and projected index tagged estimate; a drying batch preview with capacity, fuel, hours and moisture in/out.
- Entry ticket and entry history rows with a trim limit.
- Oilseed threshold when published, else an explicit unavailable state.
- Redaction/privacy: worker identities stay behind the crew panel; show name, role and availability, not raw ids (`storage-desk.tsx:190`).

## Accessibility

- Keyboard path: bin card → safety panel → entry dialog → Review → Confirm, with focus returning to the bin card; shared dialog traps focus and handles Escape before commitment (`action-dialog.tsx:264-285`).
- Five gates announced as a list of state + reason, not coloured dots; assumed-oxygen row distinguishable without colour.
- All quantities unit-labelled with tabular figures; index, moisture and bushels readable at a glance and copyable as text.
- Reduced motion: index gauge snaps to its value and the amber pulse becomes a static border.
- Plain 8th-grade copy; mycotoxin, dust-fire index and wet-holding hours get one-time tooltips.
- At 360 px the two-column gate/worst-case preview stacks to one column with no horizontal overflow; Confirm/Cancel at least 44 px; axe serious/critical clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** grain keeps better cool and dry; a bin is a confined space.
- **Likely misconception:** "If the door opens and it smells like grain, I can go in." The dialog separates the grain-risk index from the entry gates — a low index does not clear entry.
- **First success:** running aeration and watching the index fall below the 60 line while the wet-hours counter stops.
- **Teaching order:** read bin → aerate → watch index → wet holding → entry gates → refusal → high-risk cost → grade at sale.
- **Safe practice:** practice mode with a low-value lot, a guided safe inspection and a denial walkthrough clearing each gate.

## Usability risks

- **Index read as permission to enter** - prevention: two labelled blocks — grain-risk index vs entry gates; recovery: denial lists each gate with reason.
- **Denied entry looks like a bug** - prevention: every gate names the missing item and enabling action; recovery: links to observer, harness or aeration.
- **Trust risk: index looks exact** - prevention: label it advisory with probe timestamp and stale copy; recovery: bin history shows how it moved.
- **Smoke damage surprises at sale** - prevention: keep grade and applied loss on the lot card; recovery: sale ticket reconciles grade, dockage and price.
- **Aeration projection read as settled** - prevention: estimate tag and distinct style; recovery: card posts settled index after the pass.
- **Entry button looks safe because enabled** - prevention: above threshold it reads "Enter - high risk" with the loss line on the button; recovery: worst-case preview and acknowledgement.
- **Gate disabled with no visible reason** - prevention: each failed row names the enabling action; recovery: a refusal stage stays open until dismissed.

## Emotional experience and pacing

- **Before:** responsible, a little apprehensive — the bin is warm.
- **During:** focused and careful; the gate checklist feels like a pre-flight check, not a slot machine.
- **After:** relief when the index falls or entry is clean; weight, not shock, when grain is lost.
- **Peak and ending:** aeration settling the index below the line; the sale ticket showing the grade. Remove jump-scares, gore and any punishment for doing the safe thing.

## Juice and feedback moments

- **Index falls after aeration** (level 2): gauge eases down through the 60 line and card shifts to neutral; reduced motion: final value with a short highlight; sound: low fan hum, opt-in.
- **Entry gates close one by one** (level 1): each row stamps check or reason in sequence; reduced motion: all rows at once; sound: none.
- **Smoke-damage regrade** (level 3): lot ticket flips to `smoke_damaged` while bushels and value count down; reduced motion: static ticket; sound: one muted low note, opt-in, never a boom.

## Open questions

- Is a 0-100 index with a 60 line clearer than Low/Watch/High bands with the number one layer down?
- How early should wet-holding hours warn relative to the index crossing?
- Does a smoke-damaged lot need a salvage or insurance path to stay fair for one risky choice?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Bin card shows moisture, temperature, RH, index with 60 line, wet hours and spoilage with units.
- [ ] Entry dialog lists every gate with pass/fail/assumed and a plain reason; assumed oxygen is distinct.
- [ ] A player-supplied oxygen/harness/observer/"not crusted" claim is never shown as accepted.
- [ ] Index readout is labelled advisory with probe timestamp; a stale reading says so.
- [ ] Aeration and drying preview cost and projected index; settled index posts afterwards.
- [ ] High-risk entry previews 10% value, 2% bushel loss and regrade; ticket reconciles after.
- [ ] Denied entries stay in the journal with the enabling action.
- [ ] Oilseed threshold shown when published, else "not available for this lot".
- [ ] Bins, lots, observers and PPE are pickers with human labels; numbers bounded and unit-labelled.
- [ ] Entry dialog is one shell with Review and in-dialog ticket/refusal, Confirm impossible without acknowledgement.
- [ ] At 360 px the dialog has no overflow, gate rows are 44 px targets, axe serious/critical clean.
- [ ] A test names the assumed-oxygen case and asserts it never renders as "safe".

## Core dependencies (out of scope)

- Dust-fire index curve, loss threshold/share and mycotoxin moisture-temperature curve are engine calibration; the UI displays them and never recomputes them.
- The confined-space gate decision (oxygen, crust, harness, observer, certification) is engine authority; the UI renders the decision and its reasons.
- A seeded Night dust-fire event is an engine prerequisite; the UI must not stage a fire animation the simulation cannot produce.
- Lot value, regrade and bushel settlement at sale are engine authority.
- Publishing gate results, probe sources/timestamps and an oilseed threshold is engine/observation work — the index itself is already published and simply needs to be consumed.
