# Manure stockpile - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-03-manure-stockpile.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A stockpile can be registered and handled through the generic Manure desk and tools, but the player never sees its fill, its smallest overflow fine, its weather exposure, or a comparison that would justify upgrading.

## What the prompt asks for

- The stockpile as the friendly starter storage: cheapest per kg, smallest overflow fine, most weather-exposed.
- The trade-off shown honestly: low cost and low capacity versus exposure and field-spread rules.
- Hauling and land return taught with setbacks and the winter ban.
- Mass honesty: what the herd adds, what the pile holds, what the field receives.
- Compliance light but real: the stockpile still counts toward the MMP and the storage cap.
- A visible reason to upgrade to a pit or lagoon later.
- A stockpile card, an upgrade comparison, a spread dialog, a compliance card and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Register a stockpile with capacity and condition | no | partial | partial | `manage_manure action:register` accepts `kind: stockpile` (`manure-storage.ts:98-126`); generic form |
| View kg stored, percent full, overflow fine | no | no | partial | `action:status` returns `capacityKg`, `levelKg`, `fillFraction`, `freeboardKg`, `daysToFull` (`manure-storage.ts:133-160`); the $80 fine is not in the payload |
| Haul manure to field or windrow | no | partial | partial | `haul/sell` and `pile` actions (`manure-storage.ts:171-253`) |
| Spread manure with gates | partial | partial | partial | `manure-spread-wizard.tsx:85-92`; warnings do not block confirm |
| Build / turn compost | no | partial | partial | `build compost` and `turn` actions exist; the desk's compost summary cannot match windrows (`manure-desk.tsx:279-285`) |
| Apply finished compost | no | partial | partial | `applyFinishedCompost` (`manure-storage.ts:984-1160`) exposed as a generic form |
| File MMP / pay fee | no | partial | partial | `file_report` / `get_mmp_status` (`compliance.ts:490-520`, `783-799`); no compliance card |
| Weather exposure chip ("rain forecast - runoff risk") | no | no | no | no weather link to storage anywhere in the client or engine |
| Upgrade comparison: cost per kg, capacity, fine, footprint, exposure | no | no | no | the per-kg costs exist only in the engine (`manure-storage.ts:317-325`) |
| Empty state that recommends a stockpile | no | no | n/a | the desk shows a generic "No manure or nutrient records match" (`manure-desk.tsx:311-314`) |
| Mass exit equals mass arrival | no | no | no | `massLedger` is engine-only (`manure-storage.ts:164-171`) |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The pile is invisible in the desk.** Facility records arrive as kind `facility` (`src/_elysia/app/src/sessions/records.ts:77-92`), while `manure-desk.tsx:16-18` looks for `stockpile|pit|lagoon|...`; the Structures list and its gauge therefore never show the pile.
- **The economic identity is never shown.** The stockpile is 0.4 cents per kg of capacity against the pit's 1.2 and the lagoon's 0.8, and its overflow fine is $80 against $120 and $180 (`manure-storage.ts:89-94`, `317-325`). No surface states any of it, so "cheapest but exposed" cannot be learned.
- **No weather exposure.** The prompt's runoff chip has no engine counterpart: storage overflow is headroom-based (`manure-storage.ts:558-700`) and there is no storm-driven runoff path. The UI can only warn honestly if the engine reports an exposure state.
- **No upgrade comparison or nudge.** Nothing compares the three kinds, and no event offers the pit after a second overflow or a winter with no spreading.
- **The 80% warning is not a card.** `manureAlerts` emits a near-capacity alert (`manure-storage.ts:1186-1196`), but the player sees it, if at all, in a raw alerts list (`journal-panel.tsx:119-124`).
- **The freeboard band is drawn nowhere.** `manureStorageSafe` and the 10% freeboard constant (`manure-storage.ts:1160`) only surface as a generic alert string.
- **No starter framing.** The tutorial has no manure step at all (`tutorial.ts:70-107`), so a new player is never told a stockpile is the cheap first storage.
- **Compliance linkage is opaque.** Storage capacity feeds MMP animal units (`manure-management.ts:38-60`) but the desk shows no AU contribution from storage.

## Proposed UX

- **Stockpile card** in the Manure hub's Storage tab: gauge with `"4,000 / 5,000 kg · 80%"`, `"full in 12 days"`, the $80 fine, condition, and a weather chip `"Rain due in 2 days - runoff risk"` (text plus icon). Actions: `Haul`, `Spread`, `Compost`.
- **Upgrade comparison** as a small three-column table on the card's detail layer: Stockpile / Pit / Lagoon by cost per kg of capacity, max capacity, overflow fine, footprint, and exposure. It is browsable without committing; `Upgrade` opens the registration form pre-filled.
- **Spread dialog** shared with the pit: field picker, setback checklist, winter status, rate cap, nutrient preview estimate, cost, with confirm disabled until gates pass.
- **Mass strip** under the pile gauge: `in 900 kg · out 640 kg · stored 4,000 kg · unaccounted 0 kg`, so the pile never becomes a mystery number.
- **Upgrade nudge** as an inbox card after the first overflow or the first winter with no spreading: "The stockpile is cheap, but it is exposed. Compare a pit." with `Compare` and `Not now`.
- **Empty state:** "No storage yet. A stockpile is the cheapest start if you can spread often." with `Register a stockpile`.
- Primary flow: register the pile → haul one load → spread on a field with passing gates → see the pile shrink and the field nutrients rise → read the comparison → decide whether to upgrade.

## Data and server needs

- A `ManureDeskView` with facility kind, level, capacity, fill, freeboard, days-to-full, overflow fine, condition and any exposure flag, plus alerts with enabling tools.
- Weather exposure as an engine-reported state per facility (storm forecast window, runoff risk) or an explicit `unavailable` marker; the UI must not invent it.
- Per-kind capacity and cost bands from the catalog/engine so the comparison table is real (`manure-storage.ts:317-325`).
- `massLedger` (filled, applied, hauled, windrow-fed, clamp loss) in the projection for the mass strip.
- MMP status via `get_mmp_status`, including the storage AU contribution (`manure-management.ts:38-60`).
- An upgrade-nudge event derived from overflow marks or stored history (`state.extendedSystems.manureOverflowMarks` exists at `manure-storage.ts:49-57`).

## Accessibility

- The gauge has a numeric percent and a word; `MetricGauge`'s `aria-valuetext` (`game-ui.tsx:76-82`) is the pattern.
- Weather exposure is text plus icon, never colour alone.
- Setbacks are a labelled list, not only a map.
- kg and tonnes are labelled with conversions on demand.
- Reduced motion stops the pile animation; the numbers still update.
- The comparison table has a caption and header cells, and the upgrade nudge is dismissible by keyboard.

## Player mental model and learnability

- **Prerequisites:** the student has livestock and can read a fill gauge with a percent value.
- **Likely misconception:** the cheapest storage is the safest. The card pairs the smallest overflow fine with the weather exposure chip, so cheap and exposed are read together.
- **First success:** register the pile, haul one load to a field, and see the pile shrink and the field nutrients rise.
- **Teaching order:** the pile card, hauling, spreading gates, the MMP, then the upgrade comparison.
- **Safe practice:** a refused spread changes neither the pile nor the field, and the comparison can be browsed without committing.

## Usability risks

- **Underestimating storm runoff** - prevention: the exposure chip reads "rain forecast - runoff risk" and the inbox warns before a storm; recovery: the runoff note lists the kg lost and the fine.
- **Choosing the stockpile forever without seeing the trade-off** - prevention: the comparison puts pit and lagoon beside it on cost per kg, capacity, fine and exposure; recovery: the nudge appears after an overflow or a winter with no spreading.
- **Spreading inside a setback or the winter ban** - prevention: gate results show before confirm; recovery: `Compost or build a pit` when storage must hold.
- **Reading a stale fill number** - prevention: the gauge is the settled stored kg, refreshed by the Night tick; recovery: the history shows what moved.

## Emotional experience and pacing

- **Before:** the small-farm feeling of starting cheap and simple.
- **During:** weather watching and hauling - the pile is an honest, exposed asset.
- **After:** satisfaction at mass moved and fields fed; a spill is a clear cost, not a scolding.
- **Peak and ending:** the first successful spread is the peak; deciding to upgrade storage is the ending.

## Juice and feedback moments

- **Haul confirm** (level 2): the pile gauge drops and the field nutrient card updates; reduced motion: both values update at once; sound: loader scoop, opt-in.
- **Weather exposure warning** (level 1): the chip changes word and icon with the forecast, no alarm colour alone; reduced motion: same; sound: none.
- **Overflow** (level 2): the gauge pins at full with the runoff line and fine; reduced motion: static text; sound: none.

## Open questions

- Does the weather exposure chip teach runoff risk before the first storm, or only explain it after?
- Should the upgrade nudge fire on the first winter with a full pile rather than the second overflow?
- Can a student read the per-kg cost comparison between the three storages without a commodity-price context?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can register a stockpile, haul, spread and file without reading JSON or a tool name.
- [ ] The pile shows capacity, fill and overflow fine before a spill.
- [ ] The stockpile-versus-pit-versus-lagoon comparison is understandable.
- [ ] Setbacks and the winter gate are shown before spreading.
- [ ] Mass leaving the pile arrives at the field or compost.
- [ ] A refused spread changes nothing.
- [ ] Weather exposure is visible and explained.

## Core dependencies (out of scope)

- Capacity, per-kg cost, overflow fine and inflow are engine constants.
- Setback, winter-spread and nutrient rules are engine; the UI displays them.
- MMP fee and penalty rules are server-side compliance.
- Storm runoff is a weather-driven engine effect; the UI can warn but not compute it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - Manure hub
- **Still open** (this report's own Gaps):
  - **The pile is invisible in the desk.** Facility records arrive as kind `facility` (`src/_elysia/app/src/sessions/records.ts:77-92`), while `manure-desk.tsx:16-18` looks for `stockpile|pit|lagoon|...`; the Structures list and its gauge therefore never show the pile. - still open
  - **The economic identity is never shown.** The stockpile is 0.4 cents per kg of capacity against the pit's 1.2 and the lagoon's 0.8, and its overflow fine is $80 against $120 and $180 (`manure-storage.ts:89-94`, `317-325`). No surface states any of it, so "cheapest but exposed" cannot be learned. - still open
  - **No weather exposure.** The prompt's runoff chip has no engine counterpart: storage overflow is headroom-based (`manure-storage.ts:558-700`) and there is no storm-driven runoff path. The UI can only warn honestly if the engine reports an exposure state. - still open
  - **No upgrade comparison or nudge.** Nothing compares the three kinds, and no event offers the pit after a second overflow or a winter with no spreading. - still open
  - **The 80% warning is not a card.** `manureAlerts` emits a near-capacity alert (`manure-storage.ts:1186-1196`), but the player sees it, if at all, in a raw alerts list (`journal-panel.tsx:119-124`). - still open
  - **The freeboard band is drawn nowhere.** `manureStorageSafe` and the 10% freeboard constant (`manure-storage.ts:1160`) only surface as a generic alert string. - still open
  - **No starter framing.** The tutorial has no manure step at all (`tutorial.ts:70-107`), so a new player is never told a stockpile is the cheap first storage. - still open
  - **Compliance linkage is opaque.** Storage capacity feeds MMP animal units (`manure-management.ts:38-60`) but the desk shows no AU contribution from storage. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
