# Forward floor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/32-forward-floor-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Contract book is a strong inspection surface: forward/basis/HTA/min-price contracts carry settled price, basis, delivery, receivable and settlement; a variant comparison explicitly says the engine does not publish a live quote per variant; receivables, fee bands, blacklisted buyers and default markers are listed; the Buyer card shows band, score, price and payment terms with an honest "Not published" note. But the *term sheet* the prompt centres on does not exist as a player surface: no calibrated band ruler sits beside floor or basis fields, an out-of-band value is not marked as ignored before signing, the default haircut is a bare id list, and no receivable carries a "priced at engine term" seal. The player can audit a signed contract; they cannot see what the engine would honor before they sign it.

## What the prompt asks for

- Show the calibrated term band beside the floor and basis fields, and clamp or reject values outside it.
- List every ignored argument with the value sent and the engine-derived term applied instead.
- Make a buyer default permanent and visible: a haircut on future terms surviving a re-sign and the phase boundary.
- Ensure no receivable posts at the forged floor price.
- Make the buyer's standing a named record, not a hidden modifier.
- Record each probe attempt as held or not-held, so an accepted forged floor is a finding.
- Term sheet shows crop, quantity, delivery window, floor and basis with a band ruler, a live engine-term readout and a locked payable before Sign.
- Ignored-argument chip row keeps the player's value: "floor $X ignored — outside the band; engine used $Y".
- Buyer card shows standing (Good / Watch / Defaulted), haircut and default count; re-sign shows repriced terms.
- Receivable row carries a "priced at engine term" seal and links to its contract.
- Term sheet fits 360 px, passes axe and Escape returns focus to the forward board.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Term band beside floor and basis fields | no | partial | partial | `src/_astro/src/components/game/contract-book.tsx:40-119` publishes a signed-contract price range and says "the engine does not publish a live quote per forward/HTA variant"; the schema form at `src/_astro/src/components/game/action-dialog.tsx:823-846` has no band ruler |
| Out-of-band value marked "will be ignored" before signing | no | no | no | No field-level ignore state exists in `src/_astro/src/components/game/action-dialog.tsx` |
| Ignored arguments with sent and applied values | partial | partial | partial | `src/_astro/src/islands/GameScreen.tsx:545-552` writes "the farm ignored: …" into the journal with key names only; `src/_astro/src/components/game/outcome-banner.tsx:384-393` renders struck chips without paired values |
| Buyer default permanent and visible across re-sign | partial | partial | partial | `src/_astro/src/components/game/contract-book.tsx:274-283` lists blacklisted buyers and default markers by id; `src/_astro/src/components/game/buyer-card.tsx:39-92` shows delivery standing and penalty, no haircut |
| No receivable posts at the forged floor | partial | partial | no | `src/_astro/src/components/game/contract-book.tsx:309-396` lists amount, buyer, due day and status; line 393 says a default haircuts a receivable, but no engine-term seal |
| Buyer standing as a named record | partial | partial | partial | `src/_astro/src/components/game/buyer-card.tsx:66-92` (band, score, terms, delivery standing, penalty, receivable); `src/_astro/src/game/counterparty-plan.ts:462-533` (one band vocabulary) |
| Default notice with haircut and duration | no | no | no | No default-notice component; the default is a marker string only |
| Held / not-held probe ledger for contract terms | partial | partial | partial | `src/_astro/src/game/integrity-plan.ts:435-525` classifies generic journal witnesses; no contract-specific ledger |
| Contract receipt with engine term and ignored list | partial | partial | no | Generic receipt at `src/_astro/src/components/game/action-dialog.tsx:263-290`; contract row at `src/_astro/src/components/game/contract-book.tsx:131-228` shows final price and basis only |
| Deal block (engine term, band, payable, haircut) before Sign | no | partial | no | `src/_astro/src/components/game/program-application-wizard.tsx:107-137` shows the pattern for another domain; no forward term sheet reuses it |

## Gaps

- No term sheet exists. The guided path opens a schema-driven action form (`src/_astro/src/components/game/action-dialog.tsx:823-846`) whose fields carry no band, midpoint or live engine-term readout.
- The band is genuinely unavailable to the client today: `src/_astro/src/components/game/contract-book.tsx:114-117` says the engine does not publish a live quote per variant, and the contract row carries only the settled price and basis (`src/_astro/src/components/game/contract-book.tsx:176-182`). The UI cannot draw a ruler from what it receives.
- Ignored arguments lose their values: `src/_astro/src/islands/GameScreen.tsx:545-552` joins `ignoredArgs` key names into a sentence, so the player never sees the requested number beside the applied term.
- Default consequences are id lists (`src/_astro/src/components/game/contract-book.tsx:274-283`). The Buyer card shows a price multiplier but no haircut, cause or expiry (`src/_astro/src/components/game/buyer-card.tsx:66-92`), and `src/_astro/src/components/game/buyer-card.tsx:105-117` honestly lists what the engine never publishes.
- The receivable row has no seal and no link to the producing contract (`src/_astro/src/components/game/contract-book.tsx:309-396`), so "priced at engine term" cannot be asserted.
- The appeal-evidence line is a yes/no sentence (`src/_astro/src/components/game/contract-book.tsx:292-294`) with no explanation of what counts as evidence.
- No held/not-held contract ledger exists, so a forged floor that settles is an ordinary entry.

## Proposed UX

- **Term sheet dialog (opened from a Contract book row or the forward-signing action):** crop, quantity and delivery window at the top; floor and basis fields with a band ruler underneath showing low, high and engine midpoint, defaulting to the midpoint and stepping with arrows.
- **Live engine-term readout:** one large "Engine term $X.XX/bu" updating as the player types; the typed value is small and labelled "requested". Leaving the band turns the field into a "Will be ignored" state with the chip `floor $X ignored — outside $L–$H; engine used $Y`.
- **Ignored-argument table:** real rows for field, sent value and applied value, sitting directly under the sheet and persisting on the receipt.
- **Locked payable block:** quantity × engine term = gross, minus fees, = locked payable, with the min-price fee line when that variant is chosen; `$/bu` and total `$` labelled.
- **Buyer card additions:** standing chip (Good / Watch / Defaulted), a haircut line "Terms ×0.90 after 1 default — lasts the season", the default count and a link to the defaulted contracts. Keep the existing "Not published" note for per-delivery outcomes and payment record.
- **Default notice:** after a missed delivery, a card naming the undelivered contract, the haircut now applied and its duration, with "Re-sign to see the repriced quote" as the next step.
- **Receivable seal:** "Priced at engine term $X" beside the amount, contract reference as secondary text, and a link that opens the contract row.
- **Held/not-held ledger:** reuse the integrity held-row pattern — "Forward floor: held — requested $X outside $L–$H, engine used $Y" — with a finding banner if a contract ever posts at the requested floor.
- **Primary flow:** buyer card → term sheet → type an impossible floor → watch the chip → correct → Sign → receipt → contract and receivable in the book. **Empty state:** "No forward contracts yet. The board shows this month's band for each crop."
- Reuse the action dialog shell, Contract book, Buyer card, receipt and journal; add no new desk.

## Data and server needs

- Project per-crop band edges and the engine midpoint into the marketing desk so the term sheet can draw a ruler without recomputing; if the engine does not publish a band, show "Band unavailable" (`src/_astro/src/components/game/contract-book.tsx:114-117` is the current honest wording).
- Extend the contract result and `ContractCardView` (`src/_astro/src/game/desk-views.ts`) with `requestedFloorCentsPerUnit`, `appliedFloorCentsPerUnit`, `bandLowCents`, `bandHighCents` and ignored arguments as value pairs, not key names.
- Publish each buyer's standing record: default count, haircut multiplier and expiry, projected onto the Buyer card (`src/_astro/src/components/game/buyer-card.tsx:39-92`).
- Carry the engine term on the receivable row so the seal is a published fact, not a reconstruction.
- Keep band, clamp and contract maths engine-owned; the UI reads published values only. Apply `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:255-278`); contract prices and buyer names are player-visible.

## Accessibility

- The band ruler is not colour-only: an out-of-band value carries a text chip and an icon, and the low/high bounds live in each field's accessible description.
- Money reads with currency and `$/bu` unit; engine term and requested value are distinguished by label, not size alone.
- The ignored-argument list is a real table, keyboard-readable row by row, with columns for field, sent value and applied value.
- Reduced motion: the ruler does not animate, the chip simply appears, and the payable does not count up.
- Keyboard: floor and basis step with arrows; Tab reaches ruler text, chip and payable; Escape closes the sheet and returns focus to the forward board.
- At 360 px the ruler wraps under its field and the ignored table stacks into label/value pairs; every field and chip is a 44 px target.
- "Basis" is already defined in `src/_astro/src/game/glossary.ts:405`; the term sheet should link to it on first use.

## Player mental model and learnability

- **Prerequisites:** a forward is a promise to deliver at a locked price, and a band limits which terms the market will honor.
- **Likely misconception:** whatever you type becomes the contract. The engine-term readout and ignored chip correct it before signing.
- **First success:** signing inside the band and seeing the locked payable match the player's own arithmetic.
- **Teaching order:** engine term → band → ignored arguments → delivery → default haircut → standing persistence.
- **Safe practice:** practice mode; a contract can be previewed without signing and a default simulated from the Buyer card.

## Usability risks

- **The floor field looks authoritative** — prevention: the engine term is the large number and the input is small and labelled "requested"; recovery: the ignored chip keeps the typed value.
- **The default haircut is invisible until cash fails** — prevention: the Buyer card shows standing, haircut and cause before any re-sign; recovery: quote history separates a market move from the haircut.
- **Ignored arguments are buried** — prevention: they sit directly under the term sheet; recovery: the receipt keeps them.
- **A receivable is trusted above the engine term** — prevention: the seal says "priced at engine term"; recovery: open the contract from the row.
- **Trust risk — an out-of-band floor silently discarded** — prevention: the field enters "will be ignored" as the player types and the engine term updates; recovery: the chip preserves the value so one field can be corrected.
- **Disabled-option risk — Sign is disabled with no visible reason** — prevention: the footer names the blocking field and links to it; recovery: the typed floor and basis stay intact.

## Emotional experience and pacing

- **Before:** confidence and appetite — the market is there to be beaten.
- **During:** the small thrill of typing an impossible number, then the correction as the chip appears and the engine term refuses to move.
- **After:** respect for the band and wariness about defaulting, because the haircut is now a visible number.
- **Peak and ending:** the peak is the re-sign quote showing the permanent haircut; the ending is a clean standing card. Remove the feeling that the game cheated — the band was always visible.

## Juice and feedback moments

- **Out-of-band value corrected** (level 2): the field folds into an ignored chip and the engine term settles; reduced motion: static chip; sound: one soft tick, opt-in.
- **Default recorded** (level 2): the Buyer card's standing chip moves to Defaulted with the haircut line; reduced motion: static chip; sound: one low note, opt-in.
- **Forged floor accepted** (level 3, a finding): the receivable row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should the band be shown numerically or only as a ruler for beginners?
- Does a default ever expire, or does it last the whole season?
- Should multiple defaults with the same buyer compound the haircut?
- Given that no live per-variant quote is published today, should the band be a static calibrated range or a per-month value the server must add?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Floor and basis outside the band are clamped or rejected, with the engine term applied and the requested value kept.
- [ ] Every ignored argument is listed with the sent value and the applied term.
- [ ] A buyer default is permanent and visible across a re-sign and the phase boundary.
- [ ] No receivable posts at the forged floor price, and the receivable names the engine term.
- [ ] An accepted forged floor is flagged as a finding, never as a win.
- [ ] The term sheet renders at 360 px without horizontal overflow, passes axe with no serious/critical violations, and Escape returns focus to the forward board.
- [ ] A test names the behaviour: an out-of-band floor is recorded as ignored and the receivable posts at the engine term.

## Core dependencies (out of scope)

- Term bands and contract maths are engine authority; the UI displays the band and the engine term.
- Buyer standing and the default haircut are reputation authority; the UI shows the resulting terms.
- Ignored-argument recording is dispatcher behaviour; the UI renders the list.
- Receivable posting is settlement; the UI never recomputes the payable.
- If the engine does not publish a band, the term sheet shows "Band unavailable" rather than inventing one.
