# Malting barley settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/40-malting-barley-settlement-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The client reads the exact facts a malting claim needs — moisture with a warning above 15% (`lot-quality.ts:94-116`), protein (`:125-126`), test weight (`:119-122`), inspection gauges with honest scales (`:277-331`) and a buyer net estimate tagged `estimate` (`:32`, `:340-363`). There is even a language line for a buyer that needs malting-grade specs (`language.ts:738`). But there is no malting contract card, no claim-status gate, no three-band quality report with causes, no malting-versus-feed price comparison and no rotation-memory note. Protein is explicitly said to live on the barley field read, not the sale view (`crop-desk.tsx:1373`), so the player cannot connect growing decisions to the settlement in one place.

## What the prompt asks for

- Make protein, moisture and germination visible as bands the player can aim for.
- Connect nitrogen, timing and harvest moisture to the specs.
- Show malting contract and feed prices side by side with premium or discount explicit.
- Make claim status a readable gate: claimable, not sampled, out of spec, contract full, window closed.
- Teach that quality is grown and remembered; a bad lot is a lesson.
- Provide a quality report, contract card, claim panel, settlement preview and ticket.
- Preview forecast band, drying cost and both settlement prices before commitment.
- Never hide the failing spec, the feed alternative or a previous crop's effect.
- Give AI mode a quality trace of nitrogen, harvest moisture and claim outcome.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot quality facts (moisture, protein, test weight) | partial | partial | no | `lot-quality.ts:94-126`; `protocol.ts:1164` saleable lot view |
| Inspection gauges with honest bands | partial | partial | no | `lot-quality.ts:277-331` (moisture `:290-295`, test weight `:300-311`) |
| Quality line tagged estimate | yes | yes | no | `lot-quality.ts:32`, `:340-363` |
| Germination spec | no | no | no | No germination field in `lot-quality.ts`; buyer spec only in `language.ts:738` |
| Three spec bands with in-band / marginal / out + cause | no | no | no | Quality lines have tones and reasons for moisture/grade `:94-155`, not band markers |
| Malting contract card with window and premium | no | no | no | No malting view; `market-desk.tsx` has no contract-product card |
| Claim status gate and reason | no | no | no | No claim state; `action-catalog.ts:915-919` only samples lots |
| Malting vs feed two-price comparison | no | no | no | Generic net estimate per buyer `lot-quality.ts:340-363`; no side-by-side prices |
| Drying action with cost preview | no | no | no | Drying charge labelled in `settlement-preview.ts:395`; no dry action preview |
| Protein cause note / rotation memory | no | no | no | `crop-desk.tsx:1373` says protein is on the field read, not this view |
| Settlement ticket naming deciding spec | partial | partial | no | Generic receipt `action-dialog.tsx:969-1129`; protein glossary `settlement-preview.ts:412-413` |
| AI quality trace | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool `:332`; no spec payload |

## Gaps

- Germination is not published at all. `lot-quality.ts` covers moisture, protein, test weight, grade and mycotoxin risk (`:94-235`) but has no germination field, so the third spec cannot be shown.
- Specs are lines, not bands. Quality rows carry a tone and a reason (`lot-quality.ts:94-155`) but no target band, marginal zone or "what moves this" hint tied to nitrogen.
- There is no contract card or claim gate. The only quality-adjacent actions are `sample_lot` (`action-catalog.ts:915-919`) and a language refusal (`language.ts:738`), so a player cannot see claimable / not sampled / out of spec / window closed.
- No two-price comparison exists. `buyerNetEstimate` shows one buyer's net (`lot-quality.ts:340-363`); the malting and feed nets cannot be seen together.
- Cause and rotation memory are absent. `crop-desk.tsx:1373` explicitly defers protein to the field read, so the lot settlement cannot explain what a previous crop did.
- The receipt is generic (`action-dialog.tsx:969-1129`) and cannot name the deciding spec or guarantee it matches the preview.
- The AI trace prints a raw tool (`decision-trace-panel.tsx:332`) with no nitrogen or spec payload.

## Proposed UX

- **Quality report** on the barley lot: three horizontal spec bands — protein (target band), moisture (max), germination (min) — each with a marker, an `in band / marginal / out` word, a "what moves this" hint and a cause note (`High nitrogen 140 lb/ac pushed protein to 13.1%`). An unsampled lot reads `not sampled - estimate` on every band, never a passing marker.
- **Contract card** on the Market board during the window: malting price, feed price, premium per bushel, window countdown, specs and a `your barley qualifies` badge; when closed, a `window closed on day 240` row.
- **Claim panel**: claim-status chip with reason and enabling action — `not sampled -> Request sample`, `protein 13.1% > 12.5% -> Sell as feed / See next season's nitrogen plan`, `moisture 15.2% -> Dry barley with cost`.
- **Planning step**: nitrogen and timing chosen from bounded ranges with the spec forecast band updating; no spec value is typeable.
- **Settlement preview** reusing the shared deal block: quantity, malting price, feed price, premium/discount per bushel and both nets before `Claim` or `Accept feed`; unsampled figures carry `estimate from the quality report`.
- **In-dialog ticket**: malting or feed basis, quantity, price, premium/discount, net and the spec results that decided it, with `Do another lot` / `Done`.
- **Rotation memory** appears as a note on the quality report, not a hidden modifier (`This lot was grown after barley - germination lowered`).
- **Empty state**: `No barley lot yet. Malting contracts open after planting; feed value is always available.`
- **Manual**: keep lot-quality, sampling, drying and sale forms; render the same bands and two-price table from published data.
- **AI cockpit**: a quality trace — nitrogen decision, harvest moisture, spec result, claim outcome — with each spec and price inspectable.

## Data and server needs

- Publish germination, protein and moisture as bounded bands with target/min/max, a state word and a cause string; today only some are published (`lot-quality.ts:94-155`).
- Publish a malting contract view with window, specs, premium, feed fallback and a claim status with reason and enabling tool.
- Publish a drying quote with cost before confirmation and a final posted charge; publish the forecast band as an estimate distinct from the formal sample.
- Publish rotation-memory and nitrogen-to-protein effects as readable cause notes; do not let the UI infer them.
- Redaction: buyer-specific contract terms are farm-private; keep them out of shared leaderboards and compare views.

## Accessibility

- Keyboard path from lot to quality report, claim and settlement preview; dialogs trap focus and Escape returns to the claim panel.
- Spec bands use text and pattern (`in band`, `above`, `below`), not only green/red.
- Prices show units and tabular figures; protein and moisture carry `%`, germination carries `%`.
- The two-price comparison has a text summary (`Malting pays $2,300 more than feed for this lot`).
- Reduced motion disables band-fill animation.
- At 360 px the three bands keep label, value and state word on one wrapped row, the two-price columns stack, and there is no horizontal overflow.
- Axe is clean for serious/critical with the claim panel open; each band's name carries number and state (`Protein 13.1%, above the 12.5% maximum`), and drying cost and both prices are read with units.

## Player mental model and learnability

- **Prerequisites:** the student can grow barley, read a lot quality card and dry grain.
- **Likely misconception:** a lot is malting or feed by luck. Protein, moisture and germination come from nitrogen, timing and drying decisions.
- **First success:** grow a barley crop, read the three bands, dry to the moisture band, sample and claim a contract with the premium shown against feed.
- **Teaching order:** moisture band, feed fallback, protein, germination, sampling, claiming, rotation memory.
- **Safe practice:** the first barley crop sells as feed; the contract arrives with one band; feed is always one click away.

## Usability risks

- **Claiming without a lab sample** - prevention: claim panel shows `not sampled` as a blocked state; recovery: `Request sample` from the same panel.
- **Ignoring protein over the maximum** - prevention: report marks each spec with a state and cause; recovery: `Sell as feed` or `See next season's nitrogen plan`.
- **Delivering wet barley** - prevention: `Moisture 15.2% is above the 13.5% contract max`; recovery: `Dry barley` with cost before confirming.
- **Trusting a claim as guaranteed** - prevention: claim chip names the gate reason; recovery: ticket states the spec result that decided price.
- **A spec with no sample read as in-band** - prevention: unsampled lots say `not sampled - estimate` on every band; recovery: `Request sample` from the claim panel.
- **The moisture max read as a target to beat** - prevention: the band shows the in-band span, not just the maximum; recovery: drying preview shows cost per target so over-drying is visibly wasteful.
- **A drying cost estimate read as settled** - prevention: tagged `estimate` until the work order posts; recovery: journal line shows the final charge.

## Emotional experience and pacing

- **Before:** ambition to grow a premium crop.
- **During:** careful agronomy - bands give feedback while the crop is still growing.
- **After:** pride on a malting settlement; a constructive lesson when it settles at feed.
- **Peak and ending:** claim result is the peak; two-price comparison is the ending. Remove blame - the cause note explains the spec.

## Juice and feedback moments

- **Spec band marker** (level 1): marker slides inside the band with a text state; reduced motion: instant marker; sound: none.
- **Quality cause note** (level 1): cause line appears under the failed spec; reduced motion: same; sound: none.
- **Claim outcome** (level 3): chip resolves to claimable or out of spec with reason; reduced motion: static chip; sound: none.
- **Settlement comparison** (level 2): malting and feed columns align and the difference is highlighted; reduced motion: table only; sound: barley rattle, opt-in.

## Open questions

- Do students connect nitrogen decisions to protein after one season?
- Is the feed fallback reassuring or a discouraging default?
- Should rotation memory be a warning before planting rather than a note after settlement?

## Acceptance criteria

- [ ] A student can see protein, moisture and germination for a lot and know which band each is in.
- [ ] Nitrogen, timing and drying decisions visibly change predicted and actual specs.
- [ ] Malting and feed prices are shown together before claim or feed acceptance.
- [ ] An in-spec lot settles at malting price and an out-of-spec lot at feed, each with a reason.
- [ ] The ticket reconciles to the preview and names the deciding spec.
- [ ] The claim gate cannot be bypassed by a caller-supplied status.
- [ ] A rejected claim leaves the lot sellable at feed and explains the next action.
- [ ] Rotation memory is visible as a note on the quality report.
- [ ] No raw tool name, JSON, lot id or contract id appears; the lot is named by variety and quantity.
- [ ] Target moisture is bounded, %-labelled and defaulted to the contract max, with drying cost shown before confirming.
- [ ] Each band shows number, state word and band; an unsampled spec says `not sampled - estimate` and never shows passing.
- [ ] The preview shows both prices, premium/discount and both nets before commitment.
- [ ] The settlement ends on an in-dialog ticket that reconciles to the preview and names the deciding spec.
- [ ] A test names the claim gate: a missing sample or out-of-band spec cannot settle at malting price.

## Core dependencies (out of scope)

- Exact protein/moisture/germination bands, malting premium and feed discount are catalog and engine values; the UI displays them.
- Nitrogen-to-protein and rotation-memory models are engine calibration; lab sampling turnaround and drying physics are engine rules.
- Maltster quotas and buyer-specific specs depend on the contract model. A typed claim/status and germination read model must exist before the gate can be shown; until then the UI says "not published" rather than implying a pass.
