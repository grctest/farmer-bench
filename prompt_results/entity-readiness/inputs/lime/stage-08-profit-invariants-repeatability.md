# Stage 08 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for `lime` through purchase and application cost
against the yield/quality gained, repeat a second season to prove state
persistence and `assertStateInvariants` holds, and report technical support and
economics separately.

## Fixed-seed scenario definition (not yet executed)

- Seed `lime-audit-2026`; default ruleset; canonical opening farm `F-001`
  (40 ac, pH 6.5); horizon 365 days / 1,460 phase ticks.
- Opening state has **no lime inventory** and **no lime spreader** (see
  `src/farmbench/engine/scenario.ts#INVENTORY` and the catalog
  `starting_fleet`), so a full loop needs `buy_machine` (and kit) plus
  `order_input`.
- pH 6.5 is inside `[6,7]`; lime has no opening yield benefit. To make lime
  consequential within one year the scenario must acidify first:
  `src/farmbench/engine/soil.ts#acidificationPhDelta` = `min(0.5, lb N/ac ×
  0.0015)` applied by `applyFieldOperationCompletion` for synthetic N. Dropping
  from 6.5 to < 6.0 takes ≈ 334 lb N/ac of acidifying N (two ~200 lb N/ac
  passes), which is reachable in one season.

## Source-derived cost reconciliation

| Line | Arithmetic | Evidence class |
|---|---|---|
| Purchase | 3,500 ¢/t (`soil_amendment.json#lime`) × tons | source-verified |
| Capitalisation | `order_input` debits `prepaid_expenses`; delivery debits `inventory`; completion debits `fertilizer` and credits `inventory` at consumed value — one expense recognition | source-verified |
| Cost to reach full `phQualityFactor` from pH 5.5 | 0.77 t/ac × $35 = **$26.92/ac** | source-verified arithmetic |
| Cost to neutral 6.8 from pH 5.5 at saturation | 2 t/ac × $35 = **$70.00/ac** | source-verified arithmetic |
| Cost of default advisory (pH 5.5) | 4.81 t/ac × $35 = **$168.35/ac** | source-verified arithmetic |
| Yield/quality gain | `phQualityFactor` 0.85 → 1.0 at pH 6.0 (17.6% relative on the nutrient-quality input); this multiplies `cumulativeQuality` and harvest yield, but exact $ depends on crop, weather, other quality categories | source-verified mechanism; economics **not runtime-probed** |
| Over-application above 2 t/ac | zero additional pH response; pure extra cost | source-verified |
| Stale lime | 0.97 grading factor after 274 days without re-test | source-verified |

**Economic result**: source-derived arithmetic shows lime can pay at the
optimal-band rate but the default advisory can turn it unprofitable by
over-recommending. This is a **source-verified economic defect** (L-02), not a
runtime profit measurement.

## Invariants and durability

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs after
  each tick (`src/farmbench/engine/tick.ts#runTick`). Lime-specific checks:
  - `field.lime.status ∈ LIME_STATUSES`, optional applied date validity,
    `spreaderId` bounded (`src/farmbench/engine/state/invariants-foundation.ts`);
  - `lime_soil` work orders require `tonsPerAcre > 0` and integer
    `hopperLoads >= 1`;
  - work-order operation/effect consistency (`lime_soil` only on `fertilize`).
- `applyLimeWorkOrder` consumes exactly `tonsPerAcre × order.acres`; an
  underflow would throw a `TypeError` (harness fault), prevented in normal flow
  by the reservation check in `createLimeWorkOrder`.
- Persistence across a year boundary: `field.lime.appliedYearIndex` /
  `appliedDay` are absolute ordinals; `limeStaleStatus` compares absolute days
  (`appliedYear*365 + appliedDay`), and the soil pH is a persisted field value.
  A second year therefore inherits pH and lime status without caller state.
- Inventory/NAV: `src/farmbench/engine/scoring.ts` includes `state.inventory`
  in the harvest/NAV valuation and `scoreFarmRun` breakdown; the lime lot is
  cleared when consumed and expensed, so NAV cannot double count it.
- A second season of the same operations is expected to work from the persisted
  state, but no second-season run was executed.

## Technical support vs economics

- **Technical support**: loop is wired end to end in source (buy → deliver →
  book → activate → complete → soil/ledger → observation → invariants) with the
  defects listed in [findings-and-fixes.md](findings-and-fixes.md)
  (L-01, L-02, L-03, L-04, L-05, L-07).
- **Economics**: not runtime-evidenced; source arithmetic indicates the default
  advisory over-applies by 2.4–6.2× and can destroy the lime margin.

## Status

- Invariants and persistence: present (`source-verified`).
- Fixed-seed 365-day terminal run and second season: **not executed** (no
  dispatcher probe authorization).
- Outcome: **not verifiable at runtime; partially functional in source**.
- Runtime probe: not performed.
