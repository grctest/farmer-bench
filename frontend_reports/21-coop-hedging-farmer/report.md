# The co-op and price-hedging farmer

## Verdict
**Playable with manual fallback.** Co-op, contract, option, futures and negotiation tools are all in More Tools and Manual, and negotiation sessions, offers and options positions now appear as entity pickers. The co-op/markets desk and position table are still missing, and forward contracts and futures positions live under the skipped `market` key, so those ids remain text-only.

## Player loop
- Read co-op equity, shared market, options, negotiation status and buyer reputation; check market-report days.
- Join the co-op, answer capital calls, track patronage and equity, and protect standing by honouring deliveries.
- Sign forwards/HTA, price HTA, open and settle options, buy futures, close positions, and roll or cancel when the market moves.
- Negotiate with a counterparty, read counters, settle an accepted output sale.
- Repeat contract and position cycles through day 365 and reconcile patronage, hedge P&L, fees and liabilities in NAV.

## Required actions
- Orientation: `get_coop_equity`, `get_shared_market`, `get_options`, `get_negotiation_status`, `manage_markets` (`calendar`/`bid`), `get_reputation`, `get_profit_levers`.
- Co-op: `join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop`.
- Contracts and hedges: `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`, `buy_futures`, `close_position`, `open_option`, `settle_option`.
- Negotiation: `open_negotiation`, `make_negotiation_offer`, `settle_negotiated_sale`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
The records directory walks all non-skipped FarmState sections (`records.ts:135-184`) and `entity-options.ts:41-98` maps each kind to `<Kind>Id`, `<kind>_id` and plural keys. Negotiation sessions (`state.negotiation` → kind `session`), offers and options positions therefore get pickers; forward contracts and futures positions are stored under `market`, which is a skipped key (`records.ts:15-29`), so `contractId` and futures `position` have no picker. Every available tool is a specialist action in More Tools (`action-catalog.ts:624-640`; `GameScreen.tsx:816-824`).

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Co-op equity / shared market | Partial - More Tools read | Yes - read tool, output in Inbox | Generic job only | No co-op card; equity and capital calls are prose |
| Join co-op / capital call | Partial | Yes - shares and call percentage fields | Generic job only | No membership, equity or call schedule view |
| Sign forward / buy futures | Partial | Yes - full schema | Generic job only | No buyer/channel picker or contract ticket preview |
| Price HTA / cancel forward | Partial | Partial - `contractId` text; forward contracts live under the skipped `market` key | Generic job only | No contract list |
| Open option | Partial | Partial - contract id text, quantity and strike fields | Generic job only | No options chain or premium preview |
| Settle option / close / roll | Partial | Partial - `position` picker for options positions; futures positions typed | Generic job only | No position table |
| Open negotiation | Partial | Yes - counterparty/subject/profile fields (picker or text) | Generic job only | No counterparty or subject catalog |
| Make offer / settle sale | Partial | Yes - `sessionId` picker when sessions are in the directory | Generic job only | No negotiation thread screen |
| Read reputation | Partial | Partial - free-text id | Generic job only | No standing card linked to counterparties |
| Advance phase / day | Yes | Yes | Generic job only | None |

## Critical gaps
1. **No markets or co-op desk.** Guided has no co-op, hedging or negotiation chore; everything is a generic specialist action, and read output is Inbox prose.
2. **Id coverage is kind-driven, not argument-driven.** Forward contracts and futures positions sit under the skipped `market` key, so `contractId` and futures `position` never appear (`records.ts:15-29`); `sessionId`, `offerId` and options `positionId` work only because those records live in non-skipped sections with matching key names.
3. **Manual's stage gate still blocks.** A required entity key with zero options cannot be staged even though SchemaForm renders a text input (`tool-schema.ts:106-108`; `schema-form.tsx:732-754`).
4. **No contract, position, co-op or negotiation table.** Nothing shows price, delivery, status, margin, premium or P&L before submission.
5. **Read output is Inbox prose.** The inbox shows at most ten entries; the Records dialog helps with ids but not with contract or position state.
6. **No buyer/channel picker for signing.** `crop`, `buyer` and quantities are free text unless the schema publishes an enum.
7. **The Shop does not cover marketing.** It offers seeds/inputs/animals/equipment/people only (`shop-dialog.tsx:8-16`).
8. **Seed entry exists, opening scenarios do not.** New Farm accepts Seed, Blind seed and Horizon but no ruleset or opening scenario (`GameScreen.tsx:542-569`; `protocol.ts:516-531`).

## Recommended UX
- Add a **Markets / Co-op** desk to Guided with tabs: Co-op (shares, equity, capital calls, patronage), Contracts (forward/HTA table with price, delivery, status), Options & Futures (chain plus positions), Negotiation (thread plus offer box), Standing.
- Map record kinds to argument names for `contractId`, `positionId`, `sessionId`, `offerId`, `lotId`, `programmeId` and `counterpartyId`; keep the text field with a "paste from Records" hint when a list is empty.
- Render read-tool payloads as structured cards (equity, positions, contracts, sessions) with an expandable raw section.
- Add Guided chores "Hedge a crop" and "Negotiate a sale" that chain calls in the plan queue with a premium/margin preview.
- Surface capital-call and contract-delivery reminders in Suggestions and Deadlines.
- Add opening-scenario controls and an AI persona/strategy field.

## Priority
P2 - the persona is manually playable; the remaining gaps are the desk surface, id-name mapping and structured readouts.

## Acceptance script
1. Open `/game`, start a 365-day farm with a seed; confirm there is no co-op/hedging guided chore, but every available tool appears under More Tools.
2. Join the co-op with 10 shares; confirm equity and any capital call appear as numbers in the output and co-op records appear in Records.
3. Sign a corn forward; confirm it is readable in the status output and that forward contracts are not in Records (they live under `market`).
4. Open an option from the contract id; confirm `contractId` is a text field and that strike/premium fields render.
5. Settle the option; confirm position P&L and cash/NAV changes are readable.
6. Open a negotiation, submit an offer, read the counter and settle; confirm `sessionId` is pickable when sessions are in Records.
7. Repeat the cycle near day 365 and confirm terminal NAV and reputation.
8. Switch to `/ai`, run a season with the same seed, and confirm there is no persona prompt or mid-run intervention (regression case).

## Core dependencies (out of scope)
- Every named tool is registered (`join_coop`, `coop_capital_call`, `sign_marketing_contract`, `price_hta`, `open_option`, `settle_option`, `buy_futures`, `close_position`, `open_negotiation`, `make_negotiation_offer`, `settle_negotiated_sale`, `get_reputation`, ...); no core tool is missing from the catalog.
- F21-03 (Low) - `settle_negotiated_sale` can take sale quantity from an accepted offer that lacks a persisted quantity - is core work, not a frontend fix.

## Post-pass update
- **What changed:** The first pass said contract, position and session ids had no input surface. The frontend now exposes a full-state records directory, maps record kinds to entity options, renders unknown entity keys as text, indexes every available tool in More Tools, wires the Shop, and accepts seed entry. The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it, frontend-fixable:** no markets/co-op desk or contract/position tables; record kinds are not mapped to argument names such as `positionId`; read outputs remain prose; no ticket/option-chain/negotiation views.
- **What still blocks it, core dependencies:** F21-03 (accepted-offer quantity). No core tool is missing.
