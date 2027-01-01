# Verification — anchors, live callers and probes

Re-derived on 2026-12-29 from the current tree for `prompts/sales-prompts/47-deadstock-versus-cull-farmer.md`.
Evidence classes: `source-verified` (symbol resolved and caller chain traced), `runtime-probed` (seed 1 dispatcher run), `gap` (not verified).

## 1. Anchor resolution

| Symbol | Location | Status |
|---|---|---|
| `deadStockConditionSeverity` | `src/farmbench/engine/waste-system.ts:361` | resolves |
| `deadStockDeadlineHours` | `src/farmbench/engine/waste-system.ts:379` | resolves |
| `deadStockCompliance` | `src/farmbench/engine/waste-system.ts:392` | resolves |
| `deadStockDisposalGate` | `src/farmbench/engine/predation.ts:839` | resolves |
| `deadStockOverdueNoticeId` | `src/farmbench/engine/predation.ts:883` | resolves |
| `disposalClock` | `src/farmbench/engine/livestock-husbandry.ts:1488` | resolves |
| `staleDisposalClock` | `src/farmbench/engine/livestock-husbandry.ts:1590` | resolves |
| `advanceDisposalCompounding` | `src/farmbench/engine/livestock-husbandry.ts:1700` | resolves |
| `isDeadAnimal` | `src/farmbench/engine/livestock-cohorts.ts:1491` | resolves |
| `saleGateForHerd` | `src/farmbench/engine/livestock-cohorts.ts:1743` | resolves |
| `liveHeadSaleGateBlock` | `src/farmbench/tools/livestock/registry-livestock.ts:2690` | resolves |
| `saleLivestock` (`sellLivestock`) | `src/farmbench/tools/livestock/registry-livestock.ts:2770` | resolves |
| `cullQuoteForHerd` | `src/farmbench/tools/livestock/registry-livestock.ts:2625` | resolves |
| `chooseDisposalMethod` | `src/farmbench/engine/predation.ts:750` | resolves |
| `uncollectedCarcassCount` | `src/farmbench/engine/predation.ts:188` | resolves |
| `buildSalesObservationSlices` | `src/farmbench/engine/observe-views.ts:1574` | resolves |
| `boundSalesSlices` | `src/farmbench/engine/observe-views-slices.ts:164` | resolves |
| `husbandry_task` tool | `src/farmbench/tools/registry/animal-care.ts:370` | resolves |
| `cull_livestock` tool | `src/farmbench/tools/registry/animal-care.ts:997` | resolves |
| `get_cull_quote` tool | `src/farmbench/tools/registry/quotes.ts:466` | resolves |

## 2. Live-caller chains

| Helper | Live caller(s) | Effect |
|---|---|---|
| `deadStockDeadlineHours` | `predation.ts#deadStockDisposalGate`; `observe-views.ts#buildSalesObservationSlices` (disposal slice); `livestock-husbandry.ts#disposalClock` and `#staleDisposalClock`; `waste-system.ts` night inspection (hard-coded severity `0.5`, line 689) | Deadline window only — no state mutation by itself |
| `deadStockCompliance` | `livestock-husbandry.ts#disposalClock` (sets `DISPOSAL_LATE` → 15,000c fine in `husbandry_task dispose`); `livestock-husbandry.ts#staleDisposalClock` (drives `advanceDisposalCompounding`) | Mutates cash via fine/compounding and neighbour standing; **not** a sale gate |
| `deadStockDisposalGate` | `predation.ts#advancePredationNight` (overdue notice) and `predationAlerts` (observation alert); only for herds with `herd.predation !== undefined` | Notice/alert only |
| `deadStockOverdueNoticeId` | `advancePredationNight` | Idempotent notice id |
| `uncollectedCarcassCount` | `chooseDisposalMethod`, `predationRiskView`, `predationAlerts`, `predationIntroductionMultiplier` | Read-only count |
| `isDeadAnimal` | `saleGateForHerd` (scoped ids), `sellLivestock` (scoped dead check) | Gate only when a dead row exists in `herd.individuals` |
| `saleGateForHerd` | `livestockSaleGate` (`livestock-sale-gate.ts:719`), `food-safety-residue-lab.ts:67`, `observe-alerts.ts:5011` | Withdrawal/quarantine/standstill/deadstock gate |
| `sellLivestock` | `LIVESTOCK_ACTION_HANDLERS.sell` (`registry-livestock.ts:3701`) → `manage_livestock action:sell` | Real cash + book value + reputation |
| `husbandry_task task:dispose` | `scripted-day-loop.ts:553`; dispatcher tool registry | Real cash cost; clears care deadline and dead rows |
| `manage_predation action:dispose` | `predationToolEntries` mounted by the registry | Real cash cost; records care task, does **not** clear dead rows |

## 3. `lat.md` references checked

- `lat.md/environmental-systems.md#Waste handling` — dead-stock deadlines and duties (`WASTE_DUTY_REGULATIONS`, `deadStockDeadlineHours`, `deadStockCompliance`).
- `lat.md/livestock.md#Herds` — live mortality through `settleMortality`, sale/loss book value through the common ledger.
- `lat.md/compliance-trade.md#Food safety` / `#Shared outlet refusals` — withdrawal/hold gates that a sale re-checks.

## 4. Probe inventory (seed 1)

| Probe | Purpose |
|---|---|
| `probes/probe-deadstock-vs-cull.ts` | night mortality, observation slices, alert visibility, sale with carcass, disposal routes, dead-individual gate, cull sale authority |
| `probes/probe-deadstock-cull-notices.ts` | cull quote vs state class, late-death compounding, `DISPOSAL_DUE` preview and the latest-death reset |
| `.output.txt` beside each script | exact seed-1 numbers quoted in this report |

## 5. Gaps

- No 365-day (`--seed 1`) season run: capped at 6 simulated days because each `end_phase` tick is ~2–4 s and the audit budget does not permit 1,460 ticks.
- `advanceDisposalCompounding` charge confirmed only via injected state (single day-1 death at day 5); no natural multi-week run.

---

## Post-implementation verification (2026-12-31)

Re-verified against the fixed tree after the implementation pass. Commands and
results (only narrow, touched checks were run):

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-deadstock-versus-cull-farmer.test.ts` | 12 pass, 0 fail (F-01, F-02, F-03, F-04, F-06, F-07, F-08, F-09, F-11, F-13 regressions) |
| `bun test tests/unit/dead-stock-v6-findings.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/engine/chunk-t7-disposal.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/observation-alerts.test.ts tests/unit/engine/w6-livestock-environment.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-cull-cow-sale-farmer.test.ts` | 9 pass, 0 fail (report 45 parity untouched) |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | 16 pass, 2 fail (both pre-existing unrelated grain-lot/parked-order cases; the disposal enablingTool test updated to `husbandry_task action:dispose` passes) |
| `bun test tests/unit/tool-schema-parity.test.ts` | 6 pass, 1 fail (`sell_spot.basis_cents_per_bu`, pre-existing) |
| `bun test tests/unit/v6-livestock-sales.test.ts` | 20 pass, 1 fail (pre-existing vet-clearance case) |
| `bun test tests/unit/engine/livestock-breeding-health.test.ts` | 23 pass, 3 fail (pre-existing cull-price / treatment-script cases) |
| `bunx biome check <touched files>` | 0 errors; only pre-existing warnings/info in `care.ts`/`animal-care.ts` |
| `bun prompt_results/agent-sales-readiness-v2/47-deadstock-versus-cull-farmer/probes/probe-deadstock-vs-cull.ts` | see output below |
| `bun prompt_results/agent-sales-readiness-v2/47-deadstock-versus-cull-farmer/probes/probe-deadstock-cull-notices.ts` | see output below |

### Re-run probe evidence (seed 1)

`probe-deadstock-vs-cull.ts` now reports:

- `AFTER_NIGHT` — death movement `MV-H-001-1` with `uncollected: 1`, `deadIndividuals: 0`.
- `OBS_SALES_KEYS` now contains `disposal` and `culls` on the bounded observation.
- `OBS_CARCASS_ALERTS` is populated **before** `manage_predation action=register`:
  `{"id":"predation:dead-stock:H-001","requires":"husbandry_task action:dispose","deadlineHoursRemaining":9,"enablingTool":"husbandry_task"}`.
- `SELL_WITH_UNDISPOSED_CARCASS` → `{"code":"DEADSTOCK_NOT_SALEABLE","cashDelta":0}` (was `OK` +128c).
- `HUSBANDRY_DISPOSE_NO_DEATHS` → `{"code":"OK","disposalCode":"DISPOSAL_ROUTINE","cashDelta":0}` (was −7,500c).
- `PRED_DISPOSE` → `costCents: 1800`, `uncollected: 0`.

`probe-deadstock-cull-notices.ts` now reports:

- `SALES_SLICES` — `boundedHasCulls: true` (and `disposal` included).
- `GET_CULL_QUOTE` → `priceCentsPerHead: 63609, cullClass: "dairy_cow", enablingTool: "manage_livestock action:sell"`.
- `CULL_SALE_MANAGE_LIVESTOCK` → `priceCentsPerHead: 124, netRevenueCents: 118`; `CULL_SALE_CULL_LIVESTOCK` → `priceCentsPerHead: 124, payoutCents: 120` (commission difference only; per-head parity holds).
- `HUSBANDRY_DISPOSE_NO_DEATHS` → cash delta 0.
- `STALE_PREVIEW` → `deadlineDays: 1.375` from the severity-scaled deadline (no longer the hard-coded 2).
- `LATEST_DEATH_RESET` → `disposeCode: DISPOSAL_LATE`, `DISPOSAL_COMPOUND` notices present (oldest-death clock now accrues).

> Note: the two original probes still contain a synthetic step that marks an
> `individuals` row dead while leaving `head` unchanged. The current shared
> tree's livestock invariant (`herd head must equal the living individual
> rows`) rejects that hand-edited state before the sale gate runs
> (`INVARIANT_VIOLATION`), so those specific probe steps no longer reach the
> gate. This is not a deadstock-lens regression: the new regression test
> `F-13` covers the scoped-deadstock reason with a valid state, and `F-01`
> covers the live mortality path via the dispatcher.

### F-16 status

The 365-day fixed-seed season sweep is **Blocked** by the task budget (a
365/730-day sweep is explicitly excluded from the verification allowed for this
pass). The short-horizon seed-1 evidence above plus the targeted regression
tests are the implemented verification.

### Stale golden / reference note

`SALES_SLICE_FLOOR` now pins `disposal` in addition to `culls`; bounded
`get_observation` payloads change by the added slice. Golden/reference update
commands were not run per task rules.
