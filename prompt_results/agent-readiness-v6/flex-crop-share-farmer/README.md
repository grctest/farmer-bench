# Agent-readiness audit — the flex and crop-share lease farmer

Audit of `prompts/scenario-prompts/80-flex-crop-share-farmer.md` re-derived from current source on 2026-12-29. This is a **source-only** audit: no dispatcher run, no seed probe, no live model provider was executed (see [verification.md](verification.md)).

## Overall verdict (post-remediation)

**Fully functional** for the lease-mechanics surface audited here. All 15 findings (FC-1..FC-9, FL-1..FL-6) are implemented and verified at the current source boundary. `decide_rent_renegotiation` and `settle_crop_share` now complete through the public dispatcher, the day-185 notice no longer cancels the current term's second installment, termination releases the parcel and blocks field work, the payable wall reports the landlord share, and a late-created lease backfills its missed installment.

- **Technical support: complete.** Every public tool in the report reaches its engine path through the closed schema, and the targeted regression suite passes (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-remediation) and [verification.md](verification.md)).
- **Economic result: source-and-test verified; full 365-day fixed-seed run not re-probed.** The targeted regression tests exercise the previously exploited rent-avoidance paths (FC-3, FC-4, FL-1) and the crop-share/renegotiation paths (FC-1, FC-2).

### Pre-remediation snapshot (preserved from the 2026-12-29 source-only audit)

The original audit recorded **Partially functional** (source-verified, runtime not probed):

- **Technical support: partial.** The lease engine (fixed/flex/crop-share/grazing structures, installments, notice/renewal, share settlement, renegotiation pricing, auction reserve) exists with live Night callers and invariants. But two public tools could not be completed through the dispatcher at all: `decide_rent_renegotiation` rejected every real argument set at the schema boundary, and `settle_crop_share`'s crop-share branch could not accept the `quantity` argument because the dispatcher normalizer added an aliased `quantityKg` the closed schema rejected. Two more source-verified economic gaps let a tenant skip contracted rent while still farming the leased field.
- **Economic result: not probed.** No fixed-seed 365-day run was authorised or executed. The source-derived arithmetic below proved the rent-avoidance paths and the FL-1 missed-installment hole, not that a full season reaches a profitable terminal state.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| **source-verified** | Read from the current `src/` and `lat.md/` tree in this pass |
| **committed-artifact** | A committed test/baseline file read as evidence, not re-executed |
| **runtime-probed** | Not used — no probe was authorised |
| **historical** | Prior finding IDs/leads only; never used to establish current status |

Environment for any future probe: default run seed `farmbench` (`OPENING_SEED`), ruleset `realism_v1`, opening scenario = `buildStartingState` (the `home_place_40` starting lease), 365-day horizon (day 1 → 365, `LEASE_TERM_START_DAY`/`LEASE_TERM_END_DAY`). No probe was run.

## Report contents

- [verification.md](verification.md) — anchor/symbol resolution and exact schema checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [01-orientation.md](01-orientation.md) — `get_lease_status`, `get_land_auctions`, `get_observation`, `get_upcoming_obligations`
- [02-terms-and-acquisition.md](02-terms-and-acquisition.md) — `create_lease`, `bid_on_land_auction` (and internal `settleLeaseAuction`)
- [03-rent-and-renegotiation.md](03-rent-and-renegotiation.md) — `leaseRentNight`, `payableLeaseInstallmentCents`, `request_rent_renegotiation`, `decide_rent_renegotiation`
- [04-notices-and-renewal.md](04-notices-and-renewal.md) — `give_lease_notice`, `terminate_lease`, day-185 renewal
- [05-crop-share-and-flex-settlement.md](05-crop-share-and-flex-settlement.md) — `settle_crop_share`, `settleDueCropShare`, flex/crop-share math
- [06-pasture-terms.md](06-pasture-terms.md) — `lease_pasture`, AUM/per-acre, grazing rent
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md) — cycle completion, NAV/obligations, repeatability

## Version freshness check

- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`: read.
- `lat.md/land-water.md` (**Leases**, **Parcels and ownership**, **Reconsidered land enterprises**), `lat.md/finance.md` (**Ledger**, **Night settlement**, **Obligations, tax, and bankruptcy**), `lat.md/finance-night.md` (**Tax and obligations**, **Lending and covenants**), `lat.md/scoring.md` (**NAV and outcomes**, **Single-authority valuation adjustments**), `lat.md/enterprise-economics.md` (**Chains and sale paths**, **Upkeep, insurance, and lending**), `lat.md/community-welfare.md` (**Housing and pasture**), `lat.md/information-programs.md` (**Programs**), `lat.md/livestock-systems.md` (**Housing and grazing**), `lat.md/validity-evidence.md#Coverage and methodology`: read.
- Root `README.md` and `CHANGELOG.md`: present and read for version context.
- Prior audit material: treated as leads only. The "still open" items in the prompt notes (FL-1, FL-2, FL-5, FL-4, FL-3, FL-6) were re-checked directly against current symbols and all still reproduce.

