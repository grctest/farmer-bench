# Controlled drainage outlet - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-12-controlled-drainage-outlet.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, but read-only. The Water desk already publishes the state this feature needs: a per-field drainage table with outlet mode (`blocked`/`open`), retention fraction with its basis, effective drainage in mm/day, tile condition and trafficability with a reason (`src/_astro/src/components/game/water-desk.tsx:1808-1902`), plus an `outlet blocked` badge on the field tile (`src/_astro/src/components/game/field-stand-card.tsx:368-382`). The dashboard is deliberately honest - "Waterlogging band: Not published", "Retention is the share a controlled outlet holds back" (`water-desk.tsx:1903-1908`). What is missing is the entire interaction: there is no `Hold water` / `Open gate` action in the action catalog (`action-catalog.ts:402-435`), no outlet card or gate diagram, no `What if?` preview, no release reminder or `Release before planting` suggestion (`src/_astro/src/game/suggestions.ts:431-441` offers only a generic deadline hint), and no AI drainage timeline. The player can see the mode but cannot change it from the surface.

## What the prompt asks for

- One outlet control per tile-drained field with two states: free-flowing or controlled (blocked).
- Legible trade-off: held water means less runoff and fuller soil, but wetter ground and tighter work windows.
- Retention and effective drainage as plain numbers tied to the next field operation, never a status flag.
- Seasonal rhythm: hold after harvest in wet weather, release before planting and heavy field work.
- Reversible and fair: every change previews its effect and can be undone.
- Guided Farm: `Drainage outlet` card in field drawer, outlet badge, `Release before planting` suggestion, Inbox reminder.
- Manual: `More tools -> Water -> Set/Block drainage outlet` with field status panel.
- AI cockpit: `Drainage` timeline of mode changes, retention and work-window consequence.
- Hold/Release/Preview-season actions with day pickers and a field picker by name.
- Receipt with field, mode before -> after, retained mm or avoided loss, day, `Hold another field`.
- Failure copy: no tile drainage, already blocked, flood warning active, too wet even open.
- Accessibility: text+icon gate state, mm/mm/day units following setting, focus-trapped dialog, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Outlet mode visible on field card | yes | partial | no | `field-stand-card.tsx:368-382`; `water-desk.tsx:1883-1888` |
| Retention % + mm/day shown | partial | partial | no | `water-desk.tsx:1819-1834`, `:1874-1882` |
| Trafficability + reason visible | yes | partial | no | `water-desk.tsx:1836-1843`, `:1889-1897` |
| Two-state language (`Open`/`Blocked`) | partial | partial | no | `blocked`/`outletControl` `water-desk.tsx:1884-1887` |
| Hold water / Open gate action | no | no | no | no outlet tool in `action-catalog.ts:402-435` |
| What-if preview of block/release days | no | no | no | no season-preview projection |
| `Release before planting` suggestion | no | no | no | generic suggestions only `suggestions.ts:431-441` |
| Inbox release reminder | no | no | no | generic deadline list `evidence-lists.tsx:484-525` |
| Work-window ribbon | no | no | no | no ribbon component; trafficability text only |
| Mode-change receipt | no | no | no | no structured outlet event |
| Records > Water history | partial | partial | no | search list `water-desk.tsx:2125-2149` |
| AI drainage timeline | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No control surface.** The action catalog offers irrigation and water-for-herd chores (`action-catalog.ts:402-435`) but no `set_drainage_outlet` / `block_drainage_outlet` action, so the mode cannot be changed from Guided Farm or Manual.
- **Retention is only a fraction with a hover basis.** The table prints `Math.round(fraction*100)%` with `title={retentionBasis}` (`water-desk.tsx:1874-1882`); there is no millimetre amount, no `estimate` label and no caption of what it protects/costs on the card.
- **No work-window ribbon.** Trafficability is a text cell with a hover reason (`water-desk.tsx:1889-1897`); the prompt's 14-day `Plantable/Too wet/Frozen` chips do not exist.
- **No suggestion or reminder.** `suggestions.ts:431-441` produces a generic "Review a deadline" hint for anything due within 7 days; nothing names outlet release before planting.
- **No receipt or history of mode changes.** The water records search (`water-desk.tsx:2125-2149`) lists records, not a timed outlet journal with who changed the mode and why.
- **No AI timeline.** `AIScreen.tsx:432`, `:697` and `log-panel.tsx:239` stream logs only.
- **Field ids are raw.** The drainage table and field tile print `fieldId` in monospace (`water-desk.tsx:1809-1814`, `:1846-1847`); the prompt requires a field picker by name.

## Proposed UX

- **Drainage outlet card** in the field drawer (reuse `WaterDesk`, `office-dialog.tsx:288`): a gate diagram (open/blocked), a real toggle labelled `Hold water` / `Open gate`, `Retention 0% -> 62%` with mm, `Effective drainage 12 -> 4.5 mm/day`, `Blocked since Day 12`, and the one-line consequence `Field work needs the gate open for 3 dry days`.
- **Retention gauge** labelled in percent and millimetres, captioned with what it protects (runoff) and costs (trafficability), marked `estimate` until measured nights pass; reuse tabular figures (`water-desk.tsx:1819-1834` already uses tabular-nums).
- **Work-window ribbon**: 14 chips (`Plantable`, `Too wet`, `Frozen`) derived from published trafficability, with a text list alternative; a blocked banner on the field card keeps `Release` as the primary action (`field-stand-card.tsx:376`).
- **What-if preview**: block day and release day pickers bounded to the season, showing retention gain, work-window loss and yield risk labelled `estimate`.
- **Release reminder** through the Inbox with `Release now`, plus a `Release before planting` suggestion added to `suggestions.ts` alongside the generic deadline hint.
- **Mode-change receipts**: field name by picker, mode before -> after, retained mm or avoided loss, day, and `Hold another field` beside `Done` (reuse action dialog receipt stage, `action-dialog.tsx:1043-1060`).
- **Failure copy** becomes specific and non-destructive: `No tile drainage -> Install tile drainage`, `Already blocked -> Release`, `Flood warning active -> retry after warning`, `Too wet even open -> drain repair or another field`.
- **Guided / Manual / AI**: Manual exposes `Set/Block drainage outlet` in `More tools -> Water` with a read-only status panel; AI gets a level 0-1 `Drainage` timeline of model mode changes, expected retention and work-window trade-off.

## Data and server needs

- Publish outlet control actions with a quote (retention estimate, soil-water change, trafficability, next work-window loss) so the confirm step can show current mode beside expected effect.
- Publish retained millimetres, not only a fraction, and an `estimate`/`measured` marker; keep the basis as text, not a hover title (`water-desk.tsx:1877-1881`).
- Publish a work-window series (plantable/too wet/frozen per day) to drive the ribbon.
- Publish a mode-change journal entry (field, before -> after, day, actor, reason) and a release reminder channel through Inbox/deadlines.
- Ensure flood-warning and no-tile refusals carry structured codes with enabling actions.
- Redaction: field ids in disclosures; visible copy uses field name by picker and `Open`/`Blocked` words, never a mode code.

## Accessibility

- Gate state is text + icon, never colour alone (`water-desk.tsx:1884-1887` currently text only, keep it); `Open`/`Blocked` are the accessible names.
- Retention, mm/day and blocked days follow the player's unit setting and carry units; unmeasured soil moisture reads `not measured`, never `0 mm`.
- Mode switch is a real toggle with keyboard path and focus ring; confirmation traps focus and returns it to the card (`src/_astro/src/hooks/use-focus-trap.ts`).
- Reduced motion keeps gauge changes instant; no meaning is carried by water animation (`global.css:216`).
- Long field lists are filterable by name and sortable by blocked days (the Water desk already has a search, `water-desk.tsx:2129-2134`).
- At 360 px the outlet card, work-window chips and preview stack in one column; toggle and `Release` keep 44 px targets; axe clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** a tile-drained field sheds water and planting needs trafficable ground.
- **Likely misconception:** blocking the outlet protects the field. It retains water and nutrients but makes ground wetter; the card must show retention and trafficability side by side - the table already does (`water-desk.tsx:1874-1897`), which is the foundation to build on.
- **First success:** block the outlet after harvest and watch retention climb while trafficability tightens.
- **Teaching order:** read the outlet badge, hold water, watch retention and trafficability, release before planting, read the release receipt.
- **Safe practice:** a `What if?` preview of block and release dates before the first real change; none exists today.

## Usability risks

- **Leaving the outlet blocked into planting** - prevention: suggestion and Inbox reminder with `Release now`; recovery: blocked banner keeps `Release` primary.
- **Reading `Blocked` as `Protected`** - prevention: card states benefit and risk and the dashboard already avoids calling it waterlogging (`water-desk.tsx:1903-1908`); recovery: trafficability warning explains the limit.
- **Blocking during a flood warning** - prevention: action checks the warning and refuses; recovery: dialog offers retry after it clears.
- **Trust risk - retention estimate read as a promise** - prevention: label `estimate` and show measured mm after nights pass; recovery: card explains which night drained it.
- **Disabled `Hold water` with no visible reason** - prevention: say `No tile drainage on this field` or `Flood warning active` on the face; recovery: link to tile drainage/install action.

## Emotional experience and pacing

- **Before:** curiosity after harvest - the field is wet and the season is done.
- **During:** quiet stewardship as retention rises nightly and the ribbon narrows; decisions stay at level 1 (`juice.ts:11-16`).
- **After:** a small, earned decision when the gate opens in time for planting.
- **Peak and ending:** the release receipt showing avoided runoff and nutrient loss is the peak; the reopened ribbon is the ending. Remove the feeling that blocking is an unqualified good.

## Juice and feedback moments

- **Outlet blocked** (level 1): badge flips and gate diagram closes; reduced motion: instant; sound: none.
- **Retention gauge climbs** (level 2): bar grows in percent and mm with a nightly step; reduced motion: value update without fill; sound: none.
- **Release receipt** (level 3): gauge drops, ribbon reopens, avoided-loss line counts up; reduced motion: final values; sound: none.

## Open questions

- Should retention headline in percent, millimetres, or both?
- How many dry days must the ribbon show before planting feels believable to a student?
- Is a per-field outlet the right unit, or should one gate serve a whole drainage system?

## Acceptance criteria

- [ ] A student can block and release an outlet and explain the effect on water, trafficability and work windows.
- [ ] No raw mode code, tool name or field id appears on the surface; field is picked by name.
- [ ] Retention, effective drainage and blocked days are unit-labelled and retention is labelled an estimate until measured.
- [ ] The confirm step shows current mode, soil water and trafficability beside expected retention and work-window loss.
- [ ] A blocked outlet produces a visible warning when the field becomes too wet to work.
- [ ] The player can set a release reminder and act from the Inbox.
- [ ] Rejections are specific and non-destructive; nothing changes on failure.
- [ ] Every change appears in the journal and can be inspected later.
- [ ] The AI cockpit shows the model's outlet decisions and reasons.
- [ ] An unmeasured reading renders as `not measured`, not `0 mm`.
- [ ] At 360 px the card and preview have no overflow and axe is clean with the dialog open.
- [ ] A test would fail if a blocked outlet were described as `Protected` or an unmeasured value rendered as zero.

## Core dependencies (out of scope)

- Drainage coefficient maths, controlled-drainage retention, blowout probability and work-window/yield effects are engine-owned; the UI only publishes their outcomes (`water-desk.tsx:1819-1843`).
- Tile system design (spacing, depth, cost) belongs to the tile-drainage feature.
- Whether the outlet is per field or per drainage system is an engine data-model decision.
- Outlet control actions and their dry-run quote must be published by the server; the current action catalog has none (`action-catalog.ts:402-435`).
- Flood-warning and no-tile refusals need structured codes with enabling tools.
