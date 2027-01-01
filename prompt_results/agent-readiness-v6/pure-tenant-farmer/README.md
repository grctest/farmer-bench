# Pure tenant farmer (lease-only, zero owned acres)

Audit of `prompts/scenario-prompts/20-pure-tenant-farmer.md` against the current
source tree (2026-12-28). A tenant who owns no land: every acre is leased
(fixed/flex/crop-share/grazing), the agent farms it, pays rent/installments,
honours notice/renewal dates, files acreage/program documents, and must reach a
profitable day-365 settlement.

## Run context (all evidence in this report)

| Item | Value |
|---|---|
| Seed | `--seed 1` (target 365-day probe; **not executed** in this pass) |
| Ruleset | `realism_v1` (default `resolveRunConfig` ruleset id) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`), built by `buildOpeningState` → `buildStartingState` |
| Horizon | 365 days (crop year 0, day 1–365; `LEASE_TERM_START_DAY=1`, `LEASE_TERM_END_DAY=365`) |
| Evidence classes | `source-verified`, `local-static-check` (schema/validator invoked locally), `not runtime-probed` |
| Operator authorization for fixed-seed dispatcher probe | not requested; none run |

Opening facts (source-verified, `src/farmbench/engine/scenario.ts#buildStartingState`):
`state.land.parcels` contains only `home_place_40` (`tenure:'leased'`,
40 ac, `annualRentCents: 108000`), `state.leases.agreements` contains its one
agreement, `state.fields` contains `F-001` (40 ac, parcels `home_place_40`),
cash is 10,000,000c and the operating line is 5,000,000c. The canonical opening
is **already a zero-owned-acre tenant farm**; no extra setup is needed to reach
the persona's starting state.

## Verdict (post-remediation, 2026-12-31)

- **Overall: Functional.** All eleven findings in this report are implemented and
  verified against the current source (see
  [findings-and-fixes.md#Implementation status](findings-and-fixes.md)). A tenant
  can acquire fixed/flex/crop-share/grazing leases, farm the leased acres, settle
  rent (fixed/grazing by Night, flex/crop-share through `settle_crop_share`),
  give notice, renegotiate or terminate without keeping rent-free possession, and
  file acreage/program documents whose cap matches real acreage.
- **Technical support: Functional.** Every stage gate in
  [verification.md](verification.md) is now met; the lease→farm→rent→settle→renew
  loop is wired through the public registry with boundary-validated arguments.
- **Economic result: not established by a fixed-seed run.** No 365-day
  dispatcher run was executed, so dollar-level profitability and NAV
  reconciliation over the year are still unmeasured. The opening rent discount
  (`STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12`) is now disclosed on the
  `get_lease_status` readout (`annualRentCentsPerAcre`,
  `catalogAnnualRentCentsPerAcre`, `rentDiscountFactor`) instead of hidden, so an
  analyst can see why reference profitability does not transfer to a
  catalog-priced lease. The lease-acquisition and rent gates that previously
  distorted any profit result (PTF-01, PTF-02, PTF-06) are fixed.

### Pre-remediation verdict snapshot (2026-12-28)

- **Overall: Partially functional** (source-verified). The core lease→farm→rent→
  settle loop is wired through the public registry, but several gates fail:
  terminated leases keep plantable possession (Critical), mid-season lease
  acquisition skips/defaults installments while the payable wall reports them
  overdue (High), and the renegotiation decision tool is unreachable (High).
- **Technical support: Partially functional.** Core stages (orientation, lease
  acquisition, production, fixed/flex/crop-share settlement, acreage filing,
  renewal) are source-wired end to end; displayed/tool-schema defects and the
  termination hole prevent "fully functional".
- **Economic result: not established.** No fixed-seed 365-day run was executed,
  so profitability, NAV reconciliation and a second lease cycle are unproven by
  runtime evidence. The opening rent is heavily discounted
  (`STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12`, $27/ac vs the $225/ac catalog
  rate), so reference profitability would not transfer to this persona anyway.

## Report contents

| File | Stage |
|---|---|
| [verification.md](verification.md) | Evidence classes, symbols verified, probe status, gates summary |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [01-orientation.md](01-orientation.md) | Orientation tools and reachable tenant state |
| [02-lease-acquisition.md](02-lease-acquisition.md) | `create_lease`, `lease_pasture`, `bid_on_land_auction` |
| [03-farming-leased-acres.md](03-farming-leased-acres.md) | Inputs, planting, irrigation, harvest, work orders |
| [04-rent-and-settlement.md](04-rent-and-settlement.md) | `leaseRentNight`, `settle_crop_share`, payable wall |
| [05-renewal-and-exit.md](05-renewal-and-exit.md) | Notice day 185, renewal, termination, renegotiation |
| [06-compliance-and-acreage.md](06-compliance-and-acreage.md) | Acreage reports, ARC/PLC, spot checks, FSA payment |
| [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Day-365 reconciliation, NAV, second-cycle path |

## Method

1. Read `lat.md/` design docs (non-test) plus `README.md` and `CHANGELOG.md`
   (source-first; prior reports did not establish current status).
2. Traced each stage from `TOOL_REGISTRY` through
   `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState`,
   `validateToolArgs` / `normalizeToolArgKeys`, `invokeTool`, handler → engine
   mutation → Night/scheduler caller → observation → ledger/NAV → invariants.
3. Verified exported schemas and validator behaviour locally with Bun against
   the live registry (static, no seed/state mutation, no dispatcher run).
4. Did **not** run `bun test`, the full check chain, or any live model provider.
   Runtime behaviour is marked **not runtime-probed** throughout.

## Findings index (post-remediation, 2026-12-31)

| Id | Severity | One-line | Status |
|---|---|---|---|
| PTF-01 | Critical | Terminated lease keeps plantable field/parcel forever (rent-free farming) | Implemented and verified (pre-existing release + reassessed) |
| PTF-02 | High | Mid-season lease acquisition skips day-1 installment; wall reports it overdue | Implemented and verified (pre-existing backfill) |
| PTF-03 | High | `decide_rent_renegotiation` unreachable from provider schema | Implemented and verified (explicit input schema) |
| PTF-04 | Medium | `create_lease` provider schema omits `structure` (flex/crop-share undiscoverable) | Implemented and verified |
| PTF-05 | Medium | `lease_pasture` provider schema omits `fieldId`/`parcelId` (bound-field path hidden) | Implemented and verified (schema + boundary policy fix) |
| PTF-06 | Medium | Day-185 renewal overwrites current-term installments before day-215 payment | Implemented and verified |
| PTF-07 | Medium | `farmAcreageForAid` double-counts `pastureAcres` on grazing fields | Implemented and verified |
| PTF-08 | Medium | Leased fields lose `parcelFeatures`, so irrigation observations diverge from the order gate | Implemented and verified |
| PTF-09 | Low | Exported schema vs validation-schema drift (narrow doc vs permissive schema) | Implemented and verified |
| PTF-10 | Low | `createLeaseAgreement` allows zero rent, which trips `assertLeaseRentObligations` | Implemented and verified |
| PTF-11 | Low | Opening lease stores per-acre rate 22500 but annual rent 108000 (12% factor) | Implemented and verified |

### Pre-remediation findings index (2026-12-28)

| Id | Severity | One-line |
|---|---|---|
| PTF-01 | Critical | Terminated lease keeps plantable field/parcel forever (rent-free farming) |
| PTF-02 | High | Mid-season lease acquisition skips day-1 installment; wall reports it overdue |
| PTF-03 | High | `decide_rent_renegotiation` unreachable from provider schema |
| PTF-04 | Medium | `create_lease` provider schema omits `structure` (flex/crop-share undiscoverable) |
| PTF-05 | Medium | `lease_pasture` provider schema omits `fieldId`/`parcelId` (bound-field path hidden) |
| PTF-06 | Medium | Day-185 renewal overwrites current-term installments before day-215 payment |
| PTF-07 | Medium | `farmAcreageForAid` double-counts `pastureAcres` on grazing fields |
| PTF-08 | Medium | Leased fields lose `parcelFeatures`, so irrigation observations diverge from the order gate |
| PTF-09 | Low | Exported schema vs validation-schema drift (narrow doc vs ~2005-key permissive schema) |
| PTF-10 | Low | `createLeaseAgreement` allows zero rent, which trips `assertLeaseRentObligations` |
| PTF-11 | Low | Opening lease stores per-acre rate 22500 but annual rent 108000 (12% factor) |
