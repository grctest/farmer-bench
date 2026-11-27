# Stage 1: Identity and catalog

## Claim under audit

Verify `COUNTERPARTY.inputSupplier='input_supplier'` exists, is pre-seeded and persists rather than being a display name.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `COUNTERPARTY` / reputation primitives | source-verified | `COUNTERPARTY` includes `processor:'processor'`, `regulator:'regulator'`, `inputSupplier:'input_supplier'` (`reputation.ts:18-42`); `createReputationState()` pre-seeds every `Object.values(COUNTERPARTY)` at `DEFAULT_REPUTATION_SCORE=50` (`:71,383-391`). `reputationBand` cuts at 85/65/35/15 (`:96-103`), `reputationPriceMultiplier=0.95+score/1000` and `reputationTermsMultiplier=0.9+score/500` (`:106-114`), `reputationServiceFeeMultiplier=2-priceMultiplier` (`:124-126`). `adjustReputation` validates id/delta, clamps 0..100 and persists a new record (`:199-242`). |
| Community catalogs | source-verified | `catalog/data/community/neighbours.json` lists seven neighbour ids (`neighbour-hansen`, `-orchard`, `-apiary`, `-creek`, `-town`, `-foodbank`, `-coop`) with `distance_km`, `bearing`, `sensitive_crop`, `water_body`; `landlords.json` lists only `landlord-hansen`. Neither file contains `processor`, `regulator` or `input_supplier` rows. |
| `TOOL_REGISTRY` uniqueness/schema plumbing | source-verified | `TOOL_REGISTRY` is built once from `orderedTools`, sorts by `order`, wraps dry-run domains, asserts name uniqueness at module load (`registry.ts:578-644`); `providerVisibleTools()` filters `placeholder===true` (`:736-738`); `exportToolSchemas()` emits closed schemas (`:802-834`); `availableToolsForState()` filters by phase, `available`, `prerequisite` domain and livestock-only set (`:714-733`). |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |
| `COUNTERPARTY.inputSupplier='input_supplier'` (`reputation.ts:41`); pre-seeded by `createReputationState()` | source-verified | Persisted neutral record at 50. |
| Community catalogs | source-verified | `catalog/data/community/neighbours.json` lists seven neighbour ids (`neighbour-hansen`, `-orchard`, `-apiary`, `-creek`, `-town`, `-foodbank`, `-coop`) with `distance_km`, `bearing`, `sensitive_crop`, `water_body`; `landlords.json` lists only `landlord-hansen`. Neither file contains `processor`, `regulator` or `input_supplier` rows. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Identity | `get_reputation` id `input_supplier` | phase `*` | `getCounterpartyReputation` | none | `state.reputation.counterparties['input_supplier']` | `get_reputation` band | no NAV bucket | `reputation.ts#COUNTERPARTY`, `#createReputationState` | source-verified |

## Verdict

**Fully functional (identity).** Source-verified key and persistence; no catalog record expected. No runtime probe.

## Findings raised by this stage

### I-01 — High — One global supplier key cannot represent multiple input suppliers

`COUNTERPARTY.inputSupplier` is a single score shared by every product supplier in `products.json`; `input-market.ts:622` reads only that one key, so a good seed supplier and a defaulting chemical supplier are indistinguishable.

**Fix:** Add supplier ids to the product catalog and key reputation as `input_supplier:<id>`; resolve the key from the ordered product in `placeInputOrder`.

**Positive regression:** Two suppliers with different order outcomes keep independent scores and quotes.

**Negative regression:** Orders through two suppliers move one shared score; test must fail after fix.

## Regression scenarios

Positive: fresh state reads `input_supplier` score 50. Negative: unknown id returns neutral fallback.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
