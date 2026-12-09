# The reputation-as-collateral farmer

## Verdict
**Playable with manual fallback.** Every available reputation, credit, consultation and workforce tool is in More Tools or Manual, the Crew panel exposes hire/manage/train/fire shortcuts, and the Shop people tab is reachable. Counterparty ids are still absent from the records directory because the reputation state is skipped, so the persona's central "who am I dealing with" view remains typed text and Inbox prose.

## Player loop
1. Read the counterparty reputation graph separately from financial standing, plus credit and lender status.
2. Choose standing-positive actions: honour obligations, consult specialists, file complete lender packages, negotiate rather than default, pledge collateral.
3. Watch score bands and multipliers change elevator terms, professional fees and buyer/service blocks.
4. Recover from a low score or default through the documented remediation path.
5. Repeat across the season; standing persists and a default is remembered.

## Required actions
- Orientation: `get_reputation`, `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`.
- Standing-building actions: `request_consultation`/`manage_consultation`, `request_credit`, `file_lender_package`, `negotiate_lease`, `pledge_collateral`.
- Adverse records: `record_credit_denial`, `record_returned_payment`.
- Realization: elevator/quote and fee tools that apply the multiplier; `get_reputation` again to verify the band.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
The records walk covers most id-bearing state, but explicitly skips `reputation` (`records.ts:15-29`), so counterparty ids never reach `entity-options.ts`. Neighbour, machine, worker and lot ids do surface. Unknown entity keys now render as text instead of disappearing (`schema-form.tsx:732-754`), but Manual still refuses to stage a required entity key with no options (`tool-schema.ts:106-108`). The Crew panel (`workforce-panel.tsx:12-17,44-139`) and Shop people tab (`shop-dialog.tsx:134-148`) cover the workforce shortcuts.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Reputation read (`get_reputation`) | Partial - More Tools | Partial - free-text `id`/`counterpartyId` | Generic job only | No counterparty picker, band, multiplier or event history |
| Credit/lender standing (`get_credit_status`, `get_lender_status`) | Partial | Yes | Generic job only | Plain inbox text; no headroom or terms panel |
| Consultation (`manage_consultation`, `request_consultation`) | Partial | Partial - `specialistId` text unless a matching record kind exists | Generic job only | No specialist catalog |
| Lease negotiation (`negotiate_lease`) | Partial | Partial - `leaseId` typed unless a matching record kind exists | Generic job only | No lease list or terms preview |
| Credit request / lender package (`request_credit`, `file_lender_package`) | Partial | Yes - numeric fields; document ids from records where id-bearing | Generic job only | No offer comparison or package checklist |
| Adverse record (`record_returned_payment`) | Partial | Yes | Generic job only | No warning or consequence preview |
| Workforce actions (`hire_worker`, `manage_workforce`, `train_worker`) | Partial - Crew panel shortcuts | Yes - worker picker | Generic job only | Panel opens the generic tool; no duty/specialty editor of its own |
| Default memory / recovery | Missing | Missing | Generic job only | No UI shows a remembered default or the remediation path |

## Critical gaps
1. **No reputation dashboard.** The score graph, bands, multipliers and events exist in `get_reputation` and `regulatorStandingView` is published in observation, but the only rendering is Inbox text; Guided's HUD shows money and weather only (`farm-summary.tsx:44-70`).
2. **Counterparties are not in the directory.** `collectEntityRecords` skips the `reputation` key (`records.ts:15-29`), so `counterpartyId` and `get_reputation`'s `id` have no picker. Neighbours are available separately.
3. **Manual's stage gate still blocks.** A required entity key with zero options cannot be staged even though a text input renders (`tool-schema.ts:106-108`; `schema-form.tsx:732-754`).
4. **No reputation-to-economics feedback.** Elevator terms, vet/contractor fees and buyer blocks never display the applied multiplier or the standing that caused them.
5. **Default memory has no warning surface.** A returned payment or default can be recorded without a preview of the rating change, fee or season-long memory.
6. **Specialist and lease ids have no catalog.** `specialistId` and `leaseId` are text unless the state walk happens to publish a matching record kind.
7. **The records directory is bounded.** At 800 records, depth 8 and 200 per array (`records.ts:10-13`), later records can be truncated.
8. **The AI cockpit is generic.** It launches a run with provider, model, seed and days, with no persona brief, stance or intervention.

## Recommended UX
1. Add a **Reputation** card grouping counterparties (buyer, landlord, vet, contractor, workers, regulator, neighbours) with score band, multiplier, recent events and the next enabling action.
2. Include reputation/counterparty records in the directory (or a dedicated counterparty list) and map them to `counterpartyId`, `specialistId` and lease ids.
3. Add Guided actions for "Consult a specialist", "Request credit", "Negotiate a lease" and "Read reputation".
4. Show the applied reputation multiplier beside elevator quotes, professional fees and buyer blocks, with a link back to the counterparty.
5. Add a pre-flight warning to adverse-record actions showing the likely band change and the recovery path.
6. Persist and display a default-memory banner with the remediation checklist.
7. Give the AI cockpit a persona brief and a live decision feed.

## Priority
P2 - the standing actions are manually playable; the persona's edge is unobservable without the reputation surface.

## Acceptance script
1. Start a fixed-seed, 365-day farm.
2. In Manual, call `get_credit_status` and `get_lender_status`; confirm the values appear in the inbox.
3. Call `get_reputation` with a typed counterparty id; confirm the score, band and multiplier are returned.
4. Confirm no counterparty picker exists (regression case) and that a required entity key with no records cannot be staged.
5. Request a consultation; confirm `specialistId` is text unless a matching record kind exists, then book it.
6. Request credit and file a lender package; confirm the terms or denial reason is shown.
7. Record a returned payment; confirm the fee and rating change are visible, then confirm no default banner exists.
8. Open the Crew panel and the Shop people tab; hire and train a worker from both.
9. In the AI cockpit, launch a run and confirm no persona or stance control exists.

## Core dependencies (out of scope)
- REP-01 (Medium): `requestConsultation` discounts only the vet fee; nutritionist and agronomist standing multipliers are published but never reduce cash. This is core work, not a frontend fix.
- `regulatorStandingView` is published in observation; the UI still does not render it.
- All required reputation/credit tools exist in `TOOL_REGISTRY`.

## Post-pass update
- **What changed:** The first pass said reputation was readable only through a free-text id and that consultation/lease actions were blocked by missing pickers. The frontend now renders unknown entity keys as text, indexes every available tool in More Tools, derives entity options from the full records walk, exposes the Crew panel, wires the Shop people tab, and accepts seed entry; the plan queue also accepts specialist calls. The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it, frontend-fixable:** no reputation dashboard or multiplier display; counterparties are skipped by the records directory; no default-memory banner or adverse-action preview; no specialist/lease catalog.
- **What still blocks it, core dependencies:** REP-01 (only the vet fee is discounted). `regulatorStandingView` already exists in observation and only needs rendering.
