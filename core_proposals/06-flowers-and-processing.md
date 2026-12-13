# Core proposal 06 - Flowers and value-added processing

> Theme: perishable enterprises with a short shelf life and a real cost stack. Modules:
> `flower-enterprise`, `value-added-processing`.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Items: 34 clusters.

## 1. Why this theme

Flowers and processing are where "the UI cannot assemble the truth" is most acute: a flower
enterprise's margin is a stack of per-cut labour, cutter hire, cooler nights, packing and cull
losses, and a processing line's output is a minted batch with a shelf life. The reports ask for an
economic view with provenance, and the engine already computes most of it
(`engine/flower-enterprise.ts#flowerEnterpriseObservation` is now projected to the finance desk).

## 2. Where this sits today

- Flower budget rows and totals are projected to `desks.flowerEnterprise` (this session) and
  rendered on the finance desk.
- Flower cutting is a real operation but **not yet a schedulable work-order operation or
  specialty** for `cut_flowers` (B417) - the one item that blocks the "cut as a crew job" story.
- Cooler capacity, grade rules, demand caps and cull settlement are engine truth
  (`engine/flower-quality.ts`, `flower-contract.ts`).
- Value-added lines mint output lots with shelf life; spoilage and expiry notices are engine
  rules (`engine/value-added-processing.ts`).

## 3. Proposals

### P-06-1 Cutting becomes a schedulable crew job `[state]`

**Backlog items:** B417.

**Today:** `cut_flowers` exists but is not a work-order operation with a specialty, so the crew
cannot be booked for it through the scheduler the way baling or hauling can.

**Change:** register `cut_flowers` as a work-order operation with a specialty requirement and
crew capacity, following the existing `WORK_ORDER_OPERATIONS` pattern. The flower desk then
offers "schedule cutting crew" with the same preview/confirm as other operations.

**Acceptance:** a cut work order binds machine/operator (where relevant) and crew, completes
through the scheduler, and posts its labour cost to the enterprise ledger exactly once.

**Risks:** scheduler changes affect every operation; add the operation last in the list and test
that existing operations are untouched.

### P-06-2 The flower economic view is one stack with provenance `[exposure]`

**Backlog items:** B450, B511, B518, B565, B690, B693.

**Today:** the budget card shows revenue, cost and margin plus per-crop rows. The reports want
the per-cut stack and provenance (which ledger line produced each cost) and a decision on
whether a blocked outlet is per field or per drainage system (B511).

**Change:**

1. Extend `FlowerEnterpriseView` with a per-crop cost stack
   (`labourCents, coolerCents, packingCents, cullLossCents`) - already present in the engine
   budget rows but not all projected.
2. Link each row to its ledger line ids.
3. Record the outlet-block granularity decision (per field) in the engine and show it.

**Acceptance:** every displayed cent traces to a ledger posting id in a test; the total equals
the sum of the stack.

### P-06-3 Night settlement reaches the Inbox and Deadline wall `[state]`

**Backlog items:** B470, B431, B436, B627.

**Today:** the day-30 issue and due-day settlement must run in the Night system; expiry,
settlement, margin-call and cure-deadline notices should reach the Inbox and the deadline wall.

**Change:** ensure each Night-generated notice is published as an inbox entry and, when it has a
deadline, on the deadline wall. No new economics - only delivery.

**Acceptance:** a settlement notice appears in both places in a test that runs one Night.

### P-06-4 Processing batches: ids, spoilage and notices `[exposure]`

**Backlog items:** B022 (2 reports), B420, B670, B672, B673.

**Today:** spoilage behavior, lot minting and id formats are engine rules; resale fee math is engine-side.

**Change:** the processing desk shows the minted batch id, shelf-life remaining and spoilage share from engine values; the resale fee lines come from the engine. No UI minting.

**Acceptance:** a batch id shown by the UI equals the engine's persisted id; shelf-life remaining is the engine's number.

## 4. Full item inventory

All 34 items.

## 5. Cross-theme dependencies

- Labour and crew (theme 03).
- Storage and cooler assets (theme 05).
- Settlement and NAV (theme 01).
- Market outlets (theme 07).

## 6. Risks

| Risk | Mitigation |
|---|---|
| Scheduler change destabilizes other operations | Add last, test all existing operations |
| Cost stack double counts | Trace every line to one ledger posting |
| Batch ids drift | Read the persisted id only |

## 7. Owner questions

1. Is a blocked flower outlet per field or per drainage system? (Proposal: per field.)
2. Should saved flower seed and relicensing exist? (Proposal: only if the engine already models it.)

| Item | Module | Sub-type | Conf | Reports | Bullet |
|---|---|---|---|---|---|
| B022 | value-added-processing | rules-model | low | 2 (processing-03-canning-line, processing-04-freezing-line) | Spoilage behavior, lot minting and ids. |
| B1015 | flower-enterprise | rules-model | medium | 1 (44-negotiated-sale-farmer) | Buyer standing and reputation effects come from the reputation system. |
| B1048 | flower-enterprise | rules-model | medium | 1 (52-land-auction-farmer) | Lease and purchase accounting come from the land/finance systems. |
| B1067 | flower-enterprise | rules-model | medium | 1 (57-custom-hire-farmer) | Standing and dominance-guard rules come from the community/reputation system. |
| B1111 | flower-enterprise | rules-model | medium | 1 (68-noncrop-insurance-claim-farmer) | Event magnitude pricing comes from the event system. |
| B1115 | flower-enterprise | rules-model | medium | 1 (69-prevented-planting-indemnity-farmer) | The multi-day event and its loss determination come from the event system. |
| B417 | flower-enterprise | scheduler-night | medium | 1 (equipment-42-flower-cutter) | Cutting is not yet a schedulable work-order operation or specialty for `cut_flowers`; this is a core scheduler dependency. The UI must show the queue state honestly. |
| B450 | flower-enterprise | tool-contract | medium | 1 (finance-08-flower-enterprise-budget) | A flower enterprise economic view with per-cut revenue, cost stack and provenance is needed; the UI cannot assemble a trustworthy margin from raw tool output. |
| B470 | flower-enterprise | settlement-nav | medium | 1 (finance-13-coop-capital-call-and-default) | The day-30 issue and due-day settlement must run in the Night system; the UI cannot create a call. |
| B511 | flower-enterprise | rules-model | medium | 1 (infra-12-controlled-drainage-outlet) | Whether the outlet is blocked per field or per drainage system is an engine data-model decision. |
| B518 | flower-enterprise | rules-model | medium | 1 (infrastructure-09-flower-cooler) | Cooler resale value and lease compensation are engine/finance rules where they exist. |
| B565 | flower-enterprise | rules-model | medium | 1 (inputs-09-flower-seed-and-plugs) | Saved-seed and relicensing rules for flowers are engine rules where they exist. |
| B690 | flower-enterprise | rules-model | medium | 1 (program-04-eco-water-quality) | Soil-test turnaround randomness, composite counts and sampling-condition rules come from the precision-agronomy systems; the UI reports them. |
| B693 | flower-enterprise | rules-model | medium | 1 (program-05-eco-biodiversity) | Remote-sensing evidence generation and the habitat interpretation of intercropping/refuge practices belong to the crop and imagery systems; the UI reports what they provide. |
| B708 | flower-enterprise | rules-model | medium | 1 (seams-04-soil-test-nitrate-credit-recommendation) | Soil nutrient state is owned by the soil system; the UI reads and displays it. |
| B736 | flower-enterprise | rules-model | medium | 1 (sensor-06-prepaid-subscription-feeds) | Advice truth and noise come from the advice system; the feed changes fidelity, not facts. |
| B946 | flower-enterprise | rules-model | medium | 1 (22-stone-bruise-rock-ingestion-farmer) | Soil maps and field conditions come from the environmental and crops systems. |
| B959 | flower-enterprise | rules-model | medium | 1 (26-traceability-chain-audit-farmer) | Residue test science and outcomes belong to the food-safety system. |
| B979 | flower-enterprise | rules-model | medium | 1 (33-elevator-buyer-ranking-farmer) | Standing effects on offers belong to the reputation system. |
| B984 | flower-enterprise | tool-contract | medium | 1 (35-contract-default-appeal-farmer) | Default probability and buyer behavior come from the reputation and contract systems. |
| B990 | flower-enterprise | rules-model | medium | 1 (37-coop-patronage-farmer) | Co-op failure probability and write-down rules belong to the co-op system. |
| B1009 | value-added-processing | tool-contract | medium | 1 (42-processing-custom-slaughter-farmer) | Payment terms negotiated with a processor depend on the contract model. |
| B1096 | value-added-processing | rules-model | medium | 1 (64-flower-holiday-demand-farmer) | The shelf-life spoilage share and write-down rules are engine rules. |
| B1120 | value-added-processing | rules-model | medium | 1 (70-revenue-protection-guarantee-farmer) | Timeliness rules and claim keys are engine rules. |
| B420 | value-added-processing | rules-model | medium | 1 (equipment-42-flower-cutter) | Resale fee math is engine-side; the UI shows the published fee lines. |
| B431 | value-added-processing | settlement-nav | medium | 1 (finance-04-option-position) | Nightly expiry and settlement notices must reach the Inbox and Deadline wall. |
| B436 | value-added-processing | rules-model | medium | 1 (finance-05-futures-position) | Margin-call and cure-deadline notices must reach the Inbox and Deadline wall. |
| B627 | value-added-processing | rules-model | medium | 1 (manure-06-waste-duty) | The Night tick that advances waste deadlines is server-side; the UI reflects settled state. |
| B670 | value-added-processing | rules-model | medium | 1 (processing-01-cheese-line) | Spoilage share past shelf life, batch-minting rules and id formats. |
| B672 | value-added-processing | rules-model | low | 1 (processing-02-butter-line) | Spoilage behavior, lot minting and id format. |
| B673 | value-added-processing | rules-model | low | 1 (processing-05-curing-line) | Quality development during curing, spoilage behavior, lot minting and ids. |
| B720 | value-added-processing | settlement-nav | medium | 1 (seams-10-futures-margin-night-call-solvency) | Cash and payables postings flow through the finance system; the UI shows the ledger lines. |
| B755 | value-added-processing | rules-model | medium | 1 (water-05-frost-and-winterisation) | The winterisation deadline day and burst seeding are engine rules. |
| B953 | value-added-processing | rules-model | high | 1 (24-welfare-premium-farmer) | Processor acceptance policy comes from the processing system. |
