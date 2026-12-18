# Stage 2 — Opportunity source

**Stage question:** trace `visibleProfitOpportunities` to see how the candidate set is built and ordered.

## Documented contract

- `lat.md/tools.md#Observations`: the list is selected "by descending relevance, with catalog order as the tie-break"; every lever id has "an explicit relevance case enforced by `assertOpportunityRelevanceCoverage`, so no lever is permanently starved".
- `lat.md/enterprise-economics.md#Profit opportunity discovery`: `PROFIT_OPPORTUNITIES` is "a closed catalog shared by observations and the discovery tool, never hidden truth"; `opportunityAvailabilityReport` explains why each lever is or is not available.

## Source trace

`src/farmbench/engine/profit-opportunities.ts`:

1. `#PROFIT_OPPORTUNITIES` (lines 25–416) is a frozen array of **63** `ProfitOpportunity` records (`id`, `label`, `tool`, `requires`, optional `enablingTool`).
2. `#opportunityAvailable` (lines 506–734) is a switch over `id`; the `default` throws. `#assertOpportunityAvailabilityCoverage` (485–504) runs at module load.
3. `#opportunityRelevance` (752–945) is a second switch assigning a static weight per id; `default` returns 0. `#assertOpportunityRelevanceCoverage` (1014–1033) runs at module load.
4. `#visibleProfitOpportunities` (1036–1061) maps the catalog to `{item, index, relevance}`, filters by `opportunityAvailable`, sorts by `relevance` descending then catalog `index`, and finally validates each advertised tool name with `validateRegisteredToolReference`, dropping levers whose tool is not registered.
5. `#visibleValidatedProfitOpportunities` (1068–1072) simply returns `visibleProfitOpportunities(state)`.

Live-caller chain: `src/farmbench/engine/observe.ts#buildObservation` → `src/farmbench/engine/observe-views.ts#buildObservationTail` (line 5337) → `#visibleValidatedProfitOpportunities` → `#visibleProfitOpportunities`; and `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` → same; and `src/farmbench/providers/prompt.ts#visibleToolNames` (line 360) → `#visibleProfitOpportunities` directly.

## What works

- The catalog is closed, typed and deterministic; every id has an availability case and a relevance case at module load.
- Ordering is fully deterministic: relevance descending, catalog index as tie-break, no locale or object-order dependence.
- Advertised tool names are validated against the live registry, so a phantom tool is dropped rather than sent to `UNKNOWN_TOOL`.
- The discovery tool can return the complete available list, not just the observation slice.

## What is broken or missing

### ORF-03 (High) — availability predicates do not implement the published `requires` strings

`opportunityAvailable` is much weaker than the `requires` text shown beside each lever. The canonical opening already owns inventory (`src/farmbench/engine/scenario.ts` lines 70–80 and 198–221: diesel, layer ration, straw bedding, spare parts), so:

- `storage` (availability: `strictAvailability !== true || inventory.length > 0`, lines 709–710) is "available" even with no harvested root crop, while `store_root_crop` (`src/farmbench/tools/registry/storage.ts` line 2797) stores only potato/sugar-beet lots.
- `sell_spot` (availability: any lot with `quantity > 0`, lines 616–617) is "available" from diesel/ration lots; its own tool is a bushel crop outlet (`src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 124–153).
- `direct_sale` (lines 518–519) and `sell_direct_channel` (686–691) are "available" from the same non-crop inventory; `sell_direct` (`market-channels.ts` line 466) sells crop/finished-good channels.
- `protected_structure`, `perennial`, `pond`, `risk_crop_policy`, `risk_noncrop_policy`, `tax`, `custom_work`, `custom_capacity` are available from `fields.length > 0` or `cashCents > 0` alone even when their stated preconditions (protected structure, pond capital, insurable field, market-ready herd, contractor week, completed neighbour job) are absent.
- The `strictAvailability` option that would tighten `storage`, `soil_test`, `precision`, `beneficials`, `programs`, `plan` and `tax` (lines 709–730) has **no caller anywhere** in `src` or `tests`; every production path runs the permissive branch.

Because the candidate pool is inflated by levers that cannot be acted on, low-value entries compete for the eight slots and displace levers that matter (see ORF-01/ORF-08).

**Fix:** make `opportunityAvailable` mirror `requires` for each id (e.g. `storage`: a root-crop lot exists; `sell_spot`/`direct_sale`/`sell_direct_channel`: a saleable crop or finished-good lot exists), or explicitly label the field `advisory` and publish the failed precondition. Remove or wire `strictAvailability`; if kept, make the default strict and the permissive path explicit. Add a table-driven test that every lever's `available` is true only when an invocation of its advertised tool returns a non-rejection code on a fixture.

### ORF-06 (Medium) — relevance helpers outside the source are dead and diverge from the live switch

- `src/farmbench/engine/land-enterprises.ts#landEnterpriseOpportunityRelevance` (lines 802–814) is exported but has **no caller in `src`**. It returns 30 before enrollment when a plantable field exists and 25 after. The live switch (`profit-opportunities.ts` lines 795–799) returns 0 before enrollment and 25 after. The only consumer is `tests/unit/w3-land-water.test.ts` lines 100–114, which pins the dead helper, giving false confidence that land-enterprise rotation is covered.
- `src/farmbench/engine/coop-system.ts#coopOpportunityRelevance` (819–821) is reachable only through `#diversifiedObservationBlock` (824–840), which itself has **no caller in `src`** (only `tests/unit/w4-marketing.test.ts` lines 333–335). The live opportunity switch has its own hard-coded 25/5 for the co-op group (`profit-opportunities.ts` lines 877–882) and 25/0 for diversified (`871–874`), duplicating the same concept with different wiring.

**Fix:** delete the dead helpers or make `profit-opportunities.ts` consume them; move the "pre-commit relevance" rule into the live switch; update the tests to exercise `visibleProfitOpportunities` rather than the orphan helpers. Add a `check-orphan-modules`/unused-exports gate entry so a future relevance helper cannot silently drift.

### ORF-07 (Medium) — `bootstrap_herd` relevance is inverted and bootstrap levers are evergreen

`profit-opportunities.ts` lines 863–866:

```ts
case 'herd':
case 'health':
case 'bootstrap_herd':
  return herdActive ? 25 : 0;
```

`bootstrap_herd` is labelled "Buy your first herd or flock" (line 227–231) and its availability is only `cashCents > 0` (593–600). A farm that **already owns a herd** gets relevance 25 for "buy your first herd", while a farm with none gets 0. On the canonical opening (a 60-head layer herd, `scenario.ts` lines 223–237) this lever ties with real herd management and occupies a slice slot (see the derived slice in `04-slice-selection.md`). `bootstrap_crew`, `bootstrap_land` and `bootstrap_machine` are likewise 8 whenever cash is positive, regardless of whether workers, land or machines already exist (867–870).

**Fix:** gate each bootstrap lever on the absence of the thing it bootstraps (`livestock.length === 0`, no employed workers, no owned parcel, no machines) and give it a high relevance only in that state; otherwise return 0/unavailable. Add an opening-state assertion that no bootstrap lever is visible once the corresponding enterprise exists.

### ORF-08 (Medium) — the relevance-coverage assertion cannot enforce "no lever is permanently starved"

`#assertOpportunityRelevanceCoverage` (1014–1033) compares `PROFIT_OPPORTUNITIES` ids with a hand-maintained `RELEVANCE_CASE_IDS` set (947–1011). It proves the two lists agree; it never executes the switch, so a case that returns 0 forever still passes. And several do return permanently low values:

- `soil_test`, `precision`, `beneficials`, `plan`, `automation`, `programs`: **6** whenever available (883–889).
- `bootstrap_crew`, `bootstrap_land`, `bootstrap_machine`: **8** (867–870).
- `market_rhythm` and the co-op group: **5** when the market seam exists but no co-op/contract/sale path does (877–882), even though `market_rhythm` is available whenever `state.market` exists (612–613).

With eight slots and the opening already occupying them at relevance 24–31 (see `04-slice-selection.md`), these levers are never observable in a normal season. The doc's "so no lever is permanently starved" is therefore false.

**Fix:** replace the parallel id set with a switch-coverage check derived from the actual code (or a table keyed by id that both the switch and the assertion read). Add a rotation invariant test: for a pivot state, every lever that becomes available must appear in the observation within N rounds, or the doc must say it is advisory. Raise the floor for starvation-prone levers or drop them from the published catalog.

## Verdict

**Fail on the published guarantees (ORF-03, ORF-06, ORF-07, ORF-08).** The source is deterministic and well-typed, but its availability and relevance semantics are much weaker than the documentation claims, and the coverage assertion proves only list equality.
