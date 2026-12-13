# Core proposal 08 - Observation and facade

> Theme: what the engine publishes versus what the UI may claim. Modules: `observe`, `facade`.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Items: 41 clusters.

## 1. Why this theme

These items are the boundary itself. They are not about a particular enterprise but about the
contract between engine and UI: *is this value published at all, and if not, what may the UI
say?* The reports' answer is consistent: the UI must never invent what the engine does not
publish, and when a value is missing the honest state is "not available", not a guess
("the UI cannot show what the engine does not publish", B877).

Many of these are one-line "whether X is exposed" questions. They are cheap to answer in the
core session - often the answer is "it already is" or "add it to the observation" - and they
unblock projection work.

## 2. Where this sits today

- `buildObservation` (`engine/observe.ts`) is the single observation builder; `TurnContext`
  passes it through and `DeskViews` projects bounded slices.
- `redactSeeds` removes anything seed-named; the triage found seedbank fields stripped this way
  (the storage and weed reports note it).
- The observation already carries sales, storage, contractor, market, community, ecology,
  infrastructure, externalities, activity, notices, postings and more.
- The advice and information surfaces have accuracy/bias draws and source state.

## 3. Proposals

### P-08-1 Publish-or-say-no contract `[exposure]`

**Backlog items:** B877, B868, B874, B876, B878, B889, B893, B894, B896.

**Today:** several values the UI wants (event exposure before a sale, rhythm default, buyer
standing pricing effects, marketing plan evaluation, information-value tool effect, source
availability, forced-sale cash balance) are either unpublished or unconfirmed.

**Change:** for each, the core session answers one of three ways:

1. **Publish** it in the observation (preferred when it already exists in state).
2. **Refuse** it and document why; the UI shows "not available".
3. **Label** it advisory when it has no settlement effect.

Each answer is recorded next to the item id, so the UI team has a definitive list.

**Acceptance:** every listed item has one of the three answers; no UI code depends on an
unpublished value.

### P-08-2 Seed-named data and redaction `[state]`

**Backlog items:** related to seedbank stripping noted in the weed and storage reports; the
facade item B717 (overnight compounding of distress fees is a core rule the UI only displays).

**Today:** `redactSeeds` strips every key containing "seed". That is right for RNG seeds and
wrong for seedbank state the player is supposed to manage.

**Change:** narrow redaction to RNG seed fields (e.g. `seed`, `*Seed` on run config) instead of
substring-matching "seed", so `seedbank` and `seedLots` survive. Confirm with a test that run
seeds stay hidden and seedbank data is visible.

**Acceptance:** the redaction test asserts both properties.

**Risks:** redaction is security-sensitive - the test must include the actual run seed and assert
it never appears.

### P-08-3 One basis label for every projected number `[exposure]`

**Backlog items:** B779, B893.

**Today:** engine values, advisory values and forecasts are mixed in the observation without a
uniform label (some have `advisoryProjection`, some `basis`).

**Change:** every projected value that is not persisted settlement input carries
`basis: 'persisted-settlement-input' | 'advisory' | 'forecast'`. The existing
`assertForecastNotSettlementInput` pattern is the model.

**Acceptance:** a test walks the observation and asserts every advisory/forecast number has a
label and never appears in settlement inputs.

## 4. Full item inventory

All 41 items. Nearly every item here is a one-line question; the doc above groups them.

## 5. Cross-theme dependencies

Every theme depends on this one: the publish-or-say-no answers determine what the other
proposals can build.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Redaction change leaks the run seed | Explicit test with the real seed |
| Publishing a value that should stay hidden | Observability levels still apply; review each publish |
| Basis labels drift | Walk-the-observation test |

## 7. Owner questions

1. Should seedbank become visible? (Proposal: yes - it is player-managed state, not RNG.)
2. Should the information-value tool have a sale effect or be reading material? (Proposal:
   reading material unless the engine proves otherwise.)

| Item | Module | Sub-type | Conf | Reports | Bullet |
|---|---|---|---|---|---|
| B717 | facade | rules-model | low | 1 (seams-09-collateral-lien-rating-solvency) | The overnight compounding of distress fees is a core rule; the UI shows the accrued total it is given. |
| B1001 | observe | tool-contract | low | 1 (40-malting-barley-settlement-farmer) | Maltster quotas and buyer-specific specs depend on the contract model; the UX assumes published terms. |
| B1012 | observe | rules-model | low | 1 (43-live-animal-auction-farmer) | Auction scheduling and buyer-demand events come from the market calendar. |
| B1024 | observe | rules-model | low | 1 (46-calf-piglet-product-farmer) | Buyer demand for young stock comes from the market engine. |
| B1033 | observe | rules-model | low | 1 (48-used-equipment-sale-farmer) | Auction versus direct channel pricing depends on the market engine. |
| B1037 | observe | rules-model | low | 1 (49-machinery-auction-farmer) | Auction scheduling and buyer demand come from the market calendar. |
| B1047 | observe | rules-model | low | 1 (52-land-auction-farmer) | Auction scheduling and listing supply come from the market/land engine. |
| B1052 | observe | rules-model | low | 1 (53-solar-wind-electricity-farmer) | Field conversion and energy-asset state come from the diversification engine. |
| B1063 | observe | rules-model | low | 1 (56-ecosystem-credit-sale-farmer) | Evidence kinds and verification rules come from the environmental engine. |
| B1069 | observe | rules-model | low | 1 (57-custom-hire-farmer) | The offer and booking lifecycle is engine state; the UI renders it. |
| B1076 | observe | persistence-lineage | low | 1 (59-florist-direct-bunch-farmer) | Standing derivation from persisted misses and bookings is an engine rule; the UX trusts and displays the outcome. |
| B1080 | observe | rules-model | low | 1 (60-flower-cull-compost-farmer) | Food-safety soundness rules and donation eligibility are engine truth; the UI only explains the outcome. |
| B1088 | observe | persistence-lineage | low | 1 (62-flower-specialty-contract-farmer) | Identity gating and cleanout/handling evidence are engine checks; the UI explains pass/fail. |
| B1093 | observe | rules-model | low | 1 (63-flower-grade-premium-farmer) | Standing bounds and the events that move standing are engine rules; the UI explains the outcome. |
| B1101 | observe | persistence-lineage | low | 1 (65-oilseed-sunflower-buyer-farmer) | Lot unit persistence and sale-precision rules are engine rules. |
| B1107 | observe | rules-model | low | 1 (67-hunting-lease-easement-farmer) | Duty requirements and their day-90/day-120 timing are engine rules. |
| B1108 | observe | settlement-nav | low | 1 (67-hunting-lease-easement-farmer) | Ledger account names and posting behavior are engine truth. |
| B1109 | observe | rules-model | low | 1 (67-hunting-lease-easement-farmer) | How committed acres block crop development is an engine rule; the UI reflects it. |
| B1116 | observe | settlement-nav | low | 1 (69-prevented-planting-indemnity-farmer) | Dedupe keys and Night settlement are engine rules. |
| B868 | observe | rules-model | low | 1 (02-report-day-announcement-farmer) | Whether rhythm is on by default in a raw run; the UI must reflect the real state rather than assume it. |
| B874 | observe | rules-model | low | 1 (03-cash-bid-weight-advice-farmer) | Buyer standing data and its pricing effects. |
| B876 | observe | persistence-lineage | low | 1 (04-price-spike-event-farmer) | The market step that writes a persistent bumped evening close which later sales read. |
| B878 | observe | rules-model | low | 1 (04-price-spike-event-farmer) | The event lifecycle and duration model that the countdown describes. |
| B889 | observe | rules-model | low | 1 (07-price-forecast-farmer) | The marketing plan record and its evaluation rules. |
| B893 | observe | tool-contract | low | 1 (08-advice-rumour-price-signal-farmer) | Whether the information-value tool has any sale effect; if it is advisory-only, the UI must present it as reading material. |
| B894 | observe | rules-model | low | 1 (08-advice-rumour-price-signal-farmer) | Source availability and relationship state. |
| B896 | observe | rules-model | low | 1 (09-futures-margin-liquidation-farmer) | Whether a forced sale can leave cash or margin unbalanced; the UI must never paper over it. |
| B902 | observe | settlement-nav | low | 1 (10-futures-curve-farmer) | Whether positions store an expiry that settlement can distinguish. |
| B905 | observe | settlement-nav | low | 1 (11-options-pricing-farmer) | The option settlement path and cash posting. |
| B910 | observe | persistence-lineage | low | 1 (12-limit-order-price-provenance-farmer) | Market close recording and order persistence across days. |
| B911 | observe | tool-contract | low | 1 (12-limit-order-price-provenance-farmer) | A stop-order tool, if the engine is expected to support the stop verbs. |
| B914 | observe | rules-model | low | 1 (13-grain-grade-haircut-farmer) | Buyer standards and the spot sale path. |
| B922 | observe | rules-model | low | 1 (15-mycotoxin-phi-downgrade-farmer) | Whether traceability completeness gates buyer acceptance or is advisory. |
| B932 | observe | rules-model | low | 1 (18-milk-components-scc-farmer) | The spoilage share from cold-chain breaks and whether it reduces settled cash. |
| B940 | observe | rules-model | low | 1 (20-honey-grade-buyer-bands-farmer) | Whether standing is global or per buyer, and how it decays, is engine state. |
| B956 | observe | tool-contract | low | 1 (25-identity-preserved-settlement-farmer) | Buyer contract terms and delivery windows are marketing-channel rules. |
| B962 | observe | tool-contract | low | 1 (27-buyer-reputation-farmer) | Default probability and payment timing are marketing-contract rules. |
| B971 | observe | rules-model | low | 1 (30-elevator-settlement-ticket-farmer) | The exact numeric bases are engine truth; the UI's job is to display and reconcile them. |
| B973 | observe | rules-model | low | 1 (31-haul-booking-queue-farmer) | Standing penalties and their effect on terms are marketing-channel rules. |
| B975 | observe | rules-model | low | 1 (32-delivery-enforcement-farmer) | Whether a run or buyer requires delivery is a run-level engine setting; the UI can only display it. |
| B997 | observe | rules-model | low | 1 (39-specialty-contract-farmer) | Lab turnaround and sampling precision are engine rules; the UI only shows the requested sample and returned result. |
