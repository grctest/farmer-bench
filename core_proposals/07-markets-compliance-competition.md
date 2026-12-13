# Core proposal 07 - Markets, compliance and competition

> Theme: the outside world's rules. Modules: `input-market`, `compliance-system`,
> `competitor-arena`, `market-rhythm`, `market-system`.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Items: 49 clusters.

## 1. Why this theme

Three different kinds of "outside rule" are mixed here:

- **Market mechanics** - the seeded close, the spike roll, the resting-order fill engine, the
  nightly rhythm. These are engine truth and the UI's only job is to display them (the new
  event board and futures curve do exactly that).
- **Compliance** - inspection clocks, seeded audits, certification standards, food-safety
  gates, the drug formulary. The reports repeatedly say the UI reflects the gates that exist
  and must not invent deeper regulation.
- **Competition** - neighbour economics, bids and arena advancement, which the UI reports but
  never invents.

## 2. Where this sits today

- Market state, close history, spike multiplier and price profiles are projected to
  `desks.market` (this session), and `desks.sales` carries lots, contracts and buyer terms.
- Market rhythm (report days, bids, weight-class advice) is engine-driven
  (`engine/market-rhythm.ts`).
- Compliance filings, inspections and certification audits are engine systems
  (`engine/compliance-system.ts`, `engine/certifications.ts`).
- Neighbour bidders and the competitor arena are runner/engine owned
  (`engine/competitor-arena.ts`).
- The input market has seeded advice with accuracy/bias, supplier shocks and price paths
  (`engine/input-market.ts`).

## 3. Proposals

### P-07-1 Market notices reach the player, not just the log `[state]`

**Backlog items:** B867, B871, B1097, B875, B907, B876, B878, B868.

**Today:** the nightly advance, seeded bid generation, spike roll, magnitude ceiling and fill
engine are engine-owned; the event lifecycle exists but the UI sees only the current snapshot.

**Change:**

1. Publish market notices as inbox entries (report day, spike start/end, resting order filled).
2. Show the event lifecycle (start, duration, end) on the event board - the board already shows
   days remaining; add the start.
3. State whether rhythm is on by default rather than assuming.

**Acceptance:** a filled resting order and a spike each produce an inbox entry in a test.

### P-07-2 Compliance gates are surfaced with their real content `[exposure]`

**Backlog items:** B017 (2 reports), B018 (2 reports), B111, B147, B174, B176, B182, B485,
B548, B607, B620, B623.

**Today:** inspection clocks (140/150 days), seeded audits, certification standards, the drug
formulary and food-safety gates are engine content. The UI shows some alerts but not the full
gate.

**Change:** a compliance desk card listing each active requirement with `{kind, dueDay, status,
enablingTool, evidenceRequired}` from engine state. The drug formulary and certification binder
read from the engine's records. No deeper regulation is invented.

**Acceptance:** every listed requirement comes from an engine record; completing one removes it
in a test.

### P-07-3 Competition: report, never invent `[exposure]`

**Backlog items:** B116, B120, B121, B574, B588, B1046.

**Today:** neighbour bids, seeded economics, arena advancement and settlement are engine/runner
owned.

**Change:** the neighbours desk shows published bid and standing data with a clear "engine
reported" basis; settlement outcomes (honey, pollination) are shown as outcomes only.

**Acceptance:** no UI-computed neighbour profit exists; every row has an engine source.

### P-07-4 Input market honesty: shocks, advice and seasonal gates `[exposure]`

**Backlog items:** B195, B198, B346, B367, B369, B529, B533, B535, B709, B881, B883, B886,
B887, B908, B909.

**Today:** the per-input beta table and calibrated baseline exist (`MACRO_COUPLING_BETAS`), the
live quote path applies the adjustment, and the catalog provenance backs source badges. Whether
pH sufficiency is a hard booking gate is engine-dependent (B369).

**Change:** the shop shows the quote with its source badge and the shock state; lime/pH warnings
are warnings unless the engine actually blocks; durations crossing the year boundary are shown
with their persisted end date.

**Acceptance:** the displayed quote equals `supplierQuotedUnitPriceCents` in a test; no control
is shown for an unmodelled behavior (boom cleanout, B346).

## 4. Full item inventory

All 49 items.

## 5. Cross-theme dependencies

- Inbox/deadline delivery is shared with flowers (theme 06) and settlement (theme 01).
- Compliance interacts with livestock holds (theme 04) and certification/premiums (theme 01).
- Market display is shared with the crops theme's close/futures proposals (theme 02).

## 6. Risks

| Risk | Mitigation |
|---|---|
| Inventing regulation the engine does not model | Every gate reads an engine record |
| Market notices flooding the inbox | Bound and dedupe notices per day |
| Neighbour data leaking private state | Show only published bands |

## 7. Owner questions

1. Should the drug formulary be player-facing in full, or only the gates in play? (Proposal: only the gates in play.)
2. Is pH sufficiency a hard booking gate or a warning? (Proposal: warning unless the engine blocks.)
3. Should market notices be separate inbox entries per product or one daily digest? (Proposal: one digest plus spike notices.)

| Item | Module | Sub-type | Conf | Reports | Bullet |
|---|---|---|---|---|---|
| B017 | compliance-system | compliance | medium | 2 (infra-01-ditch, infra-02-culvert) | Inspection risk and seeded outcomes are engine rules. |
| B018 | compliance-system | compliance | medium | 2 (infra-05-fence, infra-06-gate) | The 140-day clock and inspection risk are engine rules. |
| B1046 | competitor-arena | rules-model | medium | 1 (52-land-auction-farmer) | Reserve derivation from soil and commodity cycle, and neighbour bid generation, are engine logic. |
| B116 | competitor-arena | rules-model | high | 1 (competitor-02-npc-orchard) | Basis formation, NPC seeded economics and arena advancement are core/runner-owned; the UI reads what the arena publishes. |
| B120 | competitor-arena | rules-model | high | 1 (competitor-04-npc-willow) | NPC seeded economics, apiary supply pressure and arena advancement are core/runner-owned; the UI reads the published channel data. |
| B121 | competitor-arena | settlement-nav | low | 1 (competitor-04-npc-willow) | Honey and pollination settlement are engine mechanics; the UI presents outcomes rather than recomputing them. |
| B574 | competitor-arena | rules-model | medium | 1 (land-02-river-bottom-80) | Neighbour auction bid behaviour is engine-driven. |
| B588 | competitor-arena | rules-model | medium | 1 (land-06-dads-place-240) | Neighbour bidders and parcel-level profit are engine behaviour; the UI reports them, it does not invent them. |
| B1026 | compliance-system | compliance | medium | 1 (47-deadstock-versus-cull-farmer) | Disposal deadlines, compliance penalties and method costs come from the waste/environmental system. |
| B111 | compliance-system | compliance | medium | 1 (certification-05-local-csa) | Audit draws and transition accounting are engine-owned. |
| B1117 | compliance-system | compliance | medium | 1 (69-prevented-planting-indemnity-farmer) | Acreage report requirements are compliance rules. |
| B147 | compliance-system | compliance | medium | 1 (contractors-10-veterinarian) | The full drug formulary, dosage and script rules are core compliance systems; the UI reflects the gates that exist. |
| B174 | compliance-system | compliance | medium | 1 (contractors-19-certification-auditor) | A bookable inspector interaction would require core/registry work; this prompt deliberately presents seeded audits instead. |
| B176 | compliance-system | tool-contract | high | 1 (contractors-19-certification-auditor) | Detailed certification standards and record schemas are compliance content; the binder reads what exists. |
| B182 | compliance-system | compliance | high | 1 (contractors-21-food-safety-residue-lab) | Detailed food-safety regulation beyond the modelled gates is compliance content, not a frontend change. |
| B485 | compliance-system | compliance | medium | 1 (infra-03-lane) | The 150-day inspection clock and its risk are engine rules. |
| B488 | compliance-system | compliance | medium | 1 (infra-04-field-entrance) | The 180-day inspection clock and seeded risk are engine rules. |
| B500 | compliance-system | compliance | medium | 1 (infra-07-pump) | The 110-day clock and inspection risk are engine rules. |
| B615 | compliance-system | compliance | medium | 1 (manure-03-manure-stockpile) | MMP fee and penalty rules are server-side compliance. |
| B694 | compliance-system | compliance | medium | 1 (program-05-eco-biodiversity) | Certification overlap rules are shared with the certification system; the UI explains the outcome but does not invent the rule. |
| B792 | compliance-system | compliance | medium | 1 (workers-01-farm-owner) | Qualification and certification logic is engine code; the UI shows the outcome. |
| B950 | compliance-system | compliance | medium | 1 (23-certification-premium-farmer) | Compliance evidence requirements come from the compliance system; the UI presents the checklist. |
| B994 | compliance-system | compliance | medium | 1 (38-direct-channel-farmer) | Certification state comes from the certification system; the UI only gates on it. |
| B1071 | input-market | rules-model | high | 1 (58-forage-seed-byproduct-farmer) | Seed being purchase-only is a core input-market rule; the UX reflects it but does not change it. |
| B195 | input-market | rules-model | medium | 1 (contractors-25-neighbour-coffee) | The seeded noisy advice generation and its accuracy/bias draw. |
| B198 | input-market | rules-model | medium | 1 (contractors-26-extension-bulletin) | Seeded advice generation and the accuracy/bias draw. |
| B346 | input-market | rules-model | medium | 1 (equipment-16-pull-type-sprayer-60ft) | Boom cleanout/drain behaviour and residual chemical handling are engine-owned; do not show a cleanout control that does not affect state. |
| B367 | input-market | rules-model | medium | 1 (equipment-24-lime-capable-spreader) | The exact pH buffering, lime dissolution, crop-response and staleness math are engine-owned. |
| B369 | input-market | rules-model | medium | 1 (equipment-24-lime-capable-spreader) | Whether pH sufficiency or lime staleness is a hard booking gate is engine-dependent; warn rather than promise a block the UI cannot enforce. |
| B529 | input-market | rules-model | medium | 1 (input-03-lime) | Whether lime can be applied in any season or only in a window is an engine rule. |
| B533 | input-market | persistence-lineage | low | 1 (input-04-compost) | The 365-day duration and its persistence across the year boundary are engine state. |
| B535 | input-market | rules-model | low | 1 (input-05-biochar) | The biochar profile, effect sizes, 730-day duration, stacking caps and nutrient effects are engine-owned. |
| B538 | input-market | persistence-lineage | low | 1 (input-05-biochar) | Persistence of amendments across the year boundary is engine state. |
| B539 | input-market | rules-model | low | 1 (input-06-biologicals) | Amendment profiles, effect sizes, durations, stacking caps and uptake-factor maths are engine-owned. |
| B541 | input-market | persistence-lineage | low | 1 (input-06-biologicals) | The 120-day and 60-day durations and their persistence are engine state. |
| B544 | input-market | persistence-lineage | low | 1 (input-07-seed-and-varieties) | Whether population fully persists into the crop stand is an engine guarantee; the UI must not claim a stand it cannot show. |
| B546 | input-market | rules-model | medium | 1 (input-07-seed-and-varieties) | Saved-seed and relicensing rules are engine rules where they exist. |
| B550 | input-market | rules-model | low | 1 (input-08-crop-protection) | Standard vs strict mode behaviour is an engine rule; the UI must state which mode is active and what it changes. |
| B554 | input-market | rules-model | low | 1 (input-10-tmr-ration) | Expected-vs-actual attribution requires engine result data. |
| B558 | input-market | rules-model | low | 1 (input-11-mineral-mix-species-safety) | The species-scope enforcement lives in the engine; the UI can only reflect its verdict. |
| B562 | input-market | rules-model | low | 1 (input-12-diesel) | Tank expansion is an asset/engine feature if it does not exist yet. |
| B564 | input-market | persistence-lineage | low | 1 (inputs-09-flower-seed-and-plugs) | Lot identity and the planting gate are engine rules; the UI can only show the verdict it gets. |
| B856 | input-market | rules-model | medium | 1 (workers-22-input-supplier) | Delivery scheduling, prepayment, partial-fill and refund/restocking-fee math are engine rules (`input-market.ts`). |
| B882 | input-market | rules-model | medium | 1 (05-supply-shock-pricing-farmer) | Enterprise economics models that turn input costs into margins. |
| B1097 | market-rhythm | rules-model | medium | 1 (64-flower-holiday-demand-farmer) | Market report notice cadence is a market-system setting. |
| B867 | market-rhythm | rules-model | high | 1 (02-report-day-announcement-farmer) | The nightly market-rhythm advance and the seeded bounded step that move the close (`engine/market-rhythm.ts`). |
| B871 | market-rhythm | rules-model | high | 1 (03-cash-bid-weight-advice-farmer) | The seeded noisy bid generation and the weight-class advice engine (`engine/market-rhythm.ts`). |
| B875 | market-system | rules-model | high | 1 (04-price-spike-event-farmer) | The seeded event roll that creates a spike and the magnitude ceiling that bounds it (`engine/market-system.ts`, `engine/events.ts`). |
| B907 | market-system | rules-model | high | 1 (12-limit-order-price-provenance-farmer) | The fill engine that matches resting orders against the daily close and settles them (`engine/market-system.ts:1539`). |
