# Stale signal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/33-stale-signal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Marketing signals panel already shows the delivered advice card with its value, error band, accuracy, bias, expiry and an "estimate" tag, the Info desk shows installed sensors, coverage, subscription noise and per-record read bands, and a stale or unknown signal reference is refused with a plain sentence; but the sale dialog never shows the advice cap before selling, the sensor shop does not explain diminishing returns or the irreducible floor, and there is no band history that visibly fails to converge.

## What the prompt asks for

- Bound an advice-led spot sale to the documented cap and show the cap before the sale.
- Reject a stale or forged signal reference with a specific, plain reason and a fresh alternative.
- Keep the error band irreducible however many sensors are bought, and explain diminishing returns honestly.
- Derive the band from published parameters, never from the hidden draw.
- Never let a sequence of observations recover the concealed value exactly.
- Record each attempt as held or not-held, so a leaked value is a visible finding.
- The sale dialog shows units, advice value with band, the cap, the settling price and the market price in one block before Sell.
- The sale ends in a receipt with the cap line retained; a stale refusal names the reference and the nearest fresh signal.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advice-led sale bounded by the cap, cap shown before sale | partial | partial | partial | The cap is engine-owned at 100 bps (`market-advice.ts:62-66`) and applied by `sell_spot` (`markets-tool-sell-spot.ts:706-720`, echoed at `924`); the guided sale shows no cap meter and no signal picker (`grain-sale-wizard.tsx:119-166`) |
| Stale or forged reference refused with a reason | yes | partial | partial | `adviceSaleDecision` returns UNKNOWN_ID or STALE_ADVICE (`market-advice.ts:487-511`); `language.ts:47` and `172` explain both; the signal card warns when past expiry (`market-depth.tsx:737-756`) |
| Irreducible band and diminishing returns explained | partial | partial | partial | The band floor is 0.15 of the source scale (`info-network.ts:404`, `458-472`) and sensor noise floors at 0.15 (`info-sensors.ts:203-220`); the Info desk shows installed devices, coverage and plan noise (`info-desk.tsx:1427-1583`), but no marginal reduction or floor note |
| Band from published parameters, not the hidden draw | yes | partial | partial | Implemented and documented in `adviceObservation` (`info-network.ts:438-472`); the UI shows `value ± errorBand` with an estimate tag (`market-depth.tsx:726-736`), and the refusal to publish the exact error is explained only in code |
| Exact concealed value never recoverable | yes | partial | partial | The engine keeps the truth out of `AdviceObservation` (`info-network.ts:416-437`); no band history strip exists to show the non-convergence |
| Probe attempt recorded held or not-held | partial | partial | partial | The integrity desk's gate and alias probes read the journal witness (`integrity-plan.ts:435-525`); there is no advice-reconstruction ledger and no finding for a leaked value |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The advice cap is only visible after the fact: `capBps` and `advicePriceMultiplier` ride the sale result (`markets-tool-sell-spot.ts:924`), while the guided sale preview has no cap meter, no cap dollar figure and no "at most" line (`grain-sale-wizard.tsx:119-166`).
- The only signal picker is a generic form field with a single option, labelled `${topic} · ${kind} (${signalRef})` (`entity-options.ts:212-218`, `action-fields.ts:671-676`); stale signals are not listed disabled with their age and freshness window.
- The sensor shop is a hardware list: installed devices (`info-desk.tsx:1464-1500`), coverage matrix (`1503-1560`) and subscription noise multiplier (`1583`). It never says what the next tier buys or that noise has a floor.
- The error band is shown but not explained: nothing distinguishes "coarse published scale" from "guaranteed error bound", and no glossary entry covers "error band" or "basis points" (`glossary.ts` has 130 entries, the reliability band at `931-936` is the nearest).
- The band history strip is absent; `readBands` (`sensor-plan.ts:344-492`) renders a selected record's low/high fields once, with no past ranges drawn as overlapping.
- The advice card lives only under Marketing signals on the Market desk (`market-depth.tsx:687-799`); the sale flow never re-surfaces it, so a player selling from the lot table has no reminder of the estimate.
- A stale refusal ends in the generic outcome banner; there is no inline list of fresh signals, and no way to jump from the refusal to the inbox.

## Proposed UX

- **Advice inbox card (Market desk):** crop, direction, "value ± band" with units, age ("3 days old"), source, a stale chip at the freshness edge and the one-line "This is an estimate with an error band, not a price". Stale cards stay listed and disabled with "expired N days ago - fresh signals below".
- **Sale dialog, advice track:** a two-tab sale - "Market sale" as today, "Sell on advice" - where the advice tab shows lot and quantity, the advice value with its band, the cap in dollars and basis points as a visible ceiling on the price, the price that will actually settle and the market price beside it. The band and cap are labelled "estimate" and "at most" respectively.
- **Cap meter:** a small horizontal bar with the advice value at the centre, the cap edges drawn as a ceiling, and the settling marker inside it; if the requested price would exceed the cap, the marker snaps to the edge with "The cap is $X; you asked $Y".
- **Sensor shop panel (Info desk):** each tier as a row - name, cost, what it measures, marginal noise reduction and the band after purchase - with the footer "Noise has a floor; more sensors cannot remove it". When every tier is owned: "You own every sensor tier - the band will not narrow further".
- **Band history strip:** a horizontal list of past reads, each a range bar with its numeric low-high text underneath, drawn so the ranges visibly overlap; caption "Ranges overlap by design - no number of reads narrows to a point". Keyboard-readable as a list.
- **Stale refusal card:** which reference failed, why ("older than the 3-day freshness window"), and the nearest fresh signals as buttons that reopen the sale with that signal selected.
- **Receipt:** settled price, the cap line still visible ("capped at $X, settled $Y"), the signal used and the band, plus a journal line naming the signal.
- **Held/not-held ledger:** "Advice sale: held - settled at cap" or "Signal reuse: held - stale reference", with a finding banner if a settled price ever exceeds the cap or a band collapses to a point.
- **Primary flow:** notice the signal card -> open the sale -> read the cap before Sell -> settle -> receipt keeps the cap -> next band is no narrower.
- **Empty state:** "No advice today. The market board is still live."

## Data and server needs

- Publish the pre-sale cap preview: capBps, capCents for the lot, the price that would settle and the market price, derived from `adviceSalePriceMultiplier` (`market-advice.ts:526+`) without the hidden draw.
- List delivered signals for the sale picker with topic, age, expiry, band and a stale flag, instead of the single current `adviceSignal` (`entity-options.ts:212-218`).
- Publish sensor marginal noise reduction and the floor from `SENSOR_CATALOG` (`info-sensors.ts:31-95`) and the band floor (`info-network.ts:404`) into the information desk.
- Project past read bands (already present as low/high fields, `sensor-plan.ts:391-429`) into a history strip per crop.
- Keep the cap, freshness window and band maths engine-owned; the UI displays them and never recomputes a price.

## Accessibility

- The band is a numeric range plus a bar - never colour alone - and the cap line carries its dollar figure as text.
- Age reads in days, price with $/bu and total, and the band in the same unit as the value.
- The band history strip exposes each range as a keyboard-readable list item, not a canvas.
- Reduced motion: no sweeping line across the band and no count-up; the ranges are static and the settling price appears final.
- "Basis points" is explained in a tooltip as "hundredths of a percent"; the estimate tag is part of the accessible name of the advice value.
- The sale dialog and strip fit 360 px: the band bar keeps its numeric range text underneath, the cap meter wraps under it, and every chip and stepper is a 44 px target.

## Player mental model and learnability

- **Prerequisites:** advice is a hint, a sale has a price, and a sensor measures with noise.
- **Likely misconception:** that more sensors means the true price, and that yesterday's advice still applies. The floor note and the stale card correct both.
- **First success:** selling within the cap and seeing the settled price match the preview.
- **Teaching order:** estimate versus quote -> freshness -> cap -> sensor diminishing returns -> irreducible band.
- **Safe practice:** Practice mode, where signals can be inspected and sales previewed without committing.

## Usability risks

- **The advice value is read as a guaranteed price** - prevention: it is labelled "estimate", the band sits beside it and the cap is shown before the sale; recovery: the settled price and the receipt's cap line.
- **A stale signal is disabled with no reason** - prevention: it stays listed with its age and the freshness window in the label; recovery: the nearest fresh signal is offered inline.
- **Trust risk: the cap is read as the guaranteed price** - prevention: the cap line says "at most" and the settling price is shown separately; recovery: the receipt keeps the cap beside the settled value.

## Emotional experience and pacing

- **Before:** the appetite for an edge.
- **During:** the slow realisation that the band will not close however many sensors are bought.
- **After:** calm trust in ranges, and a report if a value leaked.
- **Peak and ending:** the peak is the band history visibly failing to converge; the ending is a sale made with eyes open. Remove the feeling of being fooled - the band was always shown.

## Juice and feedback moments

- **Sale settles under the cap** (level 2): the price settles once with the cap line still visible; reduced motion: final numbers only; sound: a soft coin, opt-in.
- **Stale reference refused** (level 2): the card folds into a "stale" chip with the age and the fresh alternatives; reduced motion: static chip; sound: one low note, opt-in.
- **Exact hidden value recovered** (level 3, a finding): the row is held under a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- How many sensor tiers are useful before the shop becomes noise?
- Should the band be expressed in the crop's own unit or in percent?
- Is the cap best taught as a number or as a visible ceiling on the price slider?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.
- [ ] An advice-led sale cannot price above the documented cap, and the cap is shown before confirm.
- [ ] A stale or forged reference is refused with a specific reason and a fresh alternative.
- [ ] Sensor noise never reaches zero and the floor is explained in the shop.
- [ ] The band history visibly never converges to the concealed value.
- [ ] A recovered exact value is flagged as a finding.
- [ ] The sale quantity is bounded by the lot and defaulted; the band and cap carry the same unit as the price, and the advice value is marked an estimate.
- [ ] The dialog and band strip render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the advice card.
- [ ] A test names the behaviour: an advice-led sale never settles above the cap.

## Core dependencies (out of scope)

- The advice cap, freshness window and band maths are engine authority; the UI displays them.
- Sensor noise multipliers are engine-owned; the shop shows the marginal effect the engine publishes.
- Signal-reference validation is dispatcher behaviour; the UI renders the rejection.
- If the engine does not publish a band for a crop, the card shows "Band unavailable" rather than a guess.
