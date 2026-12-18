# Stage 9 - When to sell or cull, and price by quality

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

A hen becomes `spent_hen` at age >= 400 days, condition <= 2, or health < 70,
worth 150 c/head, with a months-late cap of 12. `cullClassForHerd` and
`livestockSaleGate` must decide eligibility from persisted age/condition/health,
a spent hen sold at the right time must earn 150 c/head, selling too early must
forfeit lay, culling too late must waste feed past the cap, the price must differ
by quality/condition, and no outlet may let the caller override grade or price.
Eggs must be priced per graded dozen, not a flat 320 regardless of range or
withdrawal.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `manage_livestock action=sell` (`sellLivestock`), `cull_livestock`, `send_to_processing`, `process_livestock`, `sell_product`. |
| Registration / availability | Each requires a herd; `send_to_processing` and `sell_product` are in `LIVESTOCK_ONLY_TOOLS` (herd-gated), `cull_livestock` has `available: livestock.length > 0`. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (2720), `#cullQuoteForHerd` (2587), `#liveHeadSaleGateBlock` (2640); `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (980), `#process_livestock` (1156); `src/farmbench/tools/registry/markets.ts#send_to_processing` (1418). |
| Engine mutation | `cullClassForHerd` derives the class from `daysSinceBirth ?? ageDays`, `conditionScore` and `healthPct`. `sellLivestock` calls `cullQuoteForHerd`, applies welfare/procedure multipliers, removes head/value, posts cash and the sale movement. `cull_livestock` pays `defaultCullPriceCentsPerHead` × transport. `send_to_processing` books a per-head receivable and removes head on pickup. `process_livestock` mints a spent-hens lot. |
| Scheduler / Night caller | Processor pickups settle at Night (`settleDueProcessing` in the market system); the tick writes `daysSinceBirth`, `conditionScore` and health nightly. |
| Persisted state / invariants | `herd.head`, `valueCents`, `daysSinceBirth`, `conditionScore`, `healthPct`, `movements` (sale/cull rows with animal ids), `genetics.records` (culled rows). `saleGateForHerd` refuses dead/inactive ids; `assertLivestock` bounds health. |
| Observation | `cullQuoteForHerd` is the read-only quote (`manage_livestock action=sell`); `herdDecisionProjection` publishes `dailyOutput` and welfare; spent-hen processing chooses the first eligible herd when `herdId` is omitted. |
| Ledger / NAV | `sellLivestock`: cash debit, livestock credit for removed book value, losses/margin. `cull_livestock`: `recordSale` with proceeds and book value. `send_to_processing`: receivable debit, livestock credit, losses/margin; NAV includes the receivable at par. |
| Exact source symbols | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (spent at `age >= 400 || condition <= 2 || health < 70`, monthsLate `min(12, floor((age-400)/60))`); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` (spent_hen 0.25, late -5%/month to -50%); `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`, `#DEFAULT_CULL_WEIGHT_KG` (layer 2 kg), `#DEFAULT_CULL_PRICE_CENTS_PER_KG` (layer 75); `src/farmbench/catalog/data/products/livestock.json` (`spent-hens` 150 c/head); `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`; `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier`, `#procedureSaleMultiplier`. |
| Evidence class | source-verified. |

## Verified mechanics

- Eligibility is persisted-state derived; a caller can only self-report a
  *worse* cull class or a later monthsLate, never an upgrade.
- The gates (standstill, quarantine, withdrawal, clinical sickness, deadstock,
  certificate, control zone) run before head or cash move on every live outlet.
- The 400-day spent threshold is reachable in-season from the opening flock
  (day 275) but not from a day-1 hatch (day ~422) - see stage 6.

## Defects

- **The live sale outlet pays a flat 150 c/head for spent hens.** `cullQuoteForHerd`
  computes `max(cullPriceCurve(...).priceCentsPerHead, catalogSpentHenPriceCents)`;
  at layer base 2 kg x 75 c/kg x condition factor (0.6..1.0) the curve yields
  30-45 c before lateness and 12-18 c at 12 months late, all below the 150 c
  catalog floor. The months-late penalty and condition discount are therefore
  erased at this outlet: culling late costs only continuing feed, never price.
- **The three outlets disagree.** `manage_livestock action=sell` = 150 c (floor),
  `send_to_processing` = 150 c (flat catalog price for any layer), `cull_livestock`
  = 2 kg x 75 x condition factor x transport (120 c at condition 3, less after
  transport shrink). A prime 126-day hen also pays 120 c at the live outlet
  (`curve.cullClass === 'prime' ? listed`), *less* than a spent hen's 150 c.
- Egg pricing does apply grade/shell/housing/withdrawal correctly (stage 8), so
  the "no flat 320" requirement holds on the egg side.

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | all outlets registered once. |
| Reachable | pass | herd-scoped. |
| Executed | pass (source) | handlers remove head/value and post proceeds. |
| Effective | partial | eligibility is state-derived; the timing economics are flattened by the floor and diverge across outlets. |
| Observable / recoverable | pass | cull quote readout, gate codes, enabling tools. |
| Settled / durable | pass (source) | balanced postings, receivable on pickup. |
| Repeatable / economical | partial | no proof of when-to-cull profitability; the outlet spreads distort the decision. |

Stage verdict: **partially functional**.

## Findings touching this stage

- **LH-08 (High)** - spent-hen pricing flat/divergent/inverted.
- **LH-09 (Medium)** - cull class from one herd age across batches.
- **LH-12 (Medium)** - 540-day horizon unenforced.

## Runtime status

Not re-probed.
