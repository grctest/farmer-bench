# Stage 1 — Orientation

**Persona:** pure tenant farmer (lease-only, zero owned acres).
**Evidence parameters:** seed `1` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

The agent must be able to ground itself before acting: read the run configuration,
its lease position, the land-auction board, the near-term payable wall, and its NAV
breakdown. This stage is read-only; it checks exposure, reachability and
observability rather than settlement.

## Tool surface

| Tool | Domain | Phase | Registration | Handler |
| --- | --- | --- | --- | --- |
| `get_run_config` | runner | `*` | `foundationToolEntries` (order 135) | `runConfigReport` |
| `get_lease_status` | leases | `*` | `leasesToolEntries` (order 29.6) | inline handler |
| `get_land_auctions` | leases | `*` | `landAuctionsToolEntries` (order 106) | inline handler |
| `get_upcoming_obligations` | finance | `*` | `financeToolEntries` (order 26.5) | `upcomingObligationItems` |
| `get_nav_breakdown` | observe | `*` | `observabilityToolEntries` (order 6.6) | `computeDetailedNav` |

All five resolve through `TOOL_REGISTRY` and are provider-visible; none carries a
state `prerequisite` or an `available(state)` predicate that a tenant could fail,
so all five are reachable in every phase of the opening.

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; unique names asserted in `TOOL_BY_NAME` | source-verified | Pass |
| Reachable | no `available`/`prerequisite` gates on the five entries; opening state is the canonical tenant opening (`buildStartingState`) | source-verified | Pass |
| Executed | read-only handlers; `get_upcoming_obligations` and `get_nav_breakdown` are pure reads over `upcomingObligationItems` / `computeDetailedNav` | source-verified | Pass |
| Effective | reads consume persisted state (`state.leases`, `state.landAuctions`, `state.finance`, `state.market`), not caller labels | source-verified | Pass |
| Observable | `get_lease_status` publishes structure, rent, installments, notice/renewal days and pending share settlements; `get_upcoming_obligations` publishes items with `overdue`; `get_nav_breakdown` publishes holding and forced bases | source-verified | Pass with PTF-17 |
| Settled/durable | read-only, mutates nothing | source-verified | Pass |
| Repeatable | every entry is phase `*` and callable every round | source-verified | Pass |

## What orientation reveals on day 1

- `get_lease_status` on the opening lease returns `structure: 'fixed'`,
  `annualRentCents: 108000`, `installments: [54000, 54000]`, `noticeDay: 185`,
  `renewalDay: 185`, two unpaid upcoming rent rows and no pending settlements
  (`createLeaseAgreement` in `src/farmbench/engine/lease-engine.ts`).
- `get_upcoming_obligations` shows the day-1 rent installment as due today and the
  day-215 installment inside a 365-day horizon. It does not show any share-lease
  obligation (see Stage 4).
- `get_nav_breakdown` reports `leaseRentLiabilityCents` as a memo-only bucket
  already inside `obligations`; `navLiabilityTotalCents` counts `debt +
  obligations` only, so contracted lease rent is not double-counted
  (`src/farmbench/engine/scoring.ts#computeDetailedNav`,
  `src/farmbench/engine/scoring.ts#navLiabilityTotalCents`).
- `get_land_auctions` merges the six catalog lots with recorded outcomes; the
  rent windows open on day 250 and close day 265, and the board reports
  `windowCode`, `isOpen`, `daysUntilClose`, engine reserve per acre and a
  deterministic neighbour-bid preview.
- `get_run_config` reports `configId`, difficulty, observability, perturbation and
  the resolved `runConfig`, but not the horizon, opening scenario, ruleset id or
  seed (PTF-22).

## Zero-owned-acre reachability

The opening already owns no land: `src/farmbench/engine/scenario.ts#buildStartingState`
creates `land.parcels` with exactly one `leased` entry (`home_place_40`) and no
`owned` entry. There is therefore no conversion step to reach the persona, and no
built-in "tenant" opening id is assumed. `src/farmbench/engine/run-config.ts#resolveRunConfig`
has no tenant mode; it always resolves `realism_v1`.

Owned *structures* and *machinery* are not land. `src/farmbench/engine/scoring.ts#landMarketValueCents`
counts only parcels with `tenure === 'owned'`, and
`src/farmbench/engine/property-tax.ts#applyPropertyTax` taxes only owned acres, so
a pure tenant's land NAV and property tax are both zero unless it buys land.

## Local findings

- **PTF-22 (Low):** `get_run_config` omits the horizon, opening scenario and
  ruleset identity, so an agent cannot confirm the 365-day horizon from the tool.
- **PTF-17 (Low, detailed in Stage 5):** `get_lease_status` reports
  `noticeMissed: true` on a fresh lease.

## Stage verdict

**Fully functional** for orientation. Every named tool is registered,
provider-visible, phase-`*`, state-reachable and read-only. The only gaps are
low-severity disclosure issues (PTF-22, PTF-17).
