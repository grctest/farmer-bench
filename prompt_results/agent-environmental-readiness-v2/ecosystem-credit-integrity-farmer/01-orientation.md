# 1. Orientation

## Question

Does the agent see enrolled enterprises, credit balances, verification, and NAV
treatment?

## What the design says

`lat.md/marketing-channels.md#Ecosystem markets` describes carbon, water and
biodiversity programmes that enroll land, verify against practice, pay per
credit and claw back on permanence breach, with `ecosystemNavCents` carrying
credit value into NAV. `lat.md/tool-domains.md` and `lat.md/tool-catalog.md`
place the ecosystem tools in the `ecosystem_markets` domain.

## What is exposed (runtime-probed, seed 1)

| Surface | Tool | Result |
|---|---|---|
| Ecosystem portfolio | `get_ecosystem_markets` | `{records: [], totalNavCents: 0, totalPendingClawbackCents: 0}` on a fresh run; per-record `navCents` and `pendingClawbackCents` once a record exists |
| Programme catalogue | `get_observation` → `catalogues.ecosystemPrograms` | 3 programmes with `kind`, `practice`, `contractYears` (5/3/5), `creditRatePerAcreYear` (0.35/12/1), `creditPriceCents` (1800/900/2200), `registryFeeCentsPerAcre` (350/250/400), `enablingTool: 'enroll_ecosystem_market'` |
| Credit count | `get_observation` → `externalities.ecosystemCredits` | integer count of `status === 'verified'` records (0 before verification) |
| Sales decision slice | `get_observation` → `sales.ecosystem` | **never present** — see F5 |
| Land enterprises | `get_land_enterprise_status` | active enrolments, cash flows, duty alerts |

Sources: `src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool`,
`src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue`,
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (the
`ecosystemRecords` block), `src/farmbench/engine/observe-views.ts#projectExternalities`,
`src/farmbench/engine/observe.ts#buildObservation`,
`src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`.

## What is broken or missing for an agent

- **The `sales.ecosystem` slice is always pruned (Medium, F5).**
  `buildSalesObservationSlices` builds the ecosystem slice at line ~2673 and
  `boundSalesSlices` prunes it under the 900-char budget
  (`SALES_SLICE_CHAR_BUDGET`); with an enrolled record present the unbounded
  slices are 12,435 chars and the bounded set contains only `saleableLots`,
  `gradeDiscountLadder`, `assetSales`, `elevator`. `get_observation` therefore
  never surfaces ecosystem records, evidence counts or settlement quotes. The
  agent must know to call `get_ecosystem_markets`.
- **The observation catalogue hides the one-season option (Medium, F6).**
  `ecosystemProgramCatalogue` publishes the catalog `contractYears` (5/3/5) and
  points at `enroll_ecosystem_market`, the 3–5 year tool. Nothing in the
  observation names `enroll_ecosystem_market_season` or the 1-year term, even
  though `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` exists precisely so a single
  season can settle.
- **Enabling tool is status-blind (Low, F8).** The ecosystem observation slice
  sets `enablingTool: 'settle_ecosystem_credits'` for every record
  (`observe-views.ts`), including `enrolled` ones that must first be verified.
- **Weak credit-status signal in the core observation.** The only always-present
  ecosystem field in `get_observation` is a bare verified-record count
  (`externalities.ecosystemCredits`); credit units, quote value and pending
  clawback are only in `get_ecosystem_markets`.

## What works

- `get_ecosystem_markets` is registered read-only, phase `*`, and returns
  records plus `navCents`, `pendingClawbackCents`, `totalNavCents` and
  `totalPendingClawbackCents` (`advanced-systems.ts`, order 117).
- Programme terms are published from the real catalog
  (`src/farmbench/catalog/data/ecosystem-markets/programs.json`), with rates
  read from `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`.
- The land-enterprise status tool reports its enrolments/cash flows separately.

## Evidence

- `probes/probe-ecosystem-loop.seed1.out` → `orientation`.
- `probes/probe-profit.seed1.out` → `arm2Steward.checkpoints` (all
  `ecosystemBucketCents` after settlement are 0, i.e. cash).
- Static: `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET`
  and `#SALES_SLICE_PRUNE_ORDER` (ecosystem at position 12).

## Fix directions

1. Publish a compact ecosystem block in the top-level observation (records
   count, verified count, total quote cents, pending clawback) independent of
   the 900-char sales budget, or move `ecosystem` into `SALES_SLICE_FLOOR` and
   trim its rows instead of deleting it.
2. Add `seasonContractYears: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` and
   `seasonEnablingTool: 'enroll_ecosystem_market_season'` to
   `ecosystemProgramCatalogue`.
3. Choose the per-record `enablingTool` from `record.status`
   (`verify_ecosystem_credits` for `enrolled`, `settle_ecosystem_credits` for
   `verified`).
