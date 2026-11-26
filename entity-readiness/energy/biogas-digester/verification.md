# Verification — biogas digester

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or model provider. Labels: **source-verified** (current source), **committed-artifact** (dated repo/design artifact), **historical** (prior audits), **runtime-probed** (none). No runtime success claimed.

## Symbol verification (grep)

Present: `buildDigester`, `DIGESTER_MIN_HEAD`, `DIGESTER_CAPITAL_CENTS`, `DIGESTER_ANNUAL_REVENUE_CENTS`, `BIOGAS_REVENUE_IS_FLAT`, `settleBiogasRevenue`, `digesterNavDeltaCents`, `applyDigestate`, `DIGESTATE_PRODUCT_ID`, `DIGESTATE_KG_PER_HEAD_PER_SEASON`, `DIGESTATE_VALUE_CENTS_PER_KG`, `byproductSaleGate`, `convertFieldToEnergy`, `powerAvailable`, `computeNav`, `computeDetailedNav`, `buildObservation`, `get_enterprise_status`, `assertStateInvariants`, `runTick`, `postLedgerEntry`, `consumeInventoryQuantity`, `applyNutrients`.

Absent as claimed/found (recorded as findings): `NO_DIGESTATE_INPUT` and `ALREADY_APPLIED` in `tool-codes.ts` (F-05); digester validation in `assertDiversifiedState` (F-10); head gate, condition, due day and lot in `get_enterprise_status`/`buildObservation` (F-09); `field.energyUse` write in `buildDigester` (verified absent by design — digester is a structure, not a converted field); `lienSaleGuard` in digester settlement (no sale of the digester output through an outlet that requires it — noted, not credited).

## Cross-checks

- `TOOL_REGISTRY` uniqueness asserted; three digester tools registered once each in `diversificationToolEntries`; no placeholders.
- Dispatcher validates args, applies idempotency, normalizes aliases and calls handlers; `settle_biogas_revenue` and `build_digester` accept no caller amount.
- `settleBiogasRevenue` posts flat cash, mints one integer digestate lot per year, and stamps `lastSettledYearIndex`; `applyDigestate` consumes from that lot via `consumeInventoryQuantity` and routes N through `applyNutrients`.
- `buildDigester` requires `powerAvailable(state)`; default state with no power seam is treated as supplied.
- NAV: structure resale = 60% of 2,000,000¢; `digesterNavDeltaCents = 1,000,000 + 1,200,000 − 2,000,000 = 200,000¢` is published status arithmetic; `computeNav` reads the structure and cash once.
- `retire_enterprise` `target:'digester'` removes the structure and posts realized proceeds; no decommission liability is recorded for digesters.

## Not established

No fixed-seed dispatcher run, no second-year measurement, no probe of the two unregistered rejection codes, and no runtime proof that 100 head can be reached before the settlement deadline. Economics are source-derived arithmetic only. `lat check` could not be run: the `lat` CLI is not installed in this environment; no `lat.md/` file was modified by this audit.
