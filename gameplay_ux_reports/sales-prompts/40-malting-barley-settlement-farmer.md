# Malting barley settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/40-malting-barley-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the malting gate is real in the engine (protein, moisture, germination, DON) and it settles through the specialty path, but the dashboard has no malting contract card, no spec bands, no germination read at all, and no claim status; a student meets the specs only as a failed delivery's error details.

## What the prompt asks for

- Three specs (protein, moisture, germination) as visible bands to aim for, not hidden numbers.
- Growing decisions (nitrogen rate, timing, harvest moisture) connected to the specs, so cause and effect is felt.
- Malting contract price and feed fallback side by side, with the premium or discount explicit.
- A claim status gate: claimable, not sampled, out of spec, contract full, window closed.
- Drying to the moisture band with a cost preview, and sampling before claiming.
- A settlement preview and ticket that name the spec that decided the price.
- Rotation memory as a visible note, not a hidden modifier.
- A quality report that marks each spec in band, marginal or out, with the cause.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Malting contract card (window, specs, premium) | no | partial | no | Terms exist for `malting_barley` (`specialty-contracts.ts:722`); `get_specialty_terms`/`get_quality_schedule` expose them as Manual tools (`quotes.ts:394`) |
| Protein spec shown | partial | partial | no | Protein line on a saleable lot (`lot-quality.ts:123-125`) and `proteinPct` on the lot view; the 9-12.5% band is never shown with it |
| Moisture spec shown | partial | partial | no | Moisture on lots and harvest rows (`harvest-attribution.ts:104-115`); the 13.5% malting limit appears only in a refusal payload (`markets-specialty.ts:1435-1448`) |
| Germination spec shown | no | no | no | No germination field anywhere in `src/_astro`; the engine gates on it (`crop-quality.ts:1968-1975`) |
| Cause note (N rate -> protein) | no | no | no | `proteinInputs` are persisted at fertilize (`crop-operations.ts:619-679`) but never projected; `crop-desk.tsx:1366` points at a "barley field read" that does not exist |
| Dry to the band with cost preview | partial | partial | no | Guided `Dry stored grain` -> `manage_storage` `dry_batch` (`storage.ts:1143-1230`) publishes `dryingCostCents`, `shrinkBushels`, `targetMoisturePct`; defaults to safe-storage moisture, not the malting max |
| Sample the lot | partial | partial | no | Guided `Sample a lot` (`action-catalog.ts:911-916`); `sample_lot` (`markets-specialty.ts:625`) |
| Claim status and reason | no | partial | no | The claim is decided inside `settle_specialty_contract` (`markets-specialty.ts:1468-1500`); no status chip exists before delivery |
| Malting vs feed prices side by side | partial | partial | no | Feed/spot prices on the Market desk; malting premium is $1.50/bu (`market-sale-paths.ts:733`) shown only via `get_quality_schedule` |
| Settlement ticket names the deciding spec | partial | partial | no | Dry-run ticket on `settle_specialty_contract` labelled `Specialty path` (`settlement-preview.ts:405`); details carry `maltingSpecsMet` and `maltingSettlementCents` (`markets-specialty.ts:1555-1585`) |
| Rotation memory note | no | no | no | Engine note only in harvest logic (`crop-completion-harvest.ts:972-1011`); no UI field |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- Germination is the one spec a player can never see, even though it is the most common reason a lot falls to feed (`crop-quality.ts:1968-1975`).
- Protein appears as a bare `12.9%` with no band, no state word and no consequence; the player cannot tell good from bad without memorising 9-12.5.
- The malting band, the feed fallback and the premium are three separate places at best, and none of them sit on the lot.
- The malting contract can only be signed through a Manual specialty tool, so the guided loop `grow -> dry -> sample -> claim` has no first step.
- The N-rate-to-protein link exists in state but is never shown; the crop desk even refers to a barley read that is not implemented.
- Drying is disconnected from the contract: the target defaults to safe storage and the dialog never says the malting max is 13.5%.
- A refusal (`MALTING_SPEC_REQUIRED`) carries the whole spec band, but only after the player has already committed to the delivery dialog.
- The settlement ticket is generic; `maltingSpecsMet` is not a cents key, so it never appears on the receipt.

## Proposed UX

- **Barley lot quality card (Crops desk, lot detail).** Three horizontal bands with a marker: `Protein 12.9% - above the 12.5% malting max`, `Moisture 13.1% - in band (max 13.5%)`, `Germination 96% - in band (min 95%)`. Each band has one `what moves this` hint (`nitrogen rate and timing`, `harvest moisture and drying`, `storage heat and rotation`) and a cause note when out (`High nitrogen 140 lb/ac pushed protein to 13.1%`). State words: `in band`, `marginal`, `out`.
- **Malting contract card (Market desk).** `Malting contract · window to day 240`, `$7.20/bu vs feed $6.10 · +$1.10/bu premium`, the three specs, and a `your barley qualifies` / `not sampled yet` badge. Primary verb `Sign contract`.
- **Claim panel.** A status chip (`claimable`, `not sampled`, `out of spec`, `window closed`), the gate reason in one sentence and the enabling action (`Request sample`, `Dry barley`, `Sell as feed`).
- **Drying dialog.** Target moisture bounded (floor to wet-grain limit, step 0.1, default 13.5 for a malting contract) with the cost updating live and a note `over-drying below 12% wastes $X and earns nothing`.
- **Settlement preview.** Two columns, `Malting` and `Feed`, with quantity, price, premium or discount and net; the difference highlighted and summarised in words: `Malting pays $2,300 more than feed for this lot.` Specs used are the formal sample's; an unsampled lot shows `estimate from the quality report` on each figure.
- **Settlement ticket.** Basis (malting or feed), quantity, price, premium or discount, net, the spec results that decided it, and `Back to the quality report`.
- **Primary flow:** Crops > barley lot -> quality card -> dry/sample -> Market > Malting contract -> claim -> preview -> ticket.
- **Empty state:** `No barley lot yet. Malting contracts open after planting; feed value is always available.`

## Data and server needs

- Publish `germinationPct` on the saleable lot and harvest-lot views (the engine stores it; `crop-quality.ts:1626` reads it at every outlet).
- Publish the malting spec band as one typed object: protein `{min 9, max 12.5}`, moisture max 13.5, germination min 95 (`crop-quality.ts:1908`, `markets-specialty.ts:1435-1448`), plus the DON reject threshold (`crop-quality.ts:1911`).
- Project `proteinInputs` (nitrogen rate, timing, soil N supply, protein) with the field, and the rotation-memory note from harvest.
- A typed malting lot view: `grade`, `specsMet`, `missingSpec`, `reason`, `premium`, `feedPrice`, `maltingPrice`, `windowDay`, `contractId` - the fields `maltingContractClaimStatus` and `maltingBarleySettlementCents` already return (`specialty-contracts.ts:450-525`).
- Guided actions for signing the malting contract and requesting the sample, reusing `sign_specialty_contract` and `sample_lot`.
- Redaction: publish the band and the outcome; keep the buyer's internal quality draw hidden.

## Accessibility

- Keyboard path from the crop lot to the quality report, claim and settlement preview; dialogs trap focus.
- Spec bands use text and pattern (`in band`, `above`, `below`), not only green/red.
- All prices show unit and tabular figures; protein and moisture always carry `%`, and germination carries `%`.
- The two-price comparison has a text summary line, not just two coloured columns.
- Reduced motion disables the band-fill animation.
- At 360 px each band keeps its label, value and state word on one wrapped row; the two-price comparison stacks its columns; no horizontal overflow.
- Axe is clean with the claim panel open; each band's accessible name carries the number and the state (`Protein 13.1%, above the 12.5% maximum`), and the claim chip's text matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student can grow barley, read a lot quality card and dry grain.
- **Likely misconception:** a barley lot is malting or feed by luck. Protein, moisture and germination come from nitrogen, timing and drying decisions the player makes.
- **First success:** grow a barley crop, read the three bands, dry to the moisture band, sample and claim a contract with the premium shown against feed.
- **Teaching order:** moisture band, feed fallback, protein, germination, sampling, claiming, rotation memory.
- **Safe practice:** the first barley crop sells as feed; the malting contract arrives with one spec band (moisture); the feed fallback is always one click away.

## Usability risks

- **Claiming without a lab sample** - prevention: the claim panel shows `not sampled` as a blocked state; recovery: `Request sample` from the same panel.
- **Ignoring protein over the maximum** - prevention: the band marks `above`, with a cause note; recovery: `Sell as feed` or `See next season's nitrogen plan`.
- **Delivering wet barley** - prevention: `Moisture 15.2% is above the 13.5% contract max`; recovery: `Dry barley` with the cost before confirming.
- **Trusting a claim as guaranteed** - prevention: the chip names the gate reason; recovery: the ticket states the spec result that decided the price.
- **A spec with no sample read as in band** - prevention: an unsampled lot shows `not sampled - estimate` on every band, never a passing marker; recovery: `Request sample` from the claim panel.
- **The moisture max read as a target to beat by a wide margin** - prevention: the band shows the in-band span, not just the maximum; recovery: the drying preview shows the cost for each target so over-drying is visibly wasteful.
- **Trust risk: a drying cost estimate read as settled** - prevention: the cost is tagged estimate until the work order posts; recovery: the journal line shows the final drying charge.

## Emotional experience and pacing

- **Before:** ambition to grow a premium crop.
- **During:** careful agronomy - the bands give feedback while the crop is still growing.
- **After:** pride on a malting settlement; a constructive lesson when the lot settles at feed.
- **Peak and ending:** the claim result is the peak; the two-price settlement comparison is the ending. Remove blame: the cause note explains the spec.

## Juice and feedback moments

- **Spec band marker** (level 1): the marker slides inside the band with a text state; reduced motion: instant marker; sound: none.
- **Quality report cause note** (level 1): the cause line appears under the failed spec; reduced motion: same; sound: none.
- **Claim outcome** (level 3, milestone): the claim chip resolves to claimable or out of spec with the reason; reduced motion: static chip; sound: none.
- **Settlement comparison** (level 2): malting and feed columns align and the difference is highlighted; reduced motion: table only; sound: a barley rattle, opt-in.

## Open questions

- Do students connect nitrogen decisions to protein after one season?
- Is the feed fallback reassuring or a discouraging default?
- Should rotation memory be a warning before planting rather than a note after settlement?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see protein, moisture and germination for a barley lot and understand which band each is in.
- [ ] Nitrogen, timing and drying decisions visibly change the predicted and actual specs.
- [ ] The malting and feed prices are shown together before the player claims or sells.
- [ ] An in-spec lot settles at the malting price, and an out-of-spec lot settles at feed, each with a reason.
- [ ] The settlement ticket reconciles to the preview and states the spec result that decided the price.
- [ ] The claim gate cannot be bypassed by a caller-supplied status; the UI offers only valid actions.
- [ ] A rejected claim leaves the lot sellable at feed and explains the next action.
- [ ] No raw tool name, JSON, lot id or contract id appears on the quality report, contract card or ticket; the lot is named by variety and quantity.
- [ ] Each spec band shows its number, state word and band; an unsampled spec says `not sampled - estimate` and never shows a passing state.
- [ ] A test names the claim gate: a lot with a missing sample or an out-of-band spec cannot settle at the malting price.

## Core dependencies (out of scope)

- The exact protein/moisture/germination bands, malting premium and feed discount are catalog and engine values (`crop-quality.ts:1908`, `market-sale-paths.ts:733-734`); the UI displays them.
- Nitrogen-to-protein and rotation-memory models are engine calibration; the UI only shows their reported effects.
- Lab sampling turnaround and drying physics are engine rules.
- Maltster contract quotas and buyer-specific specs depend on the contract model; the UX assumes they arrive as published terms.
