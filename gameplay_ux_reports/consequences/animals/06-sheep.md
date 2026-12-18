# Sheep - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/06-sheep.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current animals desk exposes a sheep flock page with a read-only fleece/copper panel, a grazing board, a mineral-safety readout and a shared sale-gate banner, and the catalog carries `assess-copper`, `husbandry-deworm` and `husbandry-shear` verbs (`src/_astro/src/game/action-catalog.ts:533`, `:606`, `:616`). What is missing is the player-facing chain: the Wool tab renders no Shear button or clip receipt (`src/_astro/src/components/game/animals-desk.tsx:1257-1339`), the mineral card says explicitly that no lot is consumed (`:955-958`), and the sheep species module has no `protection` tab (`src/_astro/src/game/herd-plan.ts:1074-1089`). The result is an observable flock, not a recoverable flock.

## What the prompt asks for

- See the baseline: head, condition, health, care ages, grazing/rest, mineral stamps, shear year, diagnostics, quarantine, withdrawal, guardian assignments and opening NAV.
- Name the trigger: overgrazing or skipped rest, a missed hoof/parasite check, cattle mineral fed to sheep, overcrowding, dirty fleece, an unshorn year or predator pressure.
- Feel the first effect: health, welfare, parasite score, copper stamps, fleece condition and mortality debt change visibly.
- Watch it compound: parasite gain, foot lameness, copper toward the per-head cap, health/survival decline and fleece degradation under visible bounds.
- See it spread: lamb crop, neighbouring paddocks and herds, guardian dogs, water, fence, shared labour, buyers and processors.
- Find it again after the year boundary: unshorn years, copper stamps, withdrawal, disease, parasite score, wool grade and debt.
- Act on a first warning that names cause, severity, affected ids, deadline and the enabling action before loss is irreversible.
- Recover at a real, bounded, once-charged cost: graze/rest, hoof/parasite checks, sheep mineral, treat, cull, shear, dispose, with residual damage kept.
- Face the buyer: sick, copper-withdrawn or out-of-condition stock is refused or downgraded; dirty clips grade down everywhere.
- Reconcile inventory removal, cash, receivables, liabilities and NAV exactly once.
- Keep pickers (paddock, dog, wool lot, buyer) contextual with no typed ids.
- Stay honest: quotes are estimates until settlement; missing fleece weight is "not measured", not zero.

## Current UX support

Legend: yes = a dedicated player surface exists today; partial = reachable through a generic form, a read-only gauge or a shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock header: head, condition, health, shear year | partial | partial | no | `SpeciesHeader` `src/_astro/src/components/game/animals-desk.tsx:779`; herd facts `src/_astro/src/game/herd-plan.ts:1879-1900` |
| Grazing card: residual height, rest days, parasite band | partial | partial | no | `RotationBoard` `src/_astro/src/components/game/animals-desk.tsx:2349`, parasite line `:2454`; `StockingCard` `:2497`; `ReservesCard` `:2570` |
| Mineral card: sheep-mineral vs cattle mineral-mix | partial | partial | no | `MineralsPanel` `src/_astro/src/components/game/animals-desk.tsx:805-961`; "Cattle mineral copper" row `:854-858`; "Use instead" `:860-870` |
| Copper dose against cap / withdrawal / sale gate | partial | partial | no | dose, toxic threshold, margin `src/_astro/src/components/game/animals-desk.tsx:820-844`; withdrawal `:910-929`; gate `:930-947` |
| Copper risk dry run before commit | partial | partial | no | `assess-copper` verb `src/_astro/src/game/action-catalog.ts:533-542`; no picker wired into `MineralsPanel` `src/_astro/src/components/game/animals-desk.tsx:955-958` |
| Hoof / parasite check as one-tap chores | no | partial | no | `husbandry-deworm` `src/_astro/src/game/action-catalog.ts:606-614`; no footbath/parasite button in `Health` tab `src/_astro/src/components/game/animals-desk.tsx:2076-2087` |
| Lameness grade visible and reaching cull path | no | no | no | no lameness row in `WoolPanel` `src/_astro/src/components/game/animals-desk.tsx:1257-1339`; FAMACHA explicitly not published `:1333-1336` |
| Wool clip: grade, fleece age, annual clip | partial | partial | no | `WoolPanel` `src/_astro/src/components/game/animals-desk.tsx:1257-1325`; `woolReadout` `src/_astro/src/game/herd-plan.ts:1291` |
| Shear action and clip receipt | partial | partial | no | `husbandry-shear` catalog verb `src/_astro/src/game/action-catalog.ts:616-624`; Wool tab renders only `WoolPanel` `src/_astro/src/components/game/animals-desk.tsx:2106-2107` |
| Wool sale estimate / grade downward at every buyer | partial | partial | no | buyer net comparison `src/_astro/src/game/lot-quality.ts:345`; sale estate `src/_astro/src/game/sale-estimate.ts` via `src/_astro/src/components/game/market-desk.tsx:1273` |
| Predation card, guardian assignment, carcass disposal | no | partial | no | `ProtectionPanel` exists `src/_astro/src/components/game/animals-desk.tsx:1432-1476` but sheep tabs omit `protection` `src/_astro/src/game/herd-plan.ts:1074-1089` |
| Sale gate: grade, refusal, release and remedy | yes | partial | no | `SaleGateBanner` `src/_astro/src/components/game/sale-gate-banner.tsx:48-140`; copper gate `src/_astro/src/game/herd-plan.ts:855` |
| Year-boundary carry-over of grade / stamps / debt | no | no | partial | History tab lists linked current records `src/_astro/src/components/game/animals-desk.tsx:2130-2135`; carryover planning `src/_astro/src/game/carryover-plan.ts` |
| Empty state with purchase prerequisite | partial | n/a | n/a | generic "No herds on the farm yet" `src/_astro/src/components/game/animals-desk.tsx:2945-2946`; `ShopDialog` buy-livestock `:340-397` |
| Preview + receipt stages for actions | yes | yes | no | `Stage` step/preview/receipt `src/_astro/src/components/game/action-dialog.tsx:115`; receipt stage `:1043-1085` |

## Gaps

- The Wool tab is read-only. It renders grade, fleece age, annual clip and condition (`WoolPanel` `animals-desk.tsx:1257-1325`), but the tab body is a single `<WoolPanel herd={herd} />` (`:2106-2107`) with no Shear button, no lot picker and no clip receipt, even though `husbandry-shear` exists in the catalog (`action-catalog.ts:616-624`).
- The fleece grade is shown without its causes: `woolReadout` (`herd-plan.ts:1291`) carries the grade, while `WoolPanel` also shows copper band and condition (`animals-desk.tsx:1286-1315`) but never names which factor set the grade. The player cannot explain a downgrade.
- Copper safety is read-only by stated design: `MineralsPanel` ends with "no mineral lot is consumed here" (`animals-desk.tsx:955-958`). There is no sheep-mineral versus cattle-mineral-mix choice on the card, and the `assess-copper` dry run (`action-catalog.ts:533-542`) is only a generic tool form.
- Dose stamps are displayed as mg/head, threshold and margin (`animals-desk.tsx:820-844`), not as "3 of 5" against a cap, and the per-head attribution cap appears only as a badge on the gate (`:938-945`).
- Parasite load is on the paddock board (`animals-desk.tsx:2454`) but the flock has no parasite score row; `WoolPanel` reports FAMACHA as not published (`:1333-1336`).
- Lameness has no surface at all: no row in `WoolPanel` (`:1257-1339`), `Health` tab (`:2076-2087`) or `SpeciesHeader` (`:779`), so no grade reaches a cull or discount path.
- Predation has no sheep surface: `ProtectionPanel` (`animals-desk.tsx:1432-1476`) exists but is not in the sheep tabs (`herd-plan.ts:1074-1089`), and no catalog verb assigns a guardian or disposes a carcass.
- Pickers are not wired on this flow: paddock, dog, wool lot and buyer fields are generic form inputs, and raw ids are printed (`herd.id` `animals-desk.tsx:1985`, `pond.id` `:1605`, `lot.lotId` `storage-desk.tsx:190`).
- The inbox renders a raw tool badge (`entry.tool`) in `journal-panel.tsx:533`, so a tool name can reach the player despite `toolLabel` existing in `tool-labels.ts:66`.
- Buttons use `size="sm"` (`animals-desk.tsx:1989-1996`, `:1642-1650`), which is 28 px (`button.tsx:25`), below the 44 px touch target.

## Proposed UX

**Mode presentation.** Guided Farm leads with the flock header, grazing/mineral/wool cards and a level-2 default, rising to level 3 only at shearing and a settled wool ticket; receipts stay readable with motion and sound off. Manual keeps the same verbs in the tool browser and schema forms at level 1 - `assess-copper`, `husbandry-deworm` and `husbandry-shear` (`src/_astro/src/game/action-catalog.ts:533`, `:606`, `:616`) remain precise and quiet, with no journal flourish. The AI cockpit exposes only job status, tool-call chips and deltas through the log/timeline view (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel available (`:406`), at juice 0-1 and with no celebration. Every surface keeps the autonomy line (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Animals desk → herd board → ewe flock card → Herd page. `SpeciesHeader` (`animals-desk.tsx:779`) becomes a flock header with head, condition, health, parasite band, lameness grade, shear year and a "clip due" badge; keep the autonomy line from `farm-summary.tsx:303`.
- **Grazing tab (reuse `RotationBoard` / `StockingCard` / `ReservesCard`):** residual height, rest days, parasite load and a named next paddock. Rotate/rest actions open the shared action dialog with a preview and end on a receipt; the parasite band must visibly fall after rest.
- **Mineral card (reuse `MineralsPanel` and the action dialog):** sheep-mineral listed first, cattle mineral-mix shown as copper-risky with mg/kg and per-head dose. Copper stamps read "3 of 5" with cap remaining. An "Assess copper risk" dry run shows the dose against the cap and the withdrawal consequence before any mineral commit; the confirm repeats both until acknowledged.
- **Health board (reuse `TreatmentClockList`, sale gate):** one-tap Hoof check and Parasite check chores with the flock preselected, a lameness grade with footbath history, quarantine and product withdrawal days on each treatment option.
- **Wool card (reuse `WoolPanel`, plan queue):** the clip year, grade estimate with health and fleece-age factors, kilograms estimate, a Shear button that previews the clip and ends on a receipt with clip id, grade and kg; then the wool lot with buyer multipliers and a labelled sale estimate.
- **Predation card (reuse `ProtectionPanel`, entity picker, action dialog):** risk band, guardian cover by dog name/fitness/walk freshness, uncollected carcasses, an Assign guardian picker that disables unfit/stale dogs with visible reasons, and a Dispose action.
- **Sale gate (reuse `SaleGateBanner`, market-desk buyer comparison):** carcass grade estimate, copper withdrawal in words, refusal reason and a remedy button. A refused receipt keeps the lot selected and names the next valid outlet.
- **Records (reuse Records, History tab):** an unshorn-year and copper-stamp line that survives year rollover (core data dependency below).
- No new desk is required: all of this lives in the existing Herd page, Shop, Records, More Tools, plan queue, crew panel and shared dialogs.

## Data and server needs

- The session GET returns `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); the preview route returns typed preview results (`:144-159`). The UI needs the server to project, per herd: parasite score, lameness grade, copper stamp count and cap, shear year, fleece-grade factors, predation risk/cover, uncollected carcasses and a sale-gate block with remedy.
- `MineralsPanel` already receives a copper projection (`herd-plan.ts:1430`), including dose, threshold, margin and withdrawal (`animals-desk.tsx:820-929`), but no lot id, grade factor or one-clip outcome. Publish those on the receipt, not as UI estimates.
- Publish a "shear → clip" result with clip id, grade and kg from the engine's one-clip-one-lot settlement; the UI reconciles but must not mint a grade.
- Keep raw ids (`herd.id`, `pond.id`, `lot.lotId`) in technical details only; `toolLabel`/`toolDisplayName` (`tool-labels.ts:66`, `:80`) should be used by the inbox rather than `entry.tool` (`journal-panel.tsx:533`).
- Privacy: session/operator data is served per session; provider keys and provenance are redacted by the server (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`). No player surface should expose model keys or run provenance.
- Preserve the autonomy label (`farm-summary.tsx:299`, `:303`) across every receipt.

## Accessibility

- Keyboard: herd board → Herd page → tablist with Arrow/Home/End (`animals-desk.tsx:2004-2033`, `onTabKeyDown`) → action → confirm; the dialog traps focus (`useFocusTrap`, `action-dialog.tsx:76`) and Escape discards dirty input (`:264`).
- Copper stamps, parasite band, lameness, withdrawal and clip grade stay icon + text; stamps read "3 of 5" as text, not a colour band.
- Numbers carry head, kg, cm, days and dollars in tabular figures (`animals-desk.tsx:970-973`, `action-dialog.tsx:769`); estimates carry a text label, not only a dotted style (`crop-plan.ts:840` pattern).
- 44 px touch targets are not met: `size="sm"` is 28 px (`button.tsx:25`). Shear, mineral, rotate and remedy buttons need a minimum 44 px hit area.
- At 360 px the mineral, grazing and wool cards must stack; `LineTable` is currently two-column and needs a one-column fallback (`animals-desk.tsx:908`, `:1325`).
- Reduced motion: fleece and condition gauges settle instantly; no flashing on a predation event; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with mineral-risk and wool dialogs open; the "Shear" accessible name must match its visible label (`action-inputs.tsx:388` pattern).

## Player mental model and learnability

- **Prerequisites:** sheep graze and need rest; sheep are copper-sensitive; wool is graded once a year.
- **Likely misconception:** "any mineral is fine." The mineral card must separate sheep-mineral from cattle mineral-mix and show dose stamps before commit.
- **First success:** a rest rotation that visibly lowers the parasite band, followed by a clean hoof check.
- **Teaching order:** graze/rest → hoof and parasite → mineral and copper → lameness → disease → shear and wool → predation → sale.
- **Safe practice:** Practice mode with a fixed seed; the copper risk check is a dry run; a sale is previewed before commit.

## Usability risks

- **Cattle mineral is fed to sheep** - prevention: picker filters to sheep-mineral and warns with mg/kg and dose before mineral-mix; recovery: assess copper risk, switch, wait out withdrawal.
- **A dirty clip is relabeled premium** - prevention: wool card shows grade and buyer multiplier; recovery: shear clean and accept the downgrade; the sale ticket stamps the final grade.
- **An unshorn year is forgotten** - prevention: flock header shows shear year and a due badge; recovery: shear late, accept lower grade.
- **Trust risk: wool and cull quotes are estimates until settlement** - prevention: label the estimate and show its factors; recovery: the ticket shows the settled grade and price.
- **A stale or unfit guardian looks like cover** - prevention: assignment preview shows fitness and walk freshness with before/after cover; recovery: walk/vet and reassign.
- **Disabled options with no visible reason** - prevention: keep unfit/stale dogs listed but disabled with the reason under the control (`action-inputs.tsx:221-223`); recovery: fix from the same dialog.

## Emotional experience and pacing

- **Before:** the calm of a flock on pasture.
- **During:** seasonal work, then a copper or predator card that raises the stakes; decision surfaces stay quiet (juice ceiling 1).
- **After:** satisfaction at a good clip, or a hard cull decision with the loss named.
- **Peak and ending:** shearing day is the peak; the wool ticket is the ending. Remove tedium and blame, keep seasonal weight.

## Juice and feedback moments

- **Shearing** (level 3): fleece comes off and clip weight settles; reduced motion: static clip and final kg; sound: shears, opt-in.
- **Parasite check** (level 1): score updates with a text delta; reduced motion: static score; sound: none.
- **Guardian at work** (level 2): dog settles by the flock and predation risk drops; reduced motion: static card; sound: one bark, opt-in.
- **Wool settles** (level 3): grade, kg and price land on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- Should the player see per-ewe copper stamps or only the flock total?
- How much should a guardian dog be a creature versus a modifier?
- Should an unshorn year be a hard gate or a soft grade penalty?
- Would a "3 of 5" stamp be read as a quota to fill rather than a risk to avoid?

## Acceptance criteria

- [ ] A student can complete graze/rest → check → mineral → shear → sell without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:115`).
- [ ] The result is visible in the journal/inbox and inspectable (`journal-panel.tsx:129`).
- [ ] The mineral control separates sheep-mineral from cattle mineral-mix and shows the dry-run dose against the cap.
- [ ] Copper stamps and withdrawal reach the sale gate as words and counts.
- [ ] Parasite load rises with grazing and falls with rest, visibly.
- [ ] Lameness is graded and reaches the cull and discount path.
- [ ] A dirty or late clip grades down at every wool outlet and cannot be relabeled.
- [ ] Predation losses reduce saleable lamb count and guardian assignment is visible.
- [ ] Paddock, dog, wool lot and buyer fields are pickers; no id is typed or used as a label.
- [ ] The shear receipt carries clip id, grade and kg; the wool sale receipt carries the settled price.
- [ ] The sheep page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the mineral and wool dialogs open.

## Core dependencies (out of scope)

- Grazing, parasite, copper-accumulation and lameness models are engine calibration; the UI displays them and never recomputes thresholds.
- Wool and carcass grades, copper thresholds, cap and buyer gates are engine/catalog truth; a downgrade cannot be overridden in the client.
- One-clip-one-lot (`applyWoolClip`), predation protection and settlement/NAV are engine settlement; the UI reconciles receipts only.
- Year-boundary carry-over of disease, unshorn years, copper stamps and wool grade depends on engine persistence; if the engine does not publish it, the UI shows an honest unavailable state rather than inventing history.
