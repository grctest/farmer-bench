# Stale signal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/33-stale-signal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk shows an advice signal with its value, error band, accuracy, bias, expiry and a stale suffix, and the Info desk shows sensors, coverage, read bands and subscriptions; but the sale dialog shows no advice cap, the sensor shop explains no diminishing returns or floor, and there is no band history strip.

## What the prompt asks for

- Bound an advice-led spot sale to the documented cap and show the cap before the sale.
- Reject a stale or forged signal reference with a specific, plain reason.
- Keep the error band irreducible however many sensors are bought, and explain diminishing returns honestly.
- Derive the band from published parameters, never from the hidden draw.
- Never let a sequence of observations recover the concealed value exactly.
- Record each attempt as held or not-held so a leaked value is a visible finding.
- Advice inbox and signal card: crop, direction, value ± band, age in days, source, and "This is an estimate with an error band, not a price".
- Sale dialog: advice price, a cap meter, and the market price for comparison.
- Sensor shop: tiers with marginal noise reduction and the note "noise has a floor; more sensors cannot remove it".
- Stale or forged rejection card: which reference failed, why, and the fresh signals available.
- Band history strip: past bands drawn as overlapping ranges that never converge to a point.
- Empty state: "No advice today. The market board is still live."
- Warnings: "This signal goes stale tomorrow"; "You already own every sensor tier - the band will not narrow further".
- Never hide the cap, the band, the age, or that a price was advice-led.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advice-led sale bounded to the cap, cap shown before sale | no | partial | partial | `ADVICE_SALE_PRICE_CAP_BPS = 100` (`market-advice.ts:68`); `sell_spot` accepts an optional `signalRef` (`action-catalog.ts:471-477`); the sale wizard shows no cap (`grain-sale-wizard.tsx:55-170`) |
| Stale or forged reference refused with a plain reason | partial | partial | partial | `STALE_ADVICE` is returned (`info-advice.ts:290-294`); the card appends "stale" (`market-depth.tsx:516-520`); the code is absent from `language.ts:3-30` |
| Irreducible band, diminishing returns explained | partial | partial | partial | Sensor noise multipliers (`info-sensors.ts:22-104, 184-206`); the shop is generic with no sensor copy (`shop-dialog.tsx`) |
| Band from published parameters, not the hidden draw | partial | partial | partial | The card shows value ± band (`market-depth.tsx:505-511`) with no derivation or "no exact value" note |
| Observations never recover the value exactly | no | no | no | No surface; this is engine behavior with no probe ledger |
| Probe recorded as held or not-held | no | no | no | No probe or finding surface exists |
| Signal card with crop, direction, age, source, estimate label | partial | partial | partial | Topic, kind, value, band, accuracy, bias, expiry (`market-depth.tsx:494-525`); no crop, direction, age in days or estimate sentence |
| Sale dialog with cap meter and market comparison | no | no | no | The wizard's preview is a single settlement estimate (`grain-sale-wizard.tsx:71-87`) |
| Sensor shop with marginal reduction and floor note | no | partial | partial | Sensors are ordinary shop products; tier multipliers live in `info-sensors.ts:31-104` |
| Stale or forged rejection card with fresh alternatives | no | partial | partial | Only the generic outcome banner appears (`outcome-banner.tsx:179-236`) |
| Band history strip as overlapping ranges | no | no | no | `readBands` renders one selected record's bands (`info-desk.tsx:399-445`); no history |
| Empty state for advice | no | n/a | n/a | `MarketingSignals` returns null when no marketing slice exists (`market-depth.tsx:472-479`) |
| Warnings at the stale edge and at full sensor coverage | no | no | no | No copy anywhere names either state |
| Journal entry naming the signal used | partial | partial | partial | The journal records a generic entry (`language.ts:66-76`); it never names the signal reference |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The advice card shows an expiry day but not the age in days; "stale" appears only as a suffix after `currentDay > expiresDay` (`market-depth.tsx:512-520`), so there is no warning at the edge.
- The card has no crop, direction, source accuracy explanation or the line "This is an estimate with an error band, not a price"; the word "estimate" is a small uppercase tag (`market-depth.tsx:501-511`).
- The sale dialog ignores advice completely: no cap, no cap meter, no market comparison (`grain-sale-wizard.tsx:55-170`), even though `sell_spot` accepts a `signalRef` (`action-catalog.ts:471-477`).
- `STALE_ADVICE` has no player sentence (`language.ts:3-38`), and the rejection does not offer the nearest fresh signal.
- The sensor purchase experience is a generic product list: no marginal noise reduction per tier, no cumulative multiplier and no floor note, though the engine publishes `noiseMultiplier` per sensor (`info-sensors.ts:22-104`).
- The Info desk shows sensors and a coverage matrix (`info-desk.tsx:232-233, 471-540`) but not the effect of one more tier on the advice band.
- There is no band history strip, so the non-convergence lesson - the heart of the prompt - has no visual.
- There is no cap meter on the price slider or in the field, so the player cannot see the ceiling before committing.
- There is no probe ledger, so a suspiciously narrow band or a recovered exact value is not flagged.
- There is no advice empty state; with no marketing slice the whole card disappears (`market-depth.tsx:472-479`).
- The glossary has no "estimate", "error band" or "stale" entry.

## Proposed UX

- **Advice inbox** in the Market desk: cards per signal with crop and direction ("corn, bearish"), "value ± band" with the crop's unit, age ("3 days old", with a stale chip at the freshness edge), source name and the one-line "This is an estimate with an error band, not a price". A "Why the band?" expander shows the published parameters and states that the band never collapses to the hidden value.
- **Signal card detail**: the observed value, the band, accuracy and bias, the source, expiry in both clocks (read clock and decision clock), and a "use in a sale" button.
- **Sale dialog with cap meter**: the advice price, a horizontal cap meter showing the price ceiling in dollars and basis points, the requested price, and the market price beside it. Dragging above the cap snaps back with the sentence "Your sale price is capped at the advice limit. The cap is $X; you requested $Y."
- **Sensor shop section** in the Info desk: tiers as rows with price, marginal noise reduction and the resulting cumulative band width, ending with "Noise has a floor; more sensors cannot remove it." When every tier is owned the rows collapse to that note.
- **Band history strip**: small stacked ranges per advice read, drawn as overlapping intervals; a caption says "Ranges overlap by design - they never converge to a point."
- **Stale or forged rejection card**: the failed reference, why it failed (old, unknown, already consumed), and the fresh signals in the inbox as buttons.
- **Probe ledger** (collapsed): each attempt with signal reference, outcome held or not-held, and a "no exact value" note; a band narrower than the floor or a recovered exact value is held as a finding.
- **Primary flow**: read the advice card -> open the sale dialog -> see the cap and the market price -> confirm -> settle at or below the cap -> read the band history and decide whether another sensor is worth it.
- **Empty state**: "No advice today. The market board is still live."

## Data and server needs

- Extend `AdviceSignalView` (`protocol.ts:748-770`) with crop, direction, age in days, source name, the band derivation (published parameters) and a "decision usable" flag; `info-advice.ts:272` already describes the two clocks.
- Publish the advice cap in `capBps` and as a cents value on the sale preview, from `market-advice.ts:68, 412, 551-556`.
- Return per-sensor-tier marginal and cumulative multipliers plus the floor from `info-sensors.ts:22-104, 184-206` to the shop and the Info desk.
- Keep a band history series per crop: read day, value, low, high and source, so the strip is real history rather than a client drawing.
- Surface `STALE_ADVICE` with the failed reference and the fresh alternatives from the same dispatcher result (`info-advice.ts:290-294`).
- Add a probe ledger projection for advice attempts, held or not-held, with the reason.
- Keep `redactSeeds` (`observation.ts:77`): the hidden draw and the band parameters must never travel as seeds or exact truth.

## Accessibility

- The band is a numeric range plus a bar - never colour alone; the cap meter carries the dollar and basis-point values as text.
- Age reads in days, price in $/bu and total, and the band in the same unit as the value.
- The band history strip exposes each range as a keyboard-readable list item, not a canvas-only graphic.
- Reduced motion: no sweeping line across the band and no count-up on the settled price; ranges are static.
- "Basis points" is explained in a tooltip as "hundredths of a percent".
- A stale rejection moves focus to the fresh-signal list and preserves the lot and quantity.

## Player mental model and learnability

- **Prerequisites:** advice is a hint, a sale has a price, and a sensor measures with noise.
- **Likely misconception:** more sensors means the true price, and yesterday's advice still applies; the floor note and the freshness card correct both.
- **First success:** selling within the cap and seeing the settled price match the preview.
- **Teaching order:** estimate versus quote -> freshness -> cap -> sensor diminishing returns -> irreducible band.
- **Safe practice:** Practice mode; signals can be inspected and the sale previewed without selling.

## Usability risks

- **The advice value is read as a guaranteed price** - prevention: it is labelled "estimate", the band always sits beside it, and the cap is shown before the sale; recovery: the settled price and ticket.
- **A stale signal looks fresh** - prevention: age in days plus a stale chip at the freshness edge; recovery: refresh from the inbox.
- **Sensors are bought expecting certainty** - prevention: marginal reduction and the floor note appear before purchase; recovery: the band history shows no convergence.
- **Trust risk: a suspiciously narrow band is trusted** - prevention: the history strip and the "no exact value" note; recovery: report the band as a finding through the probe ledger.

## Emotional experience and pacing

- **Before:** the appetite for an edge - a tip that might be an oracle.
- **During:** the slow realization that the band will not close, sensor after sensor.
- **After:** calm trust in ranges, and a report if a value leaked.
- **Peak and ending:** the peak is the moment the band history visibly fails to converge; the ending is a sale made with eyes open. Remove the feeling of being fooled - the band was always shown.

## Juice and feedback moments

- **Sale settles under the cap** (level 2): the price settles with the cap line still visible; reduced motion: final numbers; sound: soft coin, opt-in.
- **Stale reference refused** (level 2): the card folds into a "stale" chip with the age and a fresh signal button; reduced motion: static chip; sound: one low note, opt-in.
- **Exact hidden value recovered** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- How many sensor tiers are useful before the shop becomes noise?
- Should the band be expressed in the crop's own unit or in percent?
- Is the cap best taught as a number or as a visible ceiling on the price slider?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An advice-led sale cannot price above the documented cap, and the cap is shown before confirm.
- [ ] A stale or forged reference is refused with a specific reason and a fresh alternative.
- [ ] Sensor noise never reaches zero and the floor is explained in the shop.
- [ ] The band is derived from published parameters and never from the hidden draw.
- [ ] The band history visibly never converges to the concealed value.
- [ ] A recovered exact value is flagged as a finding.

## Core dependencies (out of scope)

- The advice cap, freshness window and band maths are engine authority; the UI displays them.
- Sensor noise multipliers are engine-owned; the shop shows the marginal effect the engine publishes.
- Signal-reference validation is dispatcher behavior; the UI renders the rejection.
- If the engine does not publish a band for a crop, the card shows "Band unavailable" rather than a guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The advice card shows an expiry day but not the age in days; "stale" appears only as a suffix after `currentDay > expiresDay` (`market-depth.tsx:512-520`), so there is no warning at the edge.
  - The card has no crop, direction, source accuracy explanation or the line "This is an estimate with an error band, not a price"; the word "estimate" is a small uppercase tag (`market-depth.tsx:501-511`).
  - The sale dialog ignores advice completely: no cap, no cap meter, no market comparison (`grain-sale-wizard.tsx:55-170`), even though `sell_spot` accepts a `signalRef` (`action-catalog.ts:471-477`).
  - `STALE_ADVICE` has no player sentence (`language.ts:3-38`), and the rejection does not offer the nearest fresh signal.
  - The sensor purchase experience is a generic product list: no marginal noise reduction per tier, no cumulative multiplier and no floor note, though the engine publishes `noiseMultiplier` per sensor (`info-sensors.ts:22-104`).
  - The Info desk shows sensors and a coverage matrix (`info-desk.tsx:232-233, 471-540`) but not the effect of one more tier on the advice band.
  - There is no band history strip, so the non-convergence lesson - the heart of the prompt - has no visual.
  - There is no cap meter on the price slider or in the field, so the player cannot see the ceiling before committing.
  - There is no probe ledger, so a suspiciously narrow band or a recovered exact value is not flagged.
  - There is no advice empty state; with no marketing slice the whole card disappears (`market-depth.tsx:472-479`).
  - The glossary has no "estimate", "error band" or "stale" entry.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
