# Flood machinery emergency - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/48-flood-machinery-emergency-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine already opens flood incidents, exposes assets and settles cold-store damage, but the dashboard has no Yard desk, no Emergency tab, no incident board and no flood watch; the only flood word in the client is an insurance-coverage label.

## What the prompt asks for

- A flood watch card showing the extreme that produced the flood, the water level and the assets in its path.
- An incident board with severity, nights open, affected assets and a progression arrow that says "will worsen tonight".
- An asset list of machines and cold stores with flood exposure, current damage and protection state, splitting produce value from building damage.
- A response planner with cost, hands, hours, expected protection and its duration for moving a machine or sandbagging a store.
- A night preview of water level, per-asset expected damage and remaining protection before the night resolves.
- A damage receipt per asset: water level, damage factor, protection factor, value lost and NAV delta.
- Warnings for an unmitigated night, an unprotected cold store and a machine with no route out.
- A season-recap emergency panel comparing mitigation spend with damage avoided.
- An empty state that points at low-lying yards and cold stores as the things to watch.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flood watch card attributed to the extreme | no | no | partial | No flood surface in `office-dialog.tsx:53-189`; the incident notice can only appear as a generic log line in `AIScreen.tsx:343-345` |
| Incident board with severity and progression | no | no | partial | Incidents exist only as engine state (`emergency-response.ts:305-322`); `TurnContext` has no incidents slice (`protocol.ts:1195-1212`) |
| Asset list with flood exposure | no | no | no | `MachineView` publishes no `floodSafe` (`observation.ts:885-978`); cold-store and flood-protected flags survive only as generic capped record fields (`records.ts:125,149-165`) |
| Response planner (move, sandbag, pump) | no | partial | no | `open_incident`/`respond_to_incident` exist as tools (`emergency-response.ts:28,52`) but have no `action-catalog.ts` entry |
| Protect assets directly | no | partial | no | `protect_flood_assets` tool (`infrastructure.ts:818-905`) is reachable only through the Manual tool browser |
| Night preview before resolving | no | no | no | No preview projection; the Night settlement is engine-only (`events.ts:1107-1223`) |
| Damage receipt and NAV delta | no | no | partial | Generic alerts and the ledger are the only trace; no per-asset receipt |
| Cold-store produce value vs building | no | no | no | `applyFloodAssetExposure` separates cold-store damage (`infrastructure-assets.ts:1824-1860`), but nothing projects it |
| Season recap mitigation comparison | no | no | no | The recap is money/score/decisions only (`season-recap.ts:19-40`) |
| Empty state for a quiet yard | no | no | no | No flood component exists to hold one |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- There is no Yard desk or Emergency tab at all; the office tabs are Fields, Crops, Land, Animals, Dairy, Perennials, Equipment, People, Money, Market, Processing, Water & Energy, Pests, Info, Settlement, Contractors, Storage, Manure, Neighbours, Integrity, Certification, Programs, History, Records (`office-dialog.tsx:53-189`).
- A flood incident can open in the engine (`events.ts:1107-1223`) and the player may never see it as an incident: it degrades into an alert line or a ledger charge.
- Machines expose no flood-safe state, so a moved machine is indistinguishable from one still in the low shed (`observation.ts:885-978`).
- Structures expose `coldStore` and `floodProtectedThroughDay` in engine state (`infrastructure-assets.ts:82,91,207`), but the client sees them only if they survive the 14-field record cap (`records.ts:125`).
- Protection duration is invisible: a sandbag that covers one night reads the same as one that covers the incident.
- There is no before/after preview of a night, so the player cannot weigh moving the tractor against sandbagging the cold store.
- The day recap reports only cash, inbox, alerts and deadlines (`feedback.ts:76-113`; `day-recap-dialog.tsx:23-58`), so a flooded baler has no narrative moment.
- The season recap has no emergency panel, so mitigation spend and avoided damage are never compared (`season-recap.ts:19-40`).
- The power panel covers outage risk (`power-panel.tsx:112-284`) but not water in the yard, which is the storm's other half.

## Proposed UX

- **Flood watch card** at the top of a Yard & Emergency tab, and as a pinned banner in Guided Farm when a flood extreme is forecast: `Flood watch · 38 mm in 12 h · water 0.4 m and rising`, the return period when published, and a plain sentence: "Low yard and cold store are in the path."
- **Incident board**: one card per open incident with a severity gauge, `night 2 of 3`, the assets in the path as chips, and a progression arrow labelled `worsens tonight` when unmitigated. Clicking a card opens its detail, not a modal pile.
- **Asset list** under the incident: machines with a `flood-safe / exposed / damaged` chip and their resale value; the cold store split into `Building $X` and `Produce $Y` lines, with protection state and its remaining duration.
- **Response planner** as a small table: action, asset, cost, hands, hours, `Protection: 60% tonight only` or `until day 214`, and an `Estimate` tag on anything the engine has not settled. Rows sort by protection per dollar, not by tool name.
- **Night preview** drawer: water level forecast with uncertainty, each unprotected asset's expected damage, each protected asset's remaining protection, and one `Resolve night` verb. The button is disabled with a reason until the phase allows it.
- **Damage receipt** per asset after the night: water level, damage factor, protection factor, value lost, NAV delta, and a `what this means` line. Receipts land in the journal grouped under the incident.
- **Warnings** as calm alert chips: `Cold store unprotected`, `No route out for the combine`, `Night 2 unmitigated`.
- **Season recap emergency panel**: mitigation spend, damage avoided or taken, and one sentence on the best and worst call.

Primary flow: watch banner -> Yard & Emergency -> incident card -> asset list -> pick a response -> preview the night -> confirm -> resolve -> receipt -> journal.

## Data and server needs

- A typed `TurnContext.incidents` projection: id, kind, severity, opened day, status, assets, actions played, deadline and loss per day, from `IncidentState` (`emergency-response.ts:305-322`).
- Per-asset exposure: machine `floodSafe`, structure `coldStore`, `floodProtectedThroughDay`, produce value and building value, settled damage (`infrastructure-assets.ts:82,91,207,1752-1958`).
- A night-preview projection returning water level, expected damage per asset, remaining protection and the NAV delta, so the preview is engine truth rather than a client guess.
- `protect_flood_assets` and `respond_to_incident` need `action-catalog.ts` entries with target and property keys, not just registry aliases (`registry.ts:542`).
- Recap rows for mitigation spend and damage avoided, fed from the incident records and the ledger (`season-recap.ts:42-51`).
- If the engine does not publish a return period or water level, the card must carry an explicit unavailable line instead of a plausible number.

## Accessibility

- Keyboard path: watch banner -> tab -> incident card -> asset row -> response -> preview -> confirm, with focus returning to the asset row.
- Severity and exposure are number + word + icon, never colour alone; the water gauge is a labelled meter with its value in text.
- Money uses the farm currency with tabular figures; water uses one unit (mm or m) consistently; protection is a percentage with its duration in words.
- Reduced motion: the water gauge is static per night and the incident board never flashes; no siren loop.
- The night preview is a text table first, so a screen reader gets the same decision the visual player does.

## Player mental model and learnability

- **Prerequisites:** floods damage property, machines can be moved, and sandbags protect openings rather than the whole building.
- **Likely misconception:** "One response protects everything for the whole flood" - the planner shows protection per asset and its duration, and the night preview shows what remains exposed.
- **First success:** saving the cold store through one night while accepting a cheaper machine loss.
- **Teaching order:** watch -> incident -> asset exposure -> response -> night progression -> receipt -> recap.
- **Safe practice:** practice mode, a shallow first flood, and responses previewed before the night resolves.

## Usability risks

- **The cold store's produce value hides behind building damage** - prevention: the asset card shows two lines; recovery: the receipt itemizes both.
- **One night's protection is assumed to last the incident** - prevention: duration on every protection row and subtraction in the preview; recovery: the incident board shows each night's protection state.
- **The player is punished before they can act** - prevention: the watch banner warns before the incident opens; recovery: the night preview is mandatory before resolving.
- **Damage factors look exact** - prevention: label them engine factors with the water level they used and mark unpublished return periods; recovery: the receipt repeats the inputs.

## Emotional experience and pacing

- **Before:** tense, focused alertness as the water rises.
- **During:** fast, consequential choices with visible trade-offs between assets.
- **After:** relief for what was saved and an honest accounting for what was not.
- **Peak and ending:** the peak is the night resolving on the cold store; the ending is the receipt and recap. Remove cheap panic - no siren loop, no red flashing, no auto-response.

## Juice and feedback moments

- **Flood watch opens** (level 1): the water gauge shows its level and the at-risk assets dim into the path; reduced motion: static gauge; sound: none.
- **Night resolves** (level 2): the gauge settles at the new level and each asset stamps protected or damaged; reduced motion: stamps only; sound: a low water rumble, opt-in.
- **Cold store saved** (level 3, milestone): the protection stamp lands and the produce value line holds steady; reduced motion: final stamp; sound: one relieved note, opt-in.

## Open questions

- Should the night resolve automatically at a fixed hour, or wait for the player's `Resolve night` verb?
- Is a percentage protection factor clearer than "sandbags stop most of it tonight"?
- How much of the asset list should be visible before an incident opens?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A flood extreme opens a visible incident attributed to the weather that caused it.
- [ ] Machines and cold stores are listed with exposure before any response.
- [ ] Moving a machine and protecting a store both mutate state and state their limits and duration.
- [ ] The night preview shows expected progression before the night resolves.
- [ ] Damage and protection are itemized per asset and reflected in NAV.
- [ ] Any water level, return period or factor the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- Flood extremes, incident opening, playbooks, nightly progression and damage settlement are engine systems (`emergency-response.ts`, `events.ts`); the UI displays their state.
- Cold-store damage and protection factors and compound loss are engine authority (`infrastructure-assets.ts:1752-1958`).
- Asset values and NAV settlement remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Not supported - status: triage.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** area wave work only - regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. The partial plan still lists this report among the open items.
- **Still open:**
  - There is no Yard desk or Emergency tab at all; the office tabs are Fields, Crops, Land, Animals, Dairy, Perennials, Equipment, People, Money, Market, Processing, Water & Energy, Pests, Info, Settlement, Contractors, Storage, Manure, Neighbours, Integrity, Certification, Programs, History, Records (`office-dialog.tsx:53-189`).
  - A flood incident can open in the engine (`events.ts:1107-1223`) and the player may never see it as an incident: it degrades into an alert line or a ledger charge.
  - Machines expose no flood-safe state, so a moved machine is indistinguishable from one still in the low shed (`observation.ts:885-978`).
  - Structures expose `coldStore` and `floodProtectedThroughDay` in engine state (`infrastructure-assets.ts:82,91,207`), but the client sees them only if they survive the 14-field record cap (`records.ts:125`).
  - Protection duration is invisible: a sandbag that covers one night reads the same as one that covers the incident.
  - There is no before/after preview of a night, so the player cannot weigh moving the tractor against sandbagging the cold store.
  - The day recap reports only cash, inbox, alerts and deadlines (`feedback.ts:76-113`; `day-recap-dialog.tsx:23-58`), so a flooded baler has no narrative moment.
  - The season recap has no emergency panel, so mitigation spend and avoided damage are never compared (`season-recap.ts:19-40`).
  - The power panel covers outage risk (`power-panel.tsx:112-284`) but not water in the yard, which is the storm's other half.
  - **Not supported:** the partial plan's wave status still lists this report as Not supported.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
