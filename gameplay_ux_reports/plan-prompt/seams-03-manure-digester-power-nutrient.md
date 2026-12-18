# Manure digester, power and nutrient chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the chain is named but not played.** The dashboard names the seam explicitly — the Integrity desk lists "Manure digester → power & nutrient" as a chain (`src/_astro/src/components/game/integrity-desk.tsx:82-85`) — and the water/energy card publishes "Digester annual revenue" (`src/_astro/src/components/game/water-desk.tsx:495-496`, `:1397-1401`). A "Build a digester" action (`src/_astro/src/game/action-catalog.ts:1279-1284`), a "Sell surplus power" action (`:1272-1277`) and a capable manure-spread wizard with an N/P/K preview (`src/_astro/src/components/game/manure-spread-wizard.tsx:33-176`; `src/_astro/src/game/manure-plan.ts:370-396`) exist. But there is no Digester card with a herd gate or once-only settlement, no Digestate lot card that says "not a grain lot", no power-export card with a metered kWh × tariff line and lien badge, and no "Power & backup" panel is about the right thing — it shows generator kW, fuel and outage risk (`src/_astro/src/components/game/power-panel.tsx:288-337`). The chain is legible as records; the causal loop is not playable as one view.

## What the prompt asks for

- Understand the four links as one chain: herd feedstock → digester → biogas cash + digestate → nutrients → power export.
- Gate building honestly: herd minimum, one digester, capital once.
- Pay a flat annual biogas amount once and mint exactly one digestate lot sized from the herd.
- Treat digestate as real inventory valued once in NAV, never relabelled as saleable grain.
- Make nutrient hand-off the normal soil-nutrient action, with no second credit and no typed nutrient value.
- Teach the lien: power export blocked while the energy site is pledged, with a named release action.
- Loop: notice gate → build → settle → spread → export → repeat without double counting.
- Digester card with herd gauge, capital, annual estimate, last/next settlement, "one per farm" note.
- Settlement receipt, digestate lot card, application dialog with field picker and N/P/K preview.
- Power export card with meter, kWh, tariff, lien badge and release path.
- NAV breakdown counting digester, digestate and power receivable once.
- Accessibility: text gauges, explicit units, text chain checklist, focus-trapped dialogs, 360 px, 44 px, axe-clean.
- AI cockpit: build/settle/spread/export calls with results and the lien reason on a block.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but generic/incomplete; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Digester build action exists | yes | yes | partial | "Build a digester" catalog entry (`src/_astro/src/game/action-catalog.ts:1279-1284`) |
| Herd gate shown before build | no | no | no | No digester card or herd gauge; herd choices exist but are not linked to a gate (`src/_astro/src/game/entity-choices.ts:84-112`) |
| One-digester / capital-once note | no | no | no | No digester UI note anywhere in the frontend |
| Annual biogas payment / settlement date | partial | partial | no | "Digester annual revenue" readout in the water/energy card (`src/_astro/src/components/game/water-desk.tsx:495-496`, `:1397-1401`) |
| Digestate lot card with N/P/K + "not a grain lot" | no | no | no | No digestate component; the word appears only in `integrity-desk.tsx`, `office-dialog.tsx`, `water-desk.tsx`, `glossary.ts`, `language.ts` |
| Spread digestate as normal nutrient action | partial | yes | no | Generic manure spread wizard previews N/P2O5/K2O as estimates with field picker and setbacks (`src/_astro/src/components/game/manure-spread-wizard.tsx:73-176`; `src/_astro/src/game/manure-plan.ts:370-396`) |
| No typed nutrient value | yes | yes | partial | `nutrientPreview` is read-only from record fields; the wizard carries previewed args, not typed nutrients (`src/_astro/src/components/game/manure-spread-wizard.tsx:134-147`) |
| Power export meter / kWh × tariff | no | no | no | `PowerPanel` covers generator kW, fuel and backup, not metered export (`src/_astro/src/components/game/power-panel.tsx:302-337`); only a "Sell surplus power" action exists (`src/_astro/src/game/action-catalog.ts:1272-1277`) |
| Lien block + release path | partial | partial | no | Lien records and a "Lien" chip exist in the Integrity desk collateral section (`src/_astro/src/components/game/integrity-desk.tsx:1448-1519`), but not attached to power export |
| Chain view with text checklist | partial | partial | no | Named chain in Integrity desk (`src/_astro/src/components/game/integrity-desk.tsx:82-85`); `ChainViewPanel` draws hops only from persisted id fields (`src/_astro/src/components/game/chain-view.tsx:23-43`) |
| NAV counted once | no | no | no | No NAV line for digester/digestate/power in the desk; `navDelta` is generic (`src/_astro/src/game/program-plan.ts:566-595`) |
| In-dialog receipts for each link | partial | partial | no | Generic `ToolReceipt`/receipt stage (`src/_astro/src/components/game/action-dialog.tsx:492-506`, `:984-1012`) |
| AI trace of build/settle/spread/export + lien reason | no | no | partial | Domain-grouped tool calls with rejection flags (`src/_astro/src/game/decision-trace.ts:175-248`) |

## Gaps

- The chain is a record-label, not a playable loop: there is no Digester card, so the herd gate, one-per-farm rule and annual settlement date cannot be seen before building (`src/_astro/src/components/game/integrity-desk.tsx:82-85`).
- No Digestate inventory card: "not a grain lot — cannot be sold as grain" is not shown anywhere; a relabel attempt cannot be refused with an explanatory message in the UI.
- No power-export card: metered kWh, tariff and amount due are absent; `PowerPanel` is a generator/fuel panel (`src/_astro/src/components/game/power-panel.tsx:302-337`).
- The lien state is generic collateral data (`src/_astro/src/components/game/integrity-desk.tsx:1448-1519`), not a "Release lien to export" path attached to the export action.
- `settle_power_export` exists as a tool key (`src/farmbench/tools/input-schema-fallbacks.json`) but has no guided form in the frontend with a visible deal before commitment.
- No NAV breakdown for the three chain assets; no "counted once" note.
- The spread wizard previews N/P2O5/K2O generically but never names digestate as the source lot or shows a book value for the lot being consumed (`src/_astro/src/components/game/manure-spread-wizard.tsx:73-176`).

## Proposed UX

Reuse **Holdings → Energy** inside the existing **Farm desk**, the **manure spread wizard**, the shared **action dialog** for build/settle/export, the **Integrity desk** chain view and the **AI cockpit** timeline. No new desk.

- **Digester card:** herd gauge "120 / X head — 15 short" with a `MetricGauge` (`src/_astro/src/components/common/game-ui.tsx:138`), capital cost, condition, annual biogas estimate, last/next settlement date and a "one per farm" note. When the herd is short, keep the card visible-but-locked with the next animal milestone.
- **Settlement receipt:** year, flat biogas amount, digestate lot created (kg, value estimate) and ledger line, kept in the dialog with "Do another" (`src/_astro/src/components/game/action-dialog.tsx:984-1012`). A second settlement attempt is refused there with "This year's biogas payment already posted on day X".
- **Digestate lot card:** quantity in kg, N/P/K analysis, book value, the sentence "Not a grain lot — apply to a field or store", and an "Apply to field" button that opens the existing `ManureSpreadWizard` pre-filled with this lot. A relabel attempt is refused with the sentence, never silently redirected.
- **Application dialog:** reuse `ManureSpreadWizard` — field picker, N/P2O5/K2O preview marked estimate, handling cost and before/after field nutrients (`src/_astro/src/components/game/manure-spread-wizard.tsx:168-176`). Add the lot's kg remaining as the bounded quantity with a unit chip and default to the full lot.
- **Power export card:** meter reading, kWh, tariff and amount due as read-only text; a lien badge (clear / pledged) with a "Release lien to export" button linking to the lender desk. When unmetered, say "not metered" with the reason, not $0.
- **NAV breakdown:** one line each for digester asset, digestate inventory and power receivable, each with a "counted once" note.
- **Chain checklist:** extend the Integrity desk chain with four text rows (build, settle, spread, export) that tick with their receipts (`src/_astro/src/components/game/integrity-desk.tsx:82-85`).
- **AI cockpit:** a chain trace showing build/settle/spread/export calls with results; a blocked export shows the lien reason (`src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- Project the herd minimum and current head count into the digester card; project capital, condition and annual biogas amount with next settlement date.
- Project the digestate lot with kg, N/P/K analysis, book value and a lot-kind marker that distinguishes it from grain; project a once-only settlement guard.
- Project the power meter reading, kWh, tariff, amount due and the energy-site lien state with a release action id.
- Project NAV lines for digester, digestate and power receivable so the client can show "counted once" without recomputing.
- Project chain hops as persisted id fields so the Integrity desk can tick links; do not infer a link from the same day.
- Redaction/privacy: herd and asset ids are farm data, not personal; keep raw ids in disclosures and out of cockpit labels.

## Accessibility

- Herd gauge and nutrient levels pair numbers with text ("120 of X head, 15 short"; "N 40 kg/ha"); units explicit: head, kg, N/P/K kg, kWh, dollars (`src/_astro/src/game/manure-plan.ts:370-396`).
- Chain view is a text checklist, not only icons; lien status is text + icon + colour (`src/_astro/src/components/game/integrity-desk.tsx:82-85`).
- Dialogs trap focus and return it; receipts are announced (`src/_astro/src/components/game/action-dialog.tsx:166`, `:264-275`).
- Keyboard path reaches field picker, quantity stepper and confirm in order; Escape closes with a discard guard and focus returns to the lot card.
- At 360 px the N/P/K table and chain checklist wrap without horizontal overflow and every control is a 44 px target; axe-clean on spread/export dialogs, with names matching visible words ("Spread digestate").
- Reduced motion stops the digester animation while status text remains (`src/_astro/src/styles/global.css:216`).

## Player mental model and learnability

- **Prerequisites:** the student knows the herd produces manure and a field takes nutrient applications.
- **Likely misconception:** biogas pays monthly or per animal. It is a flat annual settlement, so the card must say "annual" and show the next date.
- **First success:** build once after the herd gate, then see the first annual settlement post biogas and mint one digestate lot.
- **Teaching order:** herd gate → build once → annual settlement → spread digestate → export power → lien.
- **Safe practice:** card visible-but-locked until the herd is ready; spread dialog previews N/P/K before committing.

## Usability risks

- **Expecting a second digester or payment** — prevention: "one per farm" note and settled-this-year state; recovery: link to the settlement receipt.
- **Trying to sell digestate as grain** — prevention: lot card says "not a grain lot"; recovery: refusal offers apply-to-field or store.
- **Spreading without seeing the nutrient effect** — prevention: N/P/K preview and before/after field levels; recovery: cancel, nothing applied.
- **Exporting while pledged** — prevention: lien badge on the export card; recovery: one-click "Release lien" to the lender.
- **Trust risk — an unread meter shown as $0 due.** Prevention: "not metered" with reason; recovery: link to the metering tool while the lien state stays visible.
- **Disabled option with invisible reason.** Prevention: disabled Export carries the lien/no-tariff sentence inline; recovery: release or meter action one click away.

## Emotional experience and pacing

- **Before:** builder's ambition and curiosity about the chain.
- **During:** satisfaction watching four links tick off in order.
- **After:** pride in a closed loop; tension when the lien appears.
- **Peak and ending:** the first power-export settlement is the peak; a second-year repeat with no double counting is the ending.
- **Feeling to remove:** worry that the same dollar, lot or nutrient credit was counted twice.

## Juice and feedback moments

- **Chain link completes** (level 2): a link ticks with its receipt; reduced motion: instant check; sound: soft mechanical click, opt-in.
- **Annual settlement** (level 3): biogas amount and digestate lot appear together; reduced motion: final values; sound: cash plus a low fan hum, opt-in.
- **Spreading digestate** (level 2): field nutrient bars rise as the lot shrinks; reduced motion: instant values; sound: none.
- **Lien block** (level 1): card dims with the release path highlighted; reduced motion: same; sound: none.

## Open questions

- After one settlement, can a student see manure as three products, or does it need a diagram?
- Should digestate have a market alternative, or is apply-only the honest design?
- How visible should the lender lien be before the player hits it?

## Acceptance criteria

- [ ] A student can build a digester, see the annual payment and spread digestate without JSON or a tool name.
- [ ] The herd minimum is shown before build, one digester exists, and the biogas payment posts once.
- [ ] Digestate appears as inventory, reaches NAV once and cannot be relabelled as grain.
- [ ] Spreading digestate applies N/P/K through the normal nutrient system with no double credit.
- [ ] Power export is blocked while pledged and the release path is one click away.
- [ ] The chain repeats in a second year without double counting.
- [ ] No tool name, JSON or domain id appears; the lot is named "Digestate" and the id sits in Details.
- [ ] Spread quantity is bounded, unit-labelled in kg and defaulted; the field is a picker of eligible fields.
- [ ] Build, spread and export dialogs show the deal before confirm, and each ends in an in-dialog receipt with its journal line.
- [ ] At 360 px there is no overflow, targets are 44 px, axe is clean, and a test names the no-double-count behaviour.

## Core dependencies (out of scope)

- Biogas rate, digestate nutrient composition and handling cost, power tariff, lien rules, settlement timing and NAV valuation are engine-owned; the UI presents them faithfully.
- Herd head count and manure volumes come from the livestock system; field nutrient levels from the soil system.
- The lender's pledge and release authority belongs to the credit/lender system; the UI consumes its state.
- A guided digester build, digestate inventory kind and metered-export contract — today only generic actions and water-desk revenue exist in the frontend.
