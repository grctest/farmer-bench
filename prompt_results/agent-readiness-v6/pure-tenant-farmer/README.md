# Pure tenant farmer — agent readiness audit (v6)

Boundary-case audit of FarmBench for one narrow strategy: **a tenant farmer who owns
no land**. Every acre is leased under fixed cash rent, flex, crop-share, or
pasture/grazing terms, farmed for one full 365-day season.

## Evidence parameters

| Parameter | Value |
| --- | --- |
| Seed | `1` (declared for the intended probe; no run was executed) |
| Ruleset | `realism_v1` (`resolveRunConfig` forces it) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`SEASON_HORIZON_DAYS`, `TICKS_PER_CROP_YEAR`) |
| Provider | none invoked (no operator authorization) |
| Dispatcher probe | none (no operator authorization) |

Every material claim in this audit is labelled **source-verified**,
**committed-artifact**, **runtime-probed** (none in this report), or **historical**.
A source-derived impossibility can establish a defect; it cannot establish that a
dispatcher path succeeds at runtime.

## Overall verdict

**Partially functional.**

- **Technical support: partial.** The zero-owned-acre opening is real and the
  crop/lease tooling is reachable, but the tenant loop contains critical defects:
  a terminated lease keeps its land and stops its rent, share leases have no
  automatic rent, and several advertised lease/program arguments are not
  expressible through the exported tool schemas.
- **Economic viability: not established.** No fixed-seed 365-day run was made, so
  neither profitability nor loss is claimed. The opening lease is carried at a
  heavily discounted calibrated rent, while new leases price at the published
  band floor; source arithmetic alone cannot settle the season result.

The source audit establishes defects and supports a partial technical verdict. It
does **not** claim that any dispatcher path succeeds at runtime.

## Opening state (what "zero owned acres" actually means)

`src/farmbench/engine/scenario.ts#buildStartingState` opens with:

- `land.parcels`: exactly one parcel, `home_place_40`, tenure `leased`, 40 acres,
  annual rent `108,000` cents (`STARTING_LEASE_ANNUAL_RENT_FACTOR` = 0.12 of the
  catalog $225/ac rent).
- one field `F-001` of 40 acres, already carrying two realism zones, a grid
  reference, per-zone soils, microclimate and setbacks.
- owned structures and a 10-machine fleet worth about 17,800,000 cents of resale,
  plus 60 layer hens and 10,000,000 cents of cash.

So the canonical opening already owns **no land acres**; the pure tenant does not
need a special opening. What it does not have is a *tenant-only* mode: the same
opening also hands it an owned farmstead fleet and a livestock herd. The catalog
loader requires exactly one 40-acre starting lease.

## Stage verdicts

| # | Stage | Verdict | Anchor document |
| --- | --- | --- | --- |
| 1 | Orientation | Fully functional (Low schema/identity gaps) | [01-orientation.md](01-orientation.md) |
| 2 | Lease acquisition | Partially functional | [02-lease-acquisition.md](02-lease-acquisition.md) |
| 3 | Farming leased acres | Partially functional | [03-farming-leased-acres.md](03-farming-leased-acres.md) |
| 4 | Rent and settlement | Partially functional | [04-rent-and-settlement.md](04-rent-and-settlement.md) |
| 5 | Renewal and exit | Partially functional | [05-renewal-and-exit.md](05-renewal-and-exit.md) |
| 6 | Compliance and acreage | Partially functional | [06-compliance-and-acreage.md](06-compliance-and-acreage.md) |
| 7 | Profit and repeatability | Not verifiable (source-only) | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) |

## Findings summary

Full detail, fixes and regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

| ID | Severity | One-line |
| --- | --- | --- |
| PTF-01 | Critical | Terminating or noticing a lease never releases the land; rent stops but the field stays farmable forever |
| PTF-02 | High | Flex/crop-share leases post no rent unless the agent settles them; crop-share has no floor and can be settled for one bushel |
| PTF-03 | High | `create_lease` exported schema omits the honoured `structure` argument, so share leases are not expressible |
| PTF-04 | High | `decide_rent_renegotiation` cannot express `decision`/`answer`; the whole renegotiation loop is dead |
| PTF-05 | High | `settle_negotiated_lease` treats a negotiated total rent as per-acre rent, so a negotiated discount can multiply rent by acres |
| PTF-06 | High | Lease acquisition has no cash, credit or standing gate and no lease cap; direct leases bypass auction windows and competition |
| PTF-07 | Medium | Leases taken mid-year skip past installments; the payable wall lists them as overdue forever while NAV drops them |
| PTF-08 | Medium | Acquired fields are whole-field shells without zones, grid, microclimate, parcel features or setbacks |
| PTF-09 | Medium | Unbound `lease_pasture` without `parcelId` writes a parcel with an empty id (`??` fallback is dead) |
| PTF-10 | Medium | `inspect_pivot` lets a caller stamp pivot uniformity and clear clogs for free |
| PTF-11 | Medium | Rent renegotiation is self-dealt with no once-per-year guard; `lastRenegotiatedYearIndex` is never read |
| PTF-12 | Medium | There is no clean renewal: a timely notice terminates, while automatic renewal adds a compounding 5% missed-notice uplift |
| PTF-13 | Medium | Fractional lease acres or bids can throw a `RangeError` out of `createLeaseAgreement`, which the dispatcher scores as `HARNESS_ERROR` |
| PTF-14 | High | `enroll_crp` cannot express `leaseId`, so a lease-only farm cannot enroll its own leased parcel |
| PTF-15 | Medium | `close_program_documents` cannot express `documents`; the filing path is unusable |
| PTF-16 | Medium | The crop-share payable wall shows the gross lot revenue, roughly twice the landlord share actually posted |
| PTF-17 | Low | `get_lease_status` reports `noticeMissed` on a fresh lease and right after a renewal |
| PTF-18 | Low | `leaseRenews` and the possession model (`leaseRightsForTerm`) have no production caller |
| PTF-19 | Low | The `home_place_40` rent auction can never settle while the starting lease exists |
| PTF-20 | Low | `settle_negotiated_lease` advertises `parcelId` but neither reads nor echoes it |
| PTF-21 | Low | Lease-binding authority is enforced on some tenancy verbs but not on `bid_on_land_auction`, `lease_pasture`, `buy_land` or `sell_land` |
| PTF-22 | Low | `get_run_config` omits horizon, opening scenario and rules identity |

## Method and constraints

- Source-first: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `normalizeToolArgKeys`/`validateToolArgs` →
  `invokeTool` → handler → engine → Night → observation → ledger/NAV →
  invariants.
- Design docs read: the non-test Markdown files directly under `lat.md/`, plus
  `README.md` and `CHANGELOG.md`, with special attention to `land-water.md`,
  `finance.md`, `finance-night.md`, `scoring.md`, `enterprise-economics.md`,
  `compliance-trade.md`, `information-programs.md`, `crops.md`,
  `crop-operations.md`, `scheduler.md`, `state-model.md`, `state-seams.md`,
  `invariants.md`, `tool-catalog.md`, `tool-plumbing.md`, `lat.md` and
  `provenance-integrity.md`.
- Not run, by operator constraint: `bun test`, the full check chain, a live model
  provider, or any dispatcher probe.
- Not read: `plans/`, `deferred/`.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Deliverables

- `README.md` (this index)
- `01-orientation.md` … `07-profit-and-repeatability.md` (one per section-3 stage)
- `findings-and-fixes.md`
- `verification.md`
