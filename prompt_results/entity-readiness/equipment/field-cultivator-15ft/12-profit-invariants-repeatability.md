# 12. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year through purchase or lease, diesel, depth
work, maintenance, repairs and lay-up against the seedbed and weed-flush
benefits achieved and ending NAV. Repeat a second year to prove condition,
residue, weed and compaction state persist, then drive the guard paths and
confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report
technical support and economic viability separately; one seed or a reference
margin does not prove this cultivator profitable.

## Verdict

**Partially functional (technical)** / **economic result not established**
(no runtime probe). Source-derived arithmetic shows a very small operating
cost relative to the implement's capital and haircut.

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Invariant hub | n/a | post-invoke and on tick | `assertStateInvariants` runs on post-invoke state in the dispatcher and inside `runTick` (summary every tick, full hub on Night/validateAlways) | machine condition/ids/structure refs; field wheel-seedbank/compaction bounds; ledger balance; unique machine ids | invariant throw names the offending field | — | `src/farmbench/runner/dispatcher.ts:1660`; `src/farmbench/engine/tick.ts:83-124`; `src/farmbench/engine/state/invariants.ts:256` | `source-verified` |
| Ledger post-once | n/a | every paid action | `postLedgerEntry` appends entries and requires balanced debits/credits; paid actions use `postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` so replays do not double-post | `ledger.postings[]` carries onceKeys; cash balance recomputed from the ledger (`accountBalanceCents`) | — | cash affects NAV directly; no double post | `src/farmbench/engine/ledger.ts:150+` | `source-verified` |
| Tick durability | n/a | every phase | `runTick` advances the phase, runs systems in canonical order, asserts summary invariants then the full hub; the machinery system runs wear/breakdown/calibration/odometer and Night maintenance/lay-up/cold exposure | condition, soil, weed, residue, compaction, odometer and lay-up state persist across ticks and the year boundary | `MACHINE_*`, `SERVICE_DUE`, `CULTIVATOR_DEPTH_UNCALIBRATED` notices survive | no double post across a tick | `src/farmbench/engine/tick.ts:83-124`; `src/farmbench/engine/machinery-system.ts:266+` | `source-verified` |
| Second-year persistence | `get_field_status`, `get_machinery_status` | any phase | condition writes (`withRecomputedResale`), `weedSeedbank`, `residueKgHa`, `compaction`, `seedbedYearIndex`, `laidUp/layUpYearIndex` are plain state fields; no per-year reset; seedbed is ignored when `seedbedYearIndex !== currentYearIndex` | values persist; the only expiry is the same-year seedbed check and the 6-night cold-exposure count reset by year | status readouts show the persisted values | NAV carries the carried condition | `src/farmbench/engine/crop-operations.ts:1632-1643`; `src/farmbench/engine/crop-interventions.ts:100-122` | `source-verified` |
| Conditioning the 40 ac loop | `start_work_order`/`activate_work_order` | — | source-derived: 40 ac, 4.6 m, 6 kph, 0.8 efficiency ≈ 5.46 ac/h → ~7.3 productive h → 102.6 L diesel; 0.37 condition points mild | seedbed 0.42 (uncalibrated) / 0.525 (calibrated); weed multiplier 0.933; compaction per policy | — | fuel ~13,850¢ at 135¢/L; no maintenance at this volume; lay-up 8,500¢ | `src/farmbench/engine/physics.ts`; `src/farmbench/engine/machinery.ts:1627`; `src/farmbench/engine/fuel-pricing.ts:16-55` | `source-verified` (arithmetic) |
| Capital basis | — | — | new 1,200,000¢ → after first wear the 25 % haircut puts NAV near 890k; used 630,000¢ → 261,000¢ (FC-02); lease 324,000¢/yr → 0 NAV | NAV carries the post-haircut quote | `get_machinery_status` shows resale each step | new/used/lease timeline | `src/farmbench/engine/machinery.ts:550-586`, `:1895-1910` | `source-verified` (arithmetic) |

## Source-derived reconciliation (not a runtime result)

Fixed-seed scenario record: seed `field-cultivator-15ft-audit-2026`, ruleset
`realism_v1`, difficulty `standard`, observability `full`, canonical opening
field `F-001` (40 ac), 365-day horizon. No dispatcher run was executed; the
numbers below are arithmetic from current constants, not observed outcomes.

| Line | New purchase | Used purchase | Lease |
|---|---:|---:|---:|
| Cash at acquisition | −1,200,000 | −630,000 | −27,000/mo (324,000/yr) |
| Opening book value | 1,200,000 (until first wear) | 261,000 (FC-02) | 0 |
| One 40 ac pass fuel (102.6 L @ 135¢/L) | −13,850 | −13,850 | −13,850 |
| Lay-up (if wintered) | −8,500 | −8,500 | −8,500 |
| End-of-year NAV (post-wear, ≈0.4 pt) | ~890,000 | ~261,000 | 0 |
| Capital round-trip loss (vs cash) | ~310,000 | ~369,000 | 324,000 |

Observations:

- **Operating cost is genuinely small**: ~2.6 L and ~346¢ per acre of diesel
  at 15 cm; the 3 % depth-gauge uplift (if wired, FC-01) would add ~415¢ per
  40 ac pass, not a material figure.
- **The capital basis dominates** the economics: the 25 % retained sale
  haircut alone costs 300k on a new 1.2M purchase and the used-basis defect
  (FC-02) costs 369k on a 630k purchase. A lease (324k/yr) is the least
  destructive route for a single 40 ac field but leaves no asset.
- **Benefit** is a bounded 8 % establishment uplift on a same-year seedbed plus
  a 6–7 % seedbank reduction (more on deep passes); this is nowhere near
  paying for a new purchase from 40 ac of cultivation alone.
- A 100-hour service restores condition to 100 at `machineMaintenanceCostCents`
  (floored at the restored NAV): for the condition-60 cultivator this is
  **300,000¢ cash** offset by ~300,000¢ of NAV gain — cash-heavy but NAV
  neutral. The implement's own 500 km odometer seam (~44 km per 40 ac pass)
  arrives around the 11th–12th pass, and the tractor's 100 engine-hour seam
  around the 14th pass, so a season of ~500 ac of cultivation reaches it
  either way.
- Therefore technical support and economic viability are reported separately:
  the loop works, but the entity is not a standalone profit centre; its value
  is the seedbed/weed benefit on the crop enterprise.

## Guard paths

| Guard | Run result (source) |
|---|---|
| Second same-equipment acquisition | `DUPLICATE_EQUIPMENT`, no cash |
| Underpowered tractor (< 150 hp) | `IMPLEMENT_INCOMPATIBLE`, no state change |
| No-till field | `TILLAGE_SYSTEM_CONFLICT`, no order |
| Wet/frozen | order paused before advance; no fuel/wear |
| Grounded/broken | `MACHINE_OUT_OF_SERVICE`, no binding |
| Service overdue | `DUE_SERVICE`, no binding |
| Cold start (summer diesel, freeze) | `COLD_START_REFUSED`, no binding |
| Rejected repair (low skill / no parts / no cash / pending) | no mutation; specific code |
| Replay of a settled repair / auction | `ALREADY_SETTLED` / once-keyed; no second post |
| Lease expiry | `machineryLeaseNight` repossesses once; `LEASE_RETURN` |
| `assertStateInvariants` / `postLedgerEntry` / `runTick` | present and wired (post-invoke, phase, tick) |

## Gaps

- **FC-01 (Medium)**, **FC-02 (Medium)**, **FC-03..FC-07 (Low)** — see
  `findings-and-fixes.md`.
- No runtime probe → no claim about observed terminal state or realised
  profit. A fixed-seed dispatcher run is required before economic viability can
  be asserted.

## Evidence classes

- `source-verified`: invariants/ledger/tick wiring; arithmetic reconciliation.
- `committed-artifact`: 33 tests in
  `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`.
- `runtime-probed`: none.

