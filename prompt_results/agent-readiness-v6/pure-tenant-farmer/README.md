# Pure tenant farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/20-pure-tenant-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` (read-only).

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `1` (planned; no run executed) |
| Ruleset | `realism_v1` |
| Detail | `individual` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Evidence | source-only; runtime **not re-probed** |

## Verdicts

**Overall: Partially functional.**

- **Technical support: mixed, runtime not re-probed.** The standard opening
  is already a zero-owned-acre tenant farm (one starting lease, no owned
  parcels), leased parcels materialize plantable fields, and the acreage/NAV
  paths treat leased land correctly. But rent timing and lease termination are
  not sound: a lease taken mid-season can escape installments, and terminating
  a lease stops rent without releasing the field.
- **Economic result: not established.** No fixed-seed 365-day run was
  executed; tenant profitability is unproven, and T-01/T-02 make it
  artificially easy.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation |
| [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) | 2 Lease acquisition |
| [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) | 3 Farming leased acres |
| [stage-4-rent-settlement.md](stage-4-rent-settlement.md) | 4 Rent and settlement |
| [stage-5-renewal-exit.md](stage-5-renewal-exit.md) | 5 Renewal and exit |
| [stage-6-compliance-acreage.md](stage-6-compliance-acreage.md) | 6 Compliance and acreage |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | 7 Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings |
| [verification.md](verification.md) | evidence and limits |

## Headline findings

- **T-01 (High)** - rent is charged only on days 1 and 215. A lease created
  after day 1 and terminated at the day-185 renewal can use the land for up to
  184 days with no rent installment posted; with no notice it pays one half
  installment for the rest of the year.
- **T-02 (High)** - `terminate_lease` and the day-185 renewal mark the lease
  terminated but never remove the leased parcel or its materialized field, so
  the tenant keeps possession and can keep farming after rent stops.
- **T-03 (Medium)** - `terminate_lease` publishes advisory prepaid-rent and
  improvement-compensation figures but no enabling tool exists to settle
  them, so no cash ever posts.
- **F20-01 (re-verified resolved)** - `CROP_SHARE_KIND` is
  `crop_share_settlement` and is included in `PAYABLE_SCHEDULED_KINDS`, so the
  crop-share item is on the payable wall; the prompt's open status is stale.
- **T-04 (Low)** - the crop-share scheduled item carries gross revenue (or the
  base rent for flex), not the landlord's settled share, so the payable wall
  overstates that obligation.
