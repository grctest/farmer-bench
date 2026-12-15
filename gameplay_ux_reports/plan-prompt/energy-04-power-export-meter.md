# Power export meter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/energy-04-power-export-meter.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The export meter is real, state-metered and settled through a read-only tool, and the Water & Energy desk prints metered kWh, tariff and credit with a "Settle export" button - but the 50% share, the quote on the button, the receipt of kWh exported and net proceeds, the lien and history states, and the outage countdown are not on any player surface.

## What the prompt asks for

- The export meter presented as a financial meter credited by settlement, not a purchasable building.
- The chain shown plainly: site settles → meter is credited → 50% is exported → 8¢/kWh → quote → cash.
- Export and contract settlement kept visibly separate so nothing is double-counted.
- Grid outages, liens and duplicate settlement handled gracefully, with the meter value always visible.
- Read-only metered kWh and price with "Your meter sets this" - no input control at all.
- A Sell button that states the dollar quote and the export share on its face.
- A quote/confirm card before the sale (kWh, share, price, net including any lien deduction).
- A receipt stage inside the dialog: kWh exported, price, gross, lien deduction, net, ledger line, "Back to power panel", meter reset visible behind it.
- A settlement history table (date, source site, metered kWh, exported kWh, amount), unlocked after three exports.
- A grid outage banner with outage days and a retry when it clears.
- Progressive disclosure: a one-step tutorial (settle → meter → sell) after the first solar or wind settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Meter shown as a financial instrument | partial | partial | partial | `water-desk.tsx:1370-1400` prints metered export, tariff, credit in a `dl`; no dial, no share, no source note |
| The chain settle → credit → share → price → cash | no | no | no | 50% share (`diversified-enterprises.ts:284`) and meter credit (`diversified-enterprises.ts:1001-1004`) are never explained in the UI |
| Export separate from contract settlement | partial | partial | partial | Two tools (`diversification.ts:258-321`) but the export block sits in the same card as site revenue (`water-desk.tsx:1282-1420`) |
| Read-only kWh and price, no input | yes | yes | yes | The UI prints text only; `sell_power_export` ignores caller `priceCents`/`exportKwh` (`diversification.ts:104-117`) |
| Quote on the Sell button | no | no | no | Button reads "Settle export" (`water-desk.tsx:1419`) |
| Confirm card before the sale | partial | partial | partial | Generic Review stage (`action-dialog.tsx:449-520`); no export-specific lines in `action-summary.ts:449-486` |
| Receipt: kWh, price, gross, lien, net, ledger | partial | partial | partial | Generic receipt renders cents keys only (`action-dialog.tsx:883-940`); engine returns `exportKwh`, `tariffCentsPerKwh`, `creditCents` (`power-system.ts:750-757`) |
| Meter resets visibly | no | no | no | `exportMeterKwh: 0` is posted server-side (`power-system.ts:735`); the panel only re-renders on the next observation |
| History table and multi-site totals | no | no | no | `exportedKwh` and `exportCreditTotalCents` accumulate (`power-system.ts:37-40`) but are not projected |
| Grid outage banner with days and retry | partial | partial | partial | `water-desk.tsx:1402-1407` prints the outage sentence; `GRID_DOWN` copy at `language.ts:199`; outage days live in the power seam (`power-panel.tsx:167-171`) but not in the export block |
| Lien-blocked proceeds explained | partial | partial | partial | Engine returns `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` (`diversification.ts:82-95,118-124`); `outcome-banner.tsx` renders the lien block and release button |
| Duplicate sale refused with link | partial | partial | partial | Engine `ALREADY_SETTLED` (`power-system.ts:671-693`); no copy in `language.ts` and no prior-receipt link |
| Tutorial after first settlement | no | no | no | No energy objective in `tutorial.ts:100-170` |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`AIScreen.tsx`, `RunDetail.tsx` decision trace).

## Gaps

- The export meter is a definition list inside a water card (`water-desk.tsx:1370-1400`), not an instrument. There is no dial, no gauge and no visible zero state: when `exportMeterKwh` is absent the block says "Not published - the market desk slice carries no metered export or digester credit" (`water-desk.tsx:1371-1376`), which is the wrong sentence when the meter is simply empty.
- The 50% export share is never stated; the player sees a credit and cannot tell why it is half the site's kWh.
- The Sell button does not carry the quote, and there is no confirm card that repeats kWh x share x price = net.
- The receipt cannot reconcile: the engine's `exportKwh`, `tariffCentsPerKwh` and `creditCents` appear as raw receipt rows if returned, but no gross/lien/net waterfall is built for this path.
- Lien handling exists only in the generic banner; there is no held amount or release path on the meter card.
- No history: cumulative `exportedKwh` and `exportCreditTotalCents` (`power-system.ts:37-40`) are invisible.
- The outage sentence is static; it does not show days remaining or a retry, although the power seam carries `outageDaysRemaining` (`power-panel.tsx:167-171`).
- The meter is not announced as a value with a description for assistive tech beyond the visible text, and there is no "Your exported power is worth $X" live region.
- No tutorial beat and no suggestion: `suggestions.ts` has no energy rule and `tutorial.ts` has no energy objective.

## Proposed UX

- Replace the export block with an Export meter card inside the Water & Energy desk, one card, three rows:
  - the meter line: `Export meter 1,240 kWh` with a small horizontal fill gauge and the caption "credited when an energy contract settles";
  - the quote line: `50% exported · 8¢/kWh · worth $49.60`, with the share and price as chips and the dollar figure largest;
  - the action: one primary `Sell export · $49.60` button, or a disabled button with the reason on its face (`Grid down - 2 days left`, `No meter credit yet - settle a contract`).
- Metered kWh and the price are plain text, styled as values, with the note "Your meter sets this." No input, no disabled field.
- Sell opens a confirm card: `620 kWh metered → 310 kWh exported (50%) → $24.80 at 8¢/kWh` and, when a lien applies, `− held by lien $24.80 · net $0.00`. One button: `Sell 310 kWh for $24.80`.
- Receipt stage stays in the dialog: kWh exported, price, gross, lien deduction, net, ledger line, and `Meter resets to 0 kWh` with the meter behind the dialog already at zero. One button `Back to power panel` and one `View history`.
- Outage: the card swaps the action for a banner `Grid down - export paused · 2 day(s) remaining` and keeps the meter value visible; the retry appears when `gridUp` returns.
- Lien: a held chip with the amount and a `Release the lien` link that opens the lien tool.
- History: a disclosure `Past exports (3)` with a table of date, source site, metered kWh, exported kWh, amount; unlocked after three exports but always visible in Manual.
- Hierarchy: meter and quote always visible; the math and history one layer down; the raw record two layers down.

## Data and server needs

- Extend the `energyExport` slice (`protocol.ts:1450`, `observe-views.ts:1770-1785`) with `exportShare: ENERGY_GRID_EXPORT_SHARE`, `tariffCentsPerKwh`, `creditCents`, `gridUp`, `outageDaysRemaining`, `exportedKwh`, `exportCreditTotalCents`, `lienBlocked` and `lastExport` (year, day, kWh, credit).
- The share and tariff are engine constants (`diversified-enterprises.ts:284`, `power-system.ts:54`); publish them as part of the slice rather than hard-coding 50% and 8¢ in the client.
- Return the receipt rows the engine already computes: `exportKwh`, `tariffCentsPerKwh`, `creditCents`, `accumulatedExportKwh` (`power-system.ts:748-757`), plus any lien amount held.
- Add `language.ts` entries for `NO_POWER_EXPORT` ("Nothing to export yet. Settle your energy contract first."), `ALREADY_SETTLED` with the prior year and sequence, and `GRID_DOWN` with days remaining injected.
- The history needs the persisted export records or the cumulative counters plus the settlement receipts; the ledger once key already encodes year and sequence (`power-system.ts:617-621`).

## Accessibility

- The meter is not just a dial: `aria-label="Export meter, 1,240 kWh metered"` on the gauge, with the visible text identical.
- The quote is a live region announced as "Your exported power is worth $49.60".
- Keyboard path: Water & Energy desk → meter card → Sell → confirm → receipt, with focus trapped in the dialog and returned (`action-dialog.tsx:130`).
- Outage is icon + text, not colour; reduced motion keeps the dial static and shows the new value.
- The Sell and history controls are ≥ 44 px, and the card fits 360 px with the quote wrapping below the chips.
- Axe: the history table has a caption and headers; the receipt is a `dl`.

## Player mental model and learnability

- **Prerequisites:** the student owns a solar array or turbine, has settled one energy contract, and can read the power panel.
- **Likely misconception:** the meter is something to buy or build. The card must present it as a dial credited by settlement, with no Shop entry.
- **First success:** settle a contract, watch the meter credit, sell the 50% share at 8¢/kWh, and match the receipt to the quote.
- **Teaching order:** where surplus comes from → the meter credit → the share and price → the quote → the receipt → outages and liens.
- **Safe practice:** the quote is always shown before the sale and the meter value stays visible through every error.

## Usability risks

- **Trying to type a kWh or price** - prevention: values are text with "Your meter sets this"; recovery: the quote explains the meter's value in dollars.
- **Double-counting export with the contract** - prevention: separate actions and receipts; recovery: history shows source site, metered and exported kWh.
- **Selling during a grid outage** - prevention: the button is disabled with the outage days; recovery: a retry appears when the grid clears and no cash was minted.
- **Assuming a lien vanished** - prevention: the receipt shows gross, lien deduction and net; recovery: the held amount links to the lien and its release.
- **A meter with no reading shown as zero** - prevention: "no reading yet" plus a disabled Sell; recovery: it links to "Settle your energy contract first".
- **The credit read as the full site revenue** - prevention: the 50% share chip sits beside the price; recovery: the contract receipt shows contracted versus export kWh.

## Emotional experience and pacing

- **Before:** the "and there is more" curiosity after the first settlement.
- **During:** a quick check-and-sell; the dial is the whole interaction.
- **After:** a small second cheque that feels found rather than ground out.
- **Peak and ending:** the meter crediting after settlement is the peak; the export receipt is the ending. Remove the pocket-change feeling by pairing the quote with the cumulative total.

## Juice and feedback moments

- **Meter credits** (level 2): the dial sweeps up as kWh arrive; reduced motion: numeric credit only; sound: none.
- **Export sold** (level 2): the dial drops to zero and the quote resolves into the receipt; reduced motion: final values highlighted; sound: opt-in register chime.
- **Grid outage** (level 1): the banner states the pause and the button greys with the reason; reduced motion: same; sound: none.

## Open questions

- Is a 50% export share legible as "half the surplus", or does it need a worked example with real kWh?
- Do players wait for a bigger meter balance, or sell as soon as surplus appears?
- Is 8¢/kWh enough for the second cheque to feel worth the extra step?

## Acceptance criteria

- [ ] A student can explain where export money comes from without reading JSON.
- [ ] The quote is visible and read-only before selling.
- [ ] Contract settlement and export are separate steps with separate receipts.
- [ ] A grid outage disables export with a plain reason and days remaining.
- [ ] A duplicate sale is refused and linked to the earlier receipt.
- [ ] Lien-blocked proceeds are explained with the held amount, not hidden.
- [ ] The meter, receivable and cash survive save and year boundary.
- [ ] No editable kWh or price control exists; the meter value is text with its source named.
- [ ] The receipt reconciles to the quote, and the meter visibly resets.
- [ ] The card at 360 px has no overflow and no serious axe violations.
- [ ] Outage, duplicate and lien states each show a plain reason and a next action.

## Core dependencies (out of scope)

- Metered kWh must flow from a real site settlement; the meter cannot invent power.
- Export share, buy price and the contracted floor are server constants.
- Grid outage gating and lien-release rules are engine-side gates the UI can only surface.
- Whether the optional power-availability NAV bucket has a producer is a core question.
