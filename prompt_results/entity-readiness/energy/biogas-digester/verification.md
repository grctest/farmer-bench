# Verification — biogas digester

## Scope and labels

Direct reads of all non-test `lat.md/*.md`, root `README.md`/`CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or model provider. Labels: source-verified, committed-artifact (dated repo/design artifact), historical (prior packs), runtime-probed (none). No runtime success claimed.

## Symbol verification

**Present (source-verified):** DIGESTER_MIN_HEAD, DIGESTER_CAPITAL_CENTS, DIGESTER_ANNUAL_REVENUE_CENTS, BIOGAS_REVENUE_IS_FLAT, buildDigester, settleBiogasRevenue, digesterNavDeltaCents, applyDigestate, DIGESTATE_PRODUCT_ID, DIGESTATE_KG_PER_HEAD_PER_SEASON, DIGESTATE_VALUE_CENTS_PER_KG, byproductSaleGate, powerAvailable, computeNav, computeDetailedNav, buildObservation, get_enterprise_status, assertStateInvariants, assertDiversifiedState, runTick, postLedgerEntry, consumeInventoryQuantity, applyNutrients.

**Absent or drifted (stale prior claims / by-design absences; see findings):** `field.energyUse` write in `buildDigester` (verified absent by design — digester is a structure, not a converted field), unregistered `NO_DIGESTATE_INPUT`/`ALREADY_APPLIED` (now registered and mapped; prior F-05 stale), digester fields missing from `get_enterprise_status` (now published; prior F-09 stale), digester validation missing from `assertDiversifiedState` (now present; prior F-10 stale), `byproductSaleGate` caller only in `market-channels.ts` (now also `market-system.ts:1118`; prior F-12 stale), netted tool revenue (tool now reports flat cash and coproduct separately; prior F-13 stale).

## Cross-checks

- `TOOL_REGISTRY` uniqueness holds; three digester tools and `get_enterprise_status` each registered once; no placeholders.

- Dispatcher validates/normalizes args; `build_digester` and `settle_biogas_revenue` accept no caller amount.

- `settleBiogasRevenue` posts flat cash, mints one integer digestate lot and stamps `lastSettledYearIndex`.

- `applyDigestate` consumes the lot through `consumeInventoryQuantity` and routes N via `applyNutrients`.

- NAV delta 200,000¢ is published arithmetic; structure resale is scored once; no separate digester NAV bucket.

- All digestate rejection codes are registered in `tool-codes.ts` so no `HARNESS_ERROR` is source-verified.

## Not established

No fixed-seed dispatcher run, no second-year measurement, no probe of a 100-head herd reaching settlement, and no entity-specific profit figure. `lat check` was not run: the `lat` CLI is not on PATH here; no `lat.md/` file was modified. Committed artifacts are dated evidence, not proof of today's runtime behavior.
