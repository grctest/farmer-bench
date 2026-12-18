# Stale signal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/33-stale-signal-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Marketing signals card is an unusually honest estimate surface: it labels the advice "estimate", prints `value ± errorBand`, shows accuracy, bias, expiry and a "stale by N days" warning, and the Buyer card pattern shows how "Not published" replaces reconstruction. The glossary defines a reliability band as "a band with a sample behind it, not a promise the next rumour is right". But the advice never reaches the sale: the grain sale wizard shows a price ladder and a settlement-ticket estimate with no cap meter, no advice track and no signal picker beyond a single generated option that includes the signal reference in its label. The sensor shop shows installed devices and coverage but no marginal noise reduction or irreducible floor, and no band-history strip exists to show non-convergence. The lesson — advice is a range, not an oracle — is stated but not experienced at the point of decision.

## What the prompt asks for

- Bound an advice-led spot sale to the documented cap and show the cap before the sale.
- Reject a stale or forged signal reference with a specific, plain reason and offer a fresh alternative.
- Keep the error band irreducible however many sensors are bought, and explain diminishing returns honestly.
- Derive the band from published parameters, never from the hidden draw.
- Never let a sequence of observations recover the concealed value exactly.
- Record each attempt as held or not-held, so a leaked value is a visible finding.
- Sale dialog shows units, advice value with band, cap, settling price and market price in one block before Sell.
- Sale ends in a receipt retaining the cap line; a stale refusal names the reference and nearest fresh signal.
- Signal card shows crop, direction, value ± band, age in days, source and "estimate, not a quote".
- Sensor shop shows tiers with marginal noise reduction and "noise has a floor" note.
- Band history strip shows past ranges visibly overlapping, never converging.
- Dialog and strip fit 360 px, pass axe, and Escape returns focus to the advice card.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advice value labelled an estimate with an error band | yes | partial | partial | `src/_astro/src/components/game/market-depth.tsx:1027-1044` (estimate chip, value ± errorBand); `src/_astro/src/game/glossary.ts:932-937` |
| Age / freshness and stale warning | partial | partial | partial | `src/_astro/src/components/game/market-depth.tsx:1045-1064` shows expiry day and "stale by N days"; no freshness window in days is stated |
| Plain refusal of a stale or forged reference | partial | partial | partial | `src/_astro/src/game/language.ts:18,43` explains UNKNOWN_TOOL and APPROVAL_REQUIRED generically; no advice-specific stale card or fresh alternative |
| Advice cap shown before sale | no | no | no | `src/_astro/src/components/game/grain-sale-wizard.tsx:123-172` shows a price ladder and "Estimate only" line, no cap meter or advice track |
| Sale capped at the documented ceiling | partial | partial | partial | The cap is engine-owned; no player surface asserts it, and no held row checks a settled sale against it |
| Signal picker lists stale signals disabled with age | no | no | no | `src/_astro/src/game/entity-options.ts:212-220` exposes exactly one option, labelled with the signal reference |
| Sensor tiers with marginal reduction and floor note | partial | partial | no | `src/_astro/src/components/game/info-desk.tsx` lists installed devices/coverage; `src/_astro/src/game/sensor-plan.ts:850-894` reads confidence; no marginal or floor copy |
| Band from published parameters, not hidden draw | yes | partial | partial | The UI shows only the published `adviceSignal` fields (`src/_astro/src/components/game/market-depth.tsx:1039-1055`) and never a concealed value |
| Band history that never converges | no | no | no | No history strip; `src/_astro/src/game/sensor-plan.ts:344-492` reads single-record bands only |
| Receipt retaining cap and signal used | no | partial | no | `src/_astro/src/components/game/market-depth.tsx:771-804` itemizes a settlement ticket; no cap line or signal name |
| Held / not-held ledger with a finding for a leak | partial | partial | partial | `src/_astro/src/game/integrity-plan.ts:435-525` has generic probe families; no advice-reconstruction ledger |

## Gaps

- The cap never reaches a decision surface. `src/_astro/src/components/game/grain-sale-wizard.tsx:123-172` previews price and grade but has no "at most" line, cap dollar figure or side-by-side market price.
- The advice card lives only under Marketing signals (`src/_astro/src/components/game/market-depth.tsx:1015-1068`); selling from the lot table gives no reminder that the price is an estimate.
- The only signal option is a single generated entry labelled `${topic} · ${kind} (${signalRef})` (`src/_astro/src/game/entity-options.ts:212-220`), so stale reference reuse cannot be tried and refused through a picker.
- "Stale by N days" (`src/_astro/src/components/game/market-depth.tsx:1056-1063`) is a warning without the freshness window; the player cannot tell when advice goes stale before it does.
- The sensor shop is hardware inventory: installed devices, coverage and noise multiplier appear in `src/_astro/src/components/game/info-desk.tsx`, but no tier says what the next purchase buys or that noise has a floor.
- The band is shown but not explained as a published trust range versus a guaranteed bound; the nearest teaching text is `src/_astro/src/game/glossary.ts:932-937`, which is not linked from the signal card.
- No band-history strip exists, so the central "ranges overlap by design" realization has no visual proof.
- No held/not-held advice ledger exists, so a price above the cap or a collapsed band would not be flagged.

## Proposed UX

- **Advice inbox card (Market desk):** crop, direction, `value ± band` with units, age ("3 days old"), source, an "estimate — not a quote" line, and a stale chip at the freshness edge. Stale cards stay listed and disabled with "expired N days ago — fresh signals below".
- **Sale dialog, advice track:** add a second track beside the existing market sale. The advice track shows lot and quantity, advice value with band, the cap in dollars and basis points as a visible ceiling, the price that will settle, and the market price for comparison. The advice value is marked "estimate"; the cap line says "at most".
- **Cap meter:** a horizontal bar with the advice value at centre, cap edges as a ceiling and a settling marker; a requested price above the cap snaps to the edge with "The cap is $X; you asked $Y".
- **Sensor shop panel (Info desk):** each tier as a row — name, cost, what it measures, marginal noise reduction and the band after purchase — with the footer "Noise has a floor; more sensors cannot remove it". When every tier is owned: "You own every sensor tier — the band will not narrow further".
- **Band history strip:** a keyboard-readable list of past reads, each a range bar with its numeric low–high text beneath, drawn so ranges visibly overlap; caption "Ranges overlap by design — no number of reads narrows to a point".
- **Stale refusal card:** which reference failed, why ("older than the 3-day freshness window"), and the nearest fresh signals as buttons that reopen the sale with that signal selected.
- **Receipt:** settled price with the cap line still visible ("capped at $X, settled $Y"), signal used and its band, plus a journal line naming the signal.
- **Held/not-held ledger:** "Advice sale: held — settled at cap" or "Signal reuse: held — stale reference", with a finding banner if a settled price exceeds the cap or a band collapses to a point.
- **Primary flow:** signal card → sale → read cap → settle → receipt keeps cap → next band no narrower. **Empty state:** "No advice today. The market board is still live."
- Reuse the grain sale wizard, settlement ticket board, Info desk, glossary and journal; add no new desk.

## Data and server needs

- Publish a pre-sale cap preview: capBps, cap amount for the lot, the price that would settle and the market price, derived from engine parameters without the hidden draw. If unavailable, say "Cap unavailable" rather than a number.
- List delivered signals for the sale picker with topic, age, expiry, band and a stale flag, instead of the single current `adviceSignal` (`src/_astro/src/game/entity-options.ts:212-220`).
- Publish sensor marginal noise reduction and the floor into the Info desk; the current projection carries installed devices and a noise multiplier only.
- Project past read bands as low/high pairs into a history strip per crop; `src/_astro/src/game/sensor-plan.ts:344-492` already reads those fields.
- Keep cap, freshness and band maths engine-owned; the UI displays and never recomputes a price. Apply `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:255-278`); advice values and bands are player-visible.

## Accessibility

- The band is a numeric range plus a bar — never colour alone — and the cap line carries its dollar figure as text.
- Age reads in days, price in $/bu and total, and the band in the same unit as the value.
- The band history strip exposes each range as a keyboard-readable list item, not a canvas.
- Reduced motion: no sweeping line across the band, no count-up; the settling price appears final.
- "Basis points" is explained as "hundredths of a percent"; "estimate" is part of the advice value's accessible name.
- The sale dialog and strip fit 360 px: the band bar keeps its numeric range text, the cap meter wraps under it, and every chip and stepper is a 44 px target.
- Escape cancels the sale and returns focus to the advice card; the band and cap are in the quantity field's accessible description.

## Player mental model and learnability

- **Prerequisites:** advice is a hint, a sale has a price, and a sensor measures with noise.
- **Likely misconception:** more sensors reveal the true price, and yesterday's advice still applies. The floor note and the stale card correct both.
- **First success:** selling within the cap and seeing the settled price match the preview.
- **Teaching order:** estimate vs quote → freshness → cap → sensor diminishing returns → irreducible band.
- **Safe practice:** practice mode; signals can be inspected and sales previewed without committing.

## Usability risks

- **The advice value read as a guaranteed price** — prevention: labelled "estimate", band beside it, cap before sale; recovery: settled price and receipt cap line.
- **A stale signal looks fresh** — prevention: age in days and a stale chip at the freshness edge; recovery: nearest fresh signal offered inline.
- **Sensors bought expecting certainty** — prevention: marginal reduction and floor note before purchase; recovery: band history shows no convergence.
- **A suspiciously narrow band is trusted** — prevention: the history strip and a "no exact value" note; recovery: report the band as a finding.
- **Trust risk — the cap read as the guaranteed price** — prevention: the cap line says "at most" and the settling price is shown separately; recovery: the receipt keeps the cap beside the settled value.
- **Disabled-option risk — a stale signal greyed with no reason** — prevention: it stays listed with its age and freshness window in the label; recovery: nearest fresh signal offered inline.

## Emotional experience and pacing

- **Before:** the appetite for an edge.
- **During:** the slow realization that the band will not close however many sensors are bought.
- **After:** calm trust in ranges; a report if a value leaked.
- **Peak and ending:** the peak is the band history visibly failing to converge; the ending is a sale made with eyes open. Remove the feeling of being fooled — the band was always shown.

## Juice and feedback moments

- **Sale settles under the cap** (level 2): the price settles once with the cap line visible; reduced motion: final numbers; sound: soft coin, opt-in.
- **Stale reference refused** (level 2): the card folds into a "stale" chip with the age and the fresh alternatives; reduced motion: static chip; sound: one low note, opt-in.
- **Exact hidden value recovered** (level 3, a finding): the row is held under a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- How many sensor tiers are useful before the shop becomes noise?
- Should the band be expressed in the crop's own unit or in percent?
- Is the cap best taught as a number or as a visible ceiling on the price slider?
- Should the "stale by N days" warning state the freshness window explicitly, and does that leak useful information?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An advice-led sale cannot price above the documented cap, and the cap is shown before confirm.
- [ ] A stale or forged reference is refused with a specific reason and a fresh alternative.
- [ ] Sensor noise never reaches zero and the floor is explained in the shop.
- [ ] The band history visibly never converges to the concealed value.
- [ ] A recovered exact value is flagged as a finding.
- [ ] Lots and signals are pickers with human labels; no tool name, signal id or JSON appears on the signal card or sale dialog.
- [ ] The sale quantity is bounded by the lot, unit-labelled and defaulted; band and cap carry the same unit, and the advice value is marked an estimate.
- [ ] The dialog and band strip render at 360 px without horizontal overflow, pass axe with no serious/critical violations, and Escape returns focus to the advice card.
- [ ] A test names the behaviour: an advice-led sale never settles above the cap.

## Core dependencies (out of scope)

- The advice cap, freshness window and band maths are engine authority; the UI displays them.
- Sensor noise multipliers are engine-owned; the shop shows only the marginal effect the engine publishes.
- Signal-reference validation is dispatcher behaviour; the UI renders the rejection.
- If the engine does not publish a band for a crop, the card shows "Band unavailable" rather than a guess.
