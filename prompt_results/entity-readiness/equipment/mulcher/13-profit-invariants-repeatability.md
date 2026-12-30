# 13 — Profit, invariants and repeatability

## Scope

Reconcile a 365-day fixed-seed run through purchase/lease, diesel, attach/travel, service,
breakdowns, parts, lay-up and resale, and credit the cover's biomass N and residue; prove a
second season persists condition/hours/service/intercrop memory; and separate technical
support from economic viability.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Purchase 1,200,000 c and lease 27,000 c × 12 = 324,000 c are the only acquisition charges | Pass | source-verified | `equipment.json` 597–599; `machinery.ts` 910–940, 1836–1870 |
| Diesel cost per pass | Pass | source-verified | 8 ac/h × 12 L/h → 1.5 L/ac; 40 ac = 60 L; at 120+15 c/L with no bulk tier = 8,100 c; 2% tier at 500 L = 7,938 c (`fuel-pricing.ts:16–60`) |
| Attach/travel charged once per attachment switch | Pass | source-verified | 0.5 h + 8 kph × 0.5 h = 4 km → `switchKm`, `switchHoursPending` (stage 03) |
| Service and repair quotes are the same numbers the ledger debits | Pass | source-verified | `machineMaintenanceCostCents` used by `runScheduledMaintenance`; `machineRepairQuote` used by `repair_machine` and `shop` |
| Cover termination credits | Pass | source-verified | 5,000 c/ac one-time per field-year + N credit 38 lb/ac (≈42.6 kg/ha at full biomass) + residue 0.6×biomass; `crop-operations.ts:1496–1615` |
| Repeatability: condition/hours/service/intercrop memory persists | Pass | source-verified | `applyMachineWear`, `runScheduledMaintenance`, `fieldHistory`, `intercrop.terminatedYearIndex` all persisted on state; `runTick` returns mutated state with invariants (`tick.ts:83–125`) |
| `assertStateInvariants` runs after every tool call and tick | Pass | source-verified | `runner/dispatcher.ts:1660`; `tick.ts:122`; `state/invariants.ts` (ledger cash == cash, unique machine ids, resale integers) |
| `scoreFarmRun` counts the machine or the proceeds once | Pass | source-verified | `scoring.ts:862` (asset), `scoring.ts:1848` (liquidation); sale removes the asset and credits cash (stage 11) |

## Source-derived economics (arithmetic, not a probe)

These are source-derived figures for the default opening, printed to show the magnitude —
they are not a claim that a fixed-seed run is profitable.

- **Lease:** 27,000 c/month × 12 = **324,000 c/yr**. For the 40-acre opening field (`F-001`),
  one `cover_mix` termination posts **5,000 c/ac × 40 = 200,000 c** (once per field-year),
  and one pass burns ~**8,100 c** of diesel and ~**0.25 condition points**. So a single 40-ac
  cover year does **not** cover a lease (200,000 < 332,100). The operator must add acres
  planted to cover to make the lease pay.
- **Purchase:** 1,200,000 c. One 40-ac cover year returns 200,000 c in cash and ~N/residue
  value not booked as cash, so payback exceeds six field-years at that scale.
- **Resale friction (new machine, immediately):** `realisticResaleValueCents` applies the
  25% used haircut → 900,000 c; `sell_machine` nets 900,000 − 3% − 15,000 = **858,000 c**
  (a 342,000 c round trip loss). Auction max gross is the NAV mark ×1.1 = 990,000 c, net
  ≤ 945,300 c. Buying and reselling is deliberately lossy.
- **Used path:** 630,000 c purchase carries 261,000 c NAV on arrival
  (696,000 × (1−0.4−0.1) × 0.75), so a used machine is cheap to hold but has a low resale.

**Economic result: not established.** No fixed-seed 365-day dispatcher run or probe was
executed in this pass; these figures only show the arithmetic direction.

## Technical support vs economic viability

- **Technical support:** all core mechanics exist and are wired (acquisition, capacity,
  wear, service, repair, lay-up, termination credit, resale/auction, invariants). The two
  outstanding defects are the missing implement requirement (MULCHER-H-01) and the
  unwired calibration debit (MULCHER-M-01).
- **Economic viability:** unresolved. Because a bare tractor can perform `mulch` and
  `terminate_cover` (MULCHER-H-01), an agent currently has no mechanical reason to buy or
  lease the mulcher; the catalogue price only matters if the capability gate is fixed.

## Outcome

Technical loop is present with one High gate defect; economics cannot be asserted without a
fixed-seed run. **Partially functional; economic result not established.**
