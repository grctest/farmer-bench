# Skid loader - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-09-skid-loader.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the loader bay makes attachments a real mounted state and the Storage desk surfaces structure condition, storm damage, flood protection and risk flags with a repair action, while `configure_machine` genuinely validates capability and charges switch hours and travel. Since the previous report the dealer row now prints the loader's `construct` capability ("Works: construct"), and the structure detail states "Not published" instead of drawing absent storm, flood and prep values as zero; but there is still no construct job in Guided Farm, no job preview naming the required attachment, no structure resale or spoilage multiplier, raw enabling-tool and attachment ids still leak onto player surfaces, and the repair receipt is still generic.

## What the prompt asks for

- Acquire and run a loader for `construct` work that restores structures.
- Make attachment configuration real: bucket, blade or forks are states, not labels.
- Show the value: structure condition and resale restored, spoilage avoided.
- Distinguish repairing the loader from repairing a structure.
- Keep wear, fuel, service and resale visible on a modest machine.
- Guided Farm: a Structures card with condition bars and a "Repair" suggestion when a bin or shed drops, plus a Loader card in Holdings.
- Manual: construct work orders, attachment configuration, structure repair dialog, refuel, repair and auction.
- AI cockpit: attachment changes, construct jobs, structure condition before/after and the spoilage consequence.
- Deal before commitment: the construct-job preview shows hours, fuel, wear, materials and expected condition gain, with resale before and after; the repair dialog shows its materials-plus-labour quote against current condition.
- Receipt in the dialog: a finished repair ends on a stage pairing condition gained with the spoilage multiplier change and loader hours booked, with `Repair another structure`.
- Failure recovery: wrong attachment blocked with a one-click switch, missing materials with a purchase link, grounded site with a wait forecast, loader breakdown with repair/lay-up/contractor, storm damage over the cap explained, rejected job rolls back without restoring condition for free.
- Accessibility: condition bars with numbers, spoilage risk as text + icon, keyboard path from structure list to preview to confirm, explicit attachment names, reduced-motion static bars, 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy/lease the loader (0-day lead) | partial | partial | no | Dealer row with tier, new/used/lease, lead and capabilities (`shop-dialog.tsx:121-188`); the loader's `construct` capability now reads "Works: construct", but no attachment bundle is offered |
| Attachment configuration as state | partial | yes | no | Loader bay with Bucket/Blade/Forks slots, Mounted badge, per-attachment condition and a Mount action (`equipment-desk.tsx:2043-2177`); `configure_machine` validates capability and charges switch hours/travel (`machinery-configure.ts:153,719-766,830-850`) |
| Switch cost quoted before confirming | partial | partial | no | The bay says the configure action quotes switch hours and travel (`equipment-desk.tsx:2098-2103`); the 0.5 h figure is not on the card |
| Structures card with condition bars and Repair suggestion | partial | partial | no | Structure list with capacity gauge, condition %, prep freshness, storm damage, flood protection and risk flags (`storage-desk.tsx:655-735`); repair action only when the tool is available (`:611-625,445-449`) |
| Structure resale and spoilage multiplier shown | no | no | no | `StorageStructureView` publishes condition, capacity, storm damage, flood protection, prep freshness and enabling tool - no resale or spoilage multiplier (`protocol.ts:1531-1548`) |
| Construct job preview: attachment, hours, fuel, wear, materials, condition gain | no | partial | no | No construct entry in the guided catalog; `construct` is a work-order operation (`registry-work-orders.ts:840-906`) reachable only through the Manual `start_work_order` specialist form; the action dialog previews generically (`action-dialog.tsx:483-560`) |
| Repair loader vs repair structure are clearly different | partial | partial | no | Loader repair lives in Equipment (`equipment-desk.tsx:1750-1783`), structure repair in Storage (`storage-desk.tsx:445-449`); no cross-link and both read as "Repair" |
| Blocked job explains why and offers a next step | partial | partial | no | Engine blocks wrong attachment, materials and site conditions (`machine-capability.ts:382-510`); the generic error path shows server field errors (`action-dialog.tsx:200-214`) but no "Switch to forks" or purchase link in context |
| Auction preview with net cash and NAV | partial | partial | no | Resale/book value in the loader dossier (`equipment-desk.tsx:1426-1484`); auction check lists dependants only (`:1990-2031`) |
| State persists across save and year boundary | yes | yes | yes | Machines and structures are persisted session state (`observation.ts:5501-5503`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No construct job in Guided Farm: `action-catalog.ts` has no construct entry (`:157-223`), so `start_work_order operation=construct` is a Manual-only specialist form (`registry-work-orders.ts:840-906`).
- No job preview naming the required attachment; the loader bay's slots are the hardcoded words Bucket/Blade/Forks (`equipment-desk.tsx:2063-2067`), not job-fit names like "Forks - for structure repair".
- Attachment identity leaks as raw ids: the loader id (`equipment-desk.tsx:2078`), the mounted id (`:2093-2096`) and the attachment id in mono (`:2133`) are shown instead of friendly names.
- Structure resale is not published (`protocol.ts:1531-1548`), so "resale restored" cannot be shown before or after.
- No spoilage multiplier: the structure carries only boolean risk flags (`protocol.ts:1539-1543`), while the lot carries `storageLossPct`, wet hours and mycotoxin risk (`:1550-1592`); the "each failed structure adds 0.25 spoilage" claim has no surface.
- Raw enabling-tool names are printed on the structure detail and in alerts (`storage-desk.tsx:443,793`) - a direct violation of the no-raw-tool-name rule.
- The repair receipt is generic (`action-dialog.tsx:1043-1131`); it never pairs condition gained with spoilage change and loader hours.
- No cross-link between the two repair dialogs, so the loader/structure confusion is only prevented by desk location (`equipment-desk.tsx:1750-1783`; `storage-desk.tsx:374-547`).
- The loader's rated load and suitable construct tasks (`equipment.json:431-432`; engine use in `machine-capability.ts:441-510`) are never shown.
- Auction remains blind to hammer, commission, transport and net (`equipment-desk.tsx:1990-2031`).
- (fixed in part) The shop card now names the loader's `construct` capability (`shop-dialog.tsx:175-179`).
- (new) A blocked Repair explains itself only through a `title` tooltip (`storage-desk.tsx:508-509`), not as visible row text, so touch and keyboard players get no reason.

## Proposed UX

- **Structures card** in Holdings: bin, shed and silo rows with a condition bar and number, resale value, spoilage multiplier, and a `Repair` suggestion when condition drops. A failing bin leads with its grain risk in plain words.
- **Construct job wizard**: pick the structure -> pick the job (repair, grade, clean) -> attachment fit row with a one-click `Switch to forks` and the 0.5 h cost shown -> preview (hours, fuel, wear, materials, expected condition gain, resale before/after, spoilage before/after) -> confirm -> receipt.
- **Attachment picker** named by job fit ("Forks - for structure repair", "Bucket - for material moving", "Blade - for grading") with the current attachment chip beside it, and the construct preview's required-attachment row updating to match.
- **Structure repair dialog**: damage breakdown with the storm cap, materials, labour, loader hours, resulting condition, resale and spoilage multiplier - the quote against the structure's current condition.
- **Loader card**: condition, hours, 70 L tank, fuel, service countdown, mounted attachment chip, rated load and supported tasks.
- **Two clearly different verbs and cards**: `Repair loader` in Equipment and `Repair structure` in Storage, each naming its cost and linking to the other.
- **Repair receipt**: condition gained, spoilage multiplier change, loader hours booked, materials spent, with `Repair another structure`.
- **Auction card**: hammer, commission, transport, lien and net before listing.
- Primary flow: amber bin -> Structures card -> Repair -> attachment fit -> preview -> confirm -> receipt -> next structure or service the loader.

## Data and server needs

- Project structure resale value and spoilage multiplier into `StorageStructureView` (`protocol.ts:1531-1548`), so before/after numbers are engine values, not UI guesses.
- Project a typed construct preview: required attachment, hours, fuel, wear, materials, expected condition gain, resale and spoilage before/after.
- Publish attachment job-fit labels and switch hours/travel on the loader card, and require the attachment capability in the preview (`machinery-configure.ts:153,719-766`).
- Return blocked reasons as structured data (wrong attachment with the suggested one, missing materials with quantity, grounded site with a wait forecast) so the dialog can offer the next step.
- Replace the raw enabling tool on the structure detail and alerts with a player verb and a button (`storage-desk.tsx:443,793`).
- Project the loader's rated load and suitable construct tasks from the catalog.
- Project the dealer auction quote (hammer, commission, transport, lien, net) into the listing preview.
- No new route: structures, machines and infrastructure already flow through the session context; keep seed redaction in `observation.ts`.

## Accessibility

- The structure list is a table of row buttons; Enter opens the detail, Tab reaches attachment, materials and Confirm, and Escape returns from either repair dialog to the structure list with focus on the row.
- Condition bars expose their numeric percentage as text, and spoilage risk is text + icon, never colour alone.
- At 360 px the structure cards stack with no horizontal overflow; 44 px targets on Repair and the attachment picker.
- Attachment names are explicit words, not ids; reduced motion keeps bars static (`global.css:216-236`).
- Axe-clean for serious/critical violations in both repair dialogs.
- Keyboard users can switch attachments from inside a blocked preview without losing the staged job.

## Player mental model and learnability

- **Prerequisites:** the student knows structures (bin, shed, silo) have condition and that poor condition risks the grain stored in them.
- **Likely misconception:** repairing the loader fixes the building. The loader is the tool; the structure repair spends materials and restores the structure's condition and resale, so the two dialogs must look clearly different.
- **First success:** switch to forks, repair one amber bin, and watch its condition bar and spoilage multiplier improve.
- **Teaching order:** structure condition and spoilage risk, attachment for the job, construct job preview, structure repair versus loader repair, then maintenance planning.
- **Safe practice:** a rejected job rolls back without restoring condition for free, and the swap to the right attachment is one click.

## Usability risks

- **Confusing loader repair with structure repair** - prevention: separate cards, icons and verbs ("Repair loader" vs "Repair structure"), each naming its cost; recovery: each dialog links to the other.
- **Running a construct job with the wrong attachment** - prevention: the mismatch is blocked with "Switch to forks"; recovery: the one-click switch is inside the refusal.
- **Ignoring the spoilage multiplier on a failing bin** - prevention: the structure card shows condition, resale and spoilage together in plain words; recovery: the bin card prioritises repair.
- **Expecting storm-damage repair to restore everything** - prevention: the damage breakdown shows the storm cap; recovery: the dialog explains what can and cannot be restored.
- **A missing condition or resale value reading as zero** - prevention: unpublished figures say "not published" and a bar with no data is hatched, not empty; recovery: the structure record says where the value comes from. *(storm, flood and prep already do this; condition and resale do not.)*
- **A repair button greyed out with no visible cause** - prevention: a blocked Repair names the cause in the row ("missing 12 boards - buy materials", "site frozen"); recovery: the dialog links to the purchase or the wait forecast. *(current code uses a title tooltip only.)*

## Emotional experience and pacing

- **Before:** quiet concern as a condition bar turns amber.
- **During:** hands-on satisfaction from matching attachment to job.
- **After:** relief that grain risk fell and the farm is a little more solid.
- **Peak and ending:** the condition bar rising on a repaired bin is the peak; the spoilage-risk drop is the ending. Remove the panic of an unexplained grain loss.

## Juice and feedback moments

- **Structure repaired** (level 2): the condition bar rises and the spoilage multiplier ticks down to its settled value; reduced motion: final values; sound: wrench clank, opt-in.
- **Attachment switch** (level 1): the attachment chip swaps with the 0.5 h cost shown; reduced motion: chip updates; sound: none.
- **Spoilage warning** (level 1): an amber grain icon on the structure card using `fb-pulse-dot`; reduced motion: static icon; sound: none.
- **Auction preview** (level 1): hammer, commission, transport and net settle in order; reduced motion: same order, no motion; sound: none.

## Open questions

- Is a 0.25 spoilage penalty per failed structure legible as a real cost, or does it need a dollar example on the card?
- Which attachment gets used first most often, and can the game default to it safely?
- Does the player understand that structure resale recovers after repair, or does it need a before/after number?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Attachment state is required and visible.
- [ ] Structure condition, resale and spoilage consequences update visibly after repair.
- [ ] Repairing the loader and repairing a structure are clearly different actions.
- [ ] Grounded or under-resourced jobs are blocked with a next step.
- [ ] Auction preview shows net cash and NAV.
- [ ] No raw tool name, JSON or machine id appears; attachments are named by job fit and the structure is a labelled card.
- [ ] The job preview shows hours, fuel, materials and expected condition gain before confirming, with estimates labelled.
- [ ] A missing condition or resale value is stated as not published, never drawn as zero.
- [ ] A blocked Repair shows its reason in the row, and the repair ends in a receipt pairing condition gained with spoilage change.
- [ ] At 360 px the structure cards have no horizontal overflow and axe is clean in both repair dialogs.

## Core dependencies (out of scope)

- Structure condition, storm-damage cap, spoilage contributions and resale are server-side.
- Construct work-order binding and attachment effects are engine mechanics (`registry-work-orders.ts:840-906`; `machine-capability.ts:382-510`).
- Auction settlement and lien rules are core.
- The loader's zero-day lead and used condition are catalog facts (`equipment.json:412-439`).
