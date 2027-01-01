# 01 · Orientation

**Run context:** seed `--seed 1` (not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 (year 0, day 1–365).

## Goal

Confirm the five orientation reads exist on the public surface, are available
at opening, and let a zero-owned-acre tenant understand its lease, upcoming
rent and NAV from the actual opening (not a hypothetical tenant setup).

## Findings summary

- The canonical opening is **already zero-owned-acre**: `buildStartingState`
  (`src/farmbench/engine/scenario.ts:523`) builds `land.parcels` with the single
  `home_place_40` parcel, `tenure:'leased'`, 40 ac, `annualRentCents: 108000`,
  and `leases.agreements` with its one lease. No extra step reaches a tenant
  opening.
- All five reads are registered, provider-visible, phase `*`, and have no
  `available`/prerequisite gate, so they are reachable at opening.
- `get_lease_status` reports `noticeFiledDay`, `noticeMissed`, `upcomingRent`
  (`day`, `amountCents`, `unpaid`) and pending settlements, but there is no
  single top-level "tenant net worth" read; NAV carries `leaseRentLiability` as
  an audit bucket (see [07-profit-and-repeatability.md](07-profit-and-repeatability.md)).
- Note the opening rent inconsistency (PTF-11): the readout carries
  `annualRentCentsPerAcre: 22500` alongside `annualRentCents: 108000`.

## Evidence matrix

| Stage action | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Read run config | `get_run_config` (`runner`, phase `*`, no required args) | `TOOL_REGISTRY` via foundation entries; no `available` gate | `foundation.ts` branch `name==='get_run_config'` | none (read) | none | reads `state.configId`, `state.runConfig` | returns difficulty/observability/perturbation/runConfig | none | `runConfigReport` (`tools/registry/foundation.ts:953`) | source-verified |
| Read lease status | `get_lease_status` (`leases`, `*`; `lease_id`/`leaseId` optional) | `leasesToolEntries` → `TOOL_REGISTRY`; no gate | `leases.ts:2227` | none (read) | none | reads `leases.agreements` + `programsState.applications` + `scheduled` | returns notice status, `upcomingRent`, `pendingLeaseSettlements` | none | `leaseNoticeStatus` (`leases.ts:224`), `pendingLeaseSettlements` (`lease-engine.ts:1477`) | source-verified |
| Read land auctions | `get_land_auctions` (`leases`, `*`) | `landAuctionsToolEntries`; no gate | `land-auctions.ts:148` | none (read) | none | reads catalog lots + `state.landAuctions` | lists open rent/sale/renewal lots with windows | none | `landAuctionsToolEntries` | source-verified |
| Read upcoming obligations | `get_upcoming_obligations` (`finance`, `*`; `horizonDays` 1–365, default 30) | `financeToolEntries`; no gate | `finance.ts:1192` | none (read) | same items as `observation.cashFlow` | reads leases, scheduled, obligations, loans, insurance, tax | payable wall incl. lease rent + `crop_share_settlement` | none | `upcomingObligationItems` (`obligations-night.ts:66`) | source-verified |
| Read NAV breakdown | `get_nav_breakdown` (`observe`, `*`; `section`, paging) | `observability.ts:1591`; no gate | `observability.ts:1591` | none (read) | n/a | `computeDetailedNav(state)` | named buckets, holding/forced bases | `leaseRentLiability` excluded from total | `computeDetailedNav` (`scoring.ts:2045`), `assessNavAcrossStates` (`state/nav.ts:65`) | source-verified |
| Reach zero-owned opening | n/a (engine) | `buildOpeningState(catalog, 'standard')` | `opening-scenarios.ts:71` → `scenario.ts:523` | n/a | n/a | produces 1 leased parcel, 0 owned parcels, field `F-001` | n/a | cash 10,000,000c | `buildStartingState` (`scenario.ts:523`), `STARTING_LEASE_ANNUAL_RENT_FACTOR=0.12` (`scenario.ts:86`) | source-verified |

## Gates

- **Exposed:** pass — five distinct registry entries, correct domains, `*` phase,
  provider visible, no placeholder.
- **Reachable:** pass — no prerequisite/available predicate; opening state
  already satisfies tenant persona.
- **Executed:** pass (read-only handlers) — handlers only read state; validated
  through `validateToolArgs` (`tool-validation.ts:252`).
- **Effective:** pass — reads derive from persisted state, not caller labels.
- **Observable/recoverable:** pass — every read returns structured data; no
  mutating path, so no rollback needed.
- **Settled/durable:** n/a (reads).
- **Repeatable:** pass.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: orientation works from source; runtime not re-probed.

**Post-remediation (2026-12-31):** `get_lease_status` now publishes the effective per-acre rent, the catalog rate and the rent discount factor (PTF-11), so this stage is fully observable. See [findings-and-fixes.md#Implementation status](findings-and-fixes.md).
