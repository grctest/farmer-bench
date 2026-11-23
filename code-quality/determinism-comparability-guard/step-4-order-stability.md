# Step 4 — Order stability

Check `CANONICAL_SYSTEM_ORDER` and `assertSameSystemSet` still fix the system set and order, and that Night finance order, evidence sorting, and canonical serialization use `compareCodeUnits`-style fixed ordering.

## System set and order

`src/farmbench/engine/tick.ts:18-35` fixes `CANONICAL_SYSTEM_ORDER` as `clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation`. `clock` is advanced directly by `runTick` (`:87-90`); `scoring` and `observation` are reporting passes with no tick factory (`:16-17`).

- `assertSameSystemSet` (`:105-119`) compares system names against an expected list and throws on any missing/extra name — "no subsets, no extras" (`:100-104`).
- `validateSystemOrder` (`:122-141`) rejects unknown names, duplicates, and any out-of-order system by strict index comparison against a `SYSTEM_INDEX` map (`:53-55`). `runTick` invokes both (`:79-82`).
- `standardSystemNames` (`systems.ts:135-153`) is the single expected-set contract; `createStandardSystems` (`:156-211`) builds the same set in the same order, with conditional systems (`events`, `livestock`, `apiary`, `supplyShocks`, `competitors`) inserted at their canonical slots. `facade.endPhase` passes `standardSystemNames(defaultOptions)` as `expected` (`facade.ts:255-265,281-287`), so a silently missing physics system fails loudly rather than skewing scores.

The determinism/parallel test set includes explicit system-order and completeness assertions; all 27 tests pass (see [step-6](step-6-validation.md)).

## Night finance order is hash order

`src/farmbench/engine/finance-system.ts:1-9` documents that subsystem order is ledger-posting order and therefore hash order, "do not reorder without a golden-hash review". `createFinanceSystem` (`:64-136`) runs the Night passes in a fixed sequence: `communityComplaintsNight → financialLifecyclesNight → structuresWearNight → householdDrawNight → insuranceBillingNight → payrollPenaltyNight → insuranceSettlementNight → [taxAuditNight] → leaseRentNight → patronageNight → [taxAuditNight on day 365] → theftNight → grantReceiptsNight → inspectionLotteryNight → disposalCompoundingNight → crpRentalNight → machineryLeaseNight → propertyTaxNight → upkeepReserveNight → statusNoticesNight → interestAccrualNight → settlementSweepsNight → covenantsNight → advanceConsultationNight → advanceManureStorageNight → advanceMarketRhythmNight → settleStripTrialsNight`. The only branch is the documented day-365 tax-audit reorder, keyed by the deterministic clock day (`:82-99`), not by time or iteration order.

## Locale-free canonical serialization

`src/farmbench/core/canonical.ts`:

- `canonicalHash` (`:37-45`) SHA-256 hashes a version-domain-prefixed canonical string; `canonicalHashCached` (`:48-56`) is byte-identical.
- `Map` entries are sorted by key (`:108-122`), `Set` values by encoded string (`:123-128`), and plain-object keys by `compareStrings` → `compareCodeUnits` (`:147-157,166-169`). `-0` is normalized to `0` (`:86`) and non-finite/unsafe-integer numbers are rejected (`:77-86`).
- `compareCodeUnits` (`:180-182`) is a pure UTF-16 `<`/`>` comparison with an explicit "never `localeCompare`" warning (`:171-179`). No `localeCompare`/`Intl.Collator` exists anywhere in `src/farmbench`.

## Evidence sorting and observation ordering

Sorting that can reach prompts/transcripts/hashes consistently uses `compareCodeUnits`: buyer IDs (`elevator.ts:537`), herd/animal IDs (`livestock-cohorts.ts:248,390,534`; `livestock-detail-tick.ts:134,169`), bidder IDs (`livestock-processing.ts:174`), compliance work-order IDs (`compliance.ts:82`), community IDs (`community.ts:332,384`), memory keys (`memory.ts:700,719`), and the `observe-*` modules (`observe-alerts.ts:259,1094`; `observe-views.ts:618,711,743,1417,1448,1493,1838,1878` via the exported `byId` comparator at `observe-alerts.ts:1090`). The `observe.ts#buildObservation` entry point is at `observe.ts:1066`; its projection helpers live in the `observe-*` modules. No default locale-sensitive sort was found.

## Cross-check with the failed test

The one stable `bun run check` failure (`tests/unit/agent-readiness-v2-crossfile.test.ts:56`) is about which *tool* an opportunity names (`manage_bees` vs `send_to_processing`), not about ordering or determinism, so it does not weaken this step's conclusion. It is recorded as a validation blocker in [step-6](step-6-validation.md).

## Conclusion

**Order stability: PASS.** System set/order, Night finance post order, canonical serialization and evidence sorting are all explicitly fixed and locale-free.
