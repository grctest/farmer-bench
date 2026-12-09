# Storage, drying and sale-grade chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Storage tools and an aggregated inventory list exist, but moisture, temperature, grade and risk are never displayed, and the "one gate at every outlet" consistency guarantee has no UI at all.

## What the prompt asks for

- The postharvest chain legible: harvest moisture → bin → aeration/drying → persisted grade → every sale outlet.
- One truth per lot: moisture, temperature, grade and estimated value from the lot, not a buyer's label.
- Bin mixing previewed with the resulting blended moisture before committing.
- Drying fuel and time charged once, with a bounded reduction and a cost preview.
- A heating or unsafe lot gated at every outlet with the same message and fix.
- Lot value, drying cost and NAV reconciled once.
- A settlement ticket that itemises price, discounts and net.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Storage card with bin fill and risk | no | no | no | No storage surface in `GameScreen` or `PlayScreen` |
| Lot detail: moisture, temp, grade, value | no | partial | no | `HoldingsCard` shows quantity, value, lots only; `get_storage_status` prose in `InboxCard` |
| Dry / aerate with cost preview | no | partial | no | `manage_storage` form + `PreviewResults`; `changedSections` only |
| Mixing preview | no | no | no | No blend projection; tool may refuse after the fact |
| Same grade badge at every outlet | no | no | no | Sale screens are separate generic forms with no shared badge |
| Heating lot blocked everywhere with one reason | no | partial | no | Engine refusal appears as an inbox/tool error; no cross-outlet banner |
| Settlement ticket itemised | no | partial | no | Sale result text; no ticket table |
| NAV reconciliation | no | no | no | Single NAV number in HUD |

## Gaps

- `HoldingsCard` flattens inventory lots by product and unit, discarding lot id, moisture, grade and risk - the exact fields the player needs.
- No bin or storage hub exists; `store_grain` and `unload_grain` are only tools in `PlayScreen`.
- The sale forms do not show the persisted grade or a comparison with "if you dried first".
- There is no shared grade badge component, so outlets cannot visibly agree.
- Drying cost is not surfaced in the journal as a named line with fuel/time.

## Proposed UX

- **Storage hub** (Holdings → Storage, plus a Guided Farm card): bin cards with fill %, crop, average moisture, temperature trend, grade, risk chip and estimated value; a total stored value header.
- **Lot detail:** crop, quantity, unit, moisture, test weight, grade, days stored, temperature history and the risk explanation.
- **Drying dialog:** current → target moisture, estimated fuel, time, cost, the bounded-reduction note and a projected grade.
- **Mixing preview:** resident lots, incoming lot, weighted resulting moisture and the value effect.
- **Sale screen grade badge:** one badge across spot, elevator and contract screens with `source: stored lot` and a tooltip.
- **Settlement ticket:** gross quantity, moisture dockage, grade discount, handling, freight, net - each with its basis.
- **Heating block banner:** "This lot is heating and cannot be sold at any outlet until it is aerated or dried" with the action, repeated identically at each outlet.
- **Primary flow:** harvest → wet lot card → dry with preview → grade badge updates everywhere → sell → read the ticket.

## Data and server needs

- Add a `storage` projection to `TurnContext`: bins (id, crop, capacity, fillPct, avgMoisture, tempTrend, risk), lots (id, productId, quantity, unit, moisture, testWeight, grade, daysStored, valueCents, risk, blockedReason) and a total value.
- Project a shared `saleGrade` per lot so all outlets read the same source.
- Return structured `details` for drying (`fuelUsed`, `hours`, `costCents`, `moistureAfter`, `gradeAfter`) and sales (`gross`, `dockage`, `discount`, `fees`, `net`).
- Add drying cost and lot value lines to the ledger/NAV projection.
- Keep moisture movement, drying limits, decay and grade rules engine-side.

## Accessibility

- Moisture, temperature and grade pair numbers with words ("18.2%, too wet").
- Grade badges are text + icon + colour; tickets are tables with captions and bold tabular totals.
- Temperature charts have text summaries.
- Dialogs trap focus and return it; the sale receipt is announced.
- Reduced motion disables bin-fill animations; percentages remain.

## Acceptance criteria

- [ ] A student can dry a wet lot and sell it at the improved grade without reading JSON or a tool name.
- [ ] Every sale outlet shows the same persisted grade and moisture.
- [ ] A heating lot is blocked at every outlet with the same reason and fix.
- [ ] Drying previews fuel, time and cost, and charges once.
- [ ] Mixing previews the blended moisture before committing.
- [ ] A sample or low-grade lot cannot be relabelled to a better price.
- [ ] The settlement ticket itemises how the net price was reached.
- [ ] Lot value, drying cost and NAV reconcile and survive the year boundary.

## Core dependencies (out of scope)

- Moisture movement, drying limits, decay cadence, grade rules, discounts, bin capacity and NAV valuation are engine-owned; the UI reads and displays them.
- Harvest moisture comes from the harvest system; dryer fuel from inventory; buyer prices from the market.
- Warehouse receipts and lien state are shared with the lender system; the UI shows a blocked sale and its release path.
