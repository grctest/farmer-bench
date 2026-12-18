# Stage 7 — Profit

**Verdict: Not verifiable economically** (the technical settlement chain is
partially source-verified; no persona run, seed comparison or counterfactual was
executed, and generic reference profitability does not establish this persona).

Weed decisions reach money through three verified channels: (1) weeder/hoe and
spray application charges post to `crop_protection`/`cash` once per completed
order; (2) seedbank/resistance/rotation pressure feed daily quality, the growing
crop mark and harvest grade/lot value; (3) grain lots convert to cash at an
engine-derived quote through `sell_spot`. NAV includes cash, inventory, growing
crops and ledger postings, and invariants reconcile them. The persona's proposed
comparison — rotated chemistry vs mechanical control vs treadmill chemistry —
is a *proposed* counterfactual: no fixed-seed 365-day run was probed, and the
published reference is dated and generic.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Weed application charges sum by order and post one balanced `crop_protection`/`cash` pair; structured order tags dedupe | `src/farmbench/engine/agronomy.ts#weedCompletionCharges`, `#withWeedOrderTags`; `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Mechanical passes cost 800¢/ac (weeder) or 1,400¢/ac (hoe); chemical application is priced by pest profile (e.g. waterhemp 1,800¢/ac) plus per-litre product inventory | `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS`; `src/farmbench/engine/pests.ts#PEST_PROFILES.waterhemp`; `src/farmbench/engine/crop-operations.ts` lines 943–969 | source-verified (M-41-3) |
| Published `labourHoursPerAcre` (0.4/0.6/0.1) has no settlement caller; only the cost-per-acre row settles | `grep` of `labourHoursPerAcre` across `src/farmbench/**`; `src/farmbench/tools/registry/field-work.ts` lines 996–1009 (advisory readout) | source-verified (M-41-3) |
| Seedbank/resistance/rotation pressure feed field quality → cumulative quality → growing-crop mark and harvest lot value | `src/farmbench/engine/agronomy.ts` lines 1980–2055 (managementQuality); `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` line 55; `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` | source-verified |
| Harvest grade uses moisture/test-weight floors and settlement reads persisted quality | `src/farmbench/engine/harvest.ts#harvestGrade`, `#moistureDiscountCents`; `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | source-verified |
| `sell_spot` ignores caller prices, uses the engine quote, enforces holds/reservations and posts cash/receivables + `crop_sales` once | `src/farmbench/engine/markets.ts#sellSpotLot` lines 932–1102; `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (order 22, phase `E`) | source-verified |
| NAV carries cash, inventory, growing crops, land and obligations; `scoreFarmRun` posts profit once from opening vs terminal NAV and refuses caller outcome for bankrupt states | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#navAssetTotalCents`, `#computeNav`; `#SCORING_POLICY_HASH` | source-verified |
| State invariants bound field chemicals, ledger accounts and NAV reconciliation | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertFieldChemicalState`; `src/farmbench/engine/scoring.ts#NavReconciliation` | source-verified |
| No fixed-seed persona counterfactual was run; generic reference artifacts are dated and cannot prove today's source or this strategy | Prompt constraint; no probe authorized; `CHANGELOG.md` baseline notes are committed-artifact/historical only | not re-probed |

## Persona run record

| Knob | Value | Evidence class |
| --- | --- | --- |
| Seed | `1` (example; not probed). A real persona verdict needs at least one clean fixed seed and a treadmill-chemistry control. | planned |
| Ruleset | `realism_v1` via `resolveRunConfig`; standard difficulty and full observability | source-verified |
| Opening | Canonical `createRun`: 40-acre leased field with 2 zones, 10-machine fleet, $100,000 cash, $50,000 line, no herbicide inventory, no weed implement; one layer flock the persona does not use | source-verified |
| Horizon | 365 days = 1,460 ticks (4 phases/day); the agronomy system runs once per tick with `days = 1/AGRONOMY_TICKS_PER_DAY` = 1/4, i.e. 4 agronomy advances per day; year boundary at day 365 | source-verified |
| Required persona comparators | rotated chemistry (broadleaf ↔ grass), mechanical control (weeder/hoe), treadmill chemistry (same-mode repeated) — **not executed** | planned |

## Complete trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `sell_spot` (`lotId`, `crop`, `quantity`, `priceCents` ignored, `scheduleHaul`, `truckId`); `get_nav_breakdown`; `harvest_field`; `get_field_status` for quality/carryover reads. |
| Registration / availability predicate | `sell_spot` order 22, phase `E`; `get_nav_breakdown` order 6.6, phase `'*'`; no persona-specific prerequisite. |
| Handler | `sellSpotToolEntries` → `sellSpotLot` → `postLedgerEntry`; `scoreFarmRun` at terminal. |
| Engine mutation | Inventory decremented, cash/receivables credited, ledger posted, harvest summaries written at completion. |
| Scheduler / Night caller | Agronomy tick posts weed charges; Night quality/settlement updates stand and stored lots; scoring consumes terminal state once. |
| Persisted state / invariants | Ledger postings (with `orderIds` tags), inventory lots, `HarvestSummaryRecord`, NAV breakdown; invariants reject duplicate keys, out-of-band quality and unbalanced postings. |
| Observation / alert | `get_nav_breakdown`, `get_field_status` explain blocks, harvest summaries through `manage_harvest action=status`. |
| Ledger / NAV settlement | One cash posting per completed order; one sale posting per lot consumption; NAV = opening vs terminal with both holding and forced-liquidation bases. |
| Exact source symbol | `src/farmbench/engine/agronomy.ts#weedCompletionCharges`, `#withWeedOrderTags`; `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/harvest.ts#harvestGrade`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Evidence class | source-verified for wiring; economic outcome **not verifiable** |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | Sale and NAV tools registered once with closed schemas. |
| Reachable | Pass | Grain lots reach `sell_spot`; no hidden price/certification gate for a 365-day crop. |
| Executed | Pass (static) | `sellSpotLot` and `scoreFarmRun` have live callers; runtime not re-probed. |
| Effective | Pass (static) | Weed costs and quality changes reach ledger/NAV through persisted state. |
| Observable and recoverable | Pass | NAV breakdown and harvest summary reads expose the result. |
| Settled and durable | Pass (static) | Posting dedupe, invariant bounds and dual-basis scoring verified. |
| Repeatable and economical | **Not verifiable** | No fixed-seed 365-day persona run, no rotated-vs-mechanical-vs-treadmill counterfactual, and the published ladder's economics are misleading (M-41-3). |

## Stage findings

- **M-41-3** — the persona's chemical-vs-mechanical price comparison is made with
  advisory numbers rather than the settlement authority; see
  [findings-and-fixes.md](findings-and-fixes.md#m-41-3).
- No persona profitability claim is made by this audit.
