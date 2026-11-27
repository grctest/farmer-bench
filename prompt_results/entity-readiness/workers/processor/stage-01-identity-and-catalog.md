# Stage 1: Identity and catalog

## Claim under audit

The stakeholder is a persisted `COUNTERPARTY.processor` reputation key, not a catalogue NPC with a home life; verify the key, default score and persistence.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `COUNTERPARTY` / reputation primitives | source-verified | `COUNTERPARTY` includes `processor:'processor'`, `regulator:'regulator'`, `inputSupplier:'input_supplier'` (`reputation.ts:18-42`); `createReputationState()` pre-seeds every `Object.values(COUNTERPARTY)` at `DEFAULT_REPUTATION_SCORE=50` (`:71,383-391`). `reputationBand` cuts at 85/65/35/15 (`:96-103`), `reputationPriceMultiplier=0.95+score/1000` and `reputationTermsMultiplier=0.9+score/500` (`:106-114`), `reputationServiceFeeMultiplier=2-priceMultiplier` (`:124-126`). `adjustReputation` validates id/delta, clamps 0..100 and persists a new record (`:199-242`). |
| Community catalogs | source-verified | `catalog/data/community/neighbours.json` lists seven neighbour ids (`neighbour-hansen`, `-orchard`, `-apiary`, `-creek`, `-town`, `-foodbank`, `-coop`) with `distance_km`, `bearing`, `sensitive_crop`, `water_body`; `landlords.json` lists only `landlord-hansen`. Neither file contains `processor`, `regulator` or `input_supplier` rows. |
| `TOOL_REGISTRY` uniqueness/schema plumbing | source-verified | `TOOL_REGISTRY` is built once from `orderedTools`, sorts by `order`, wraps dry-run domains, asserts name uniqueness at module load (`registry.ts:578-644`); `providerVisibleTools()` filters `placeholder===true` (`:736-738`); `exportToolSchemas()` emits closed schemas (`:802-834`); `availableToolsForState()` filters by phase, `available`, `prerequisite` domain and livestock-only set (`:714-733`). |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |
| `COUNTERPARTY.processor` / `createReputationState()` | source-verified | `processor` is a canonical key and is pre-seeded at 50; it is a keyed reputation record, not a row in `neighbours.json` or `landlords.json`. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Identity | `get_reputation` accepts `counterpartyId`; no sale-side action names a processor catalog id | `community.ts:289` tool; `registry.ts` single-entry assertion | `createReputationState()` writes the key through `defaultCounterpartyReputation()` | none (identity is seeded at construction) | `state.reputation.counterparties['processor']`; `assertReputation` validates the record | `get_reputation` returns score/band; observation `buyerStanding` slice | reputation carries no NAV value (`reputation.ts:3-8`) | `reputation.ts#COUNTERPARTY`, `#createReputationState` | source-verified |
| Catalog seam | no processor catalog record | n/a | n/a | n/a | `neighbours.json` has no `processor` id | no spatial fields exist for this key | n/a | `catalog/data/community/neighbours.json` | source-verified |

## Verdict

**Partially functional (identity).** The key exists and persists source-verified; the prompt's alternative expectation of a neighbour-catalog record is not met, but the documented design treats processor as a reputation counterparty, so this is a scope clarification rather than a defect. No runtime probe.

## Findings raised by this stage

### P-01 — Low — Processor is a global key, not a per-processor catalog id

`COUNTERPARTY.processor` is one shared score for all processor interactions; there is no `processors.json` and no id-level attribution.

**Fix:** Add a processor catalog with stable ids and key `processor:<id>` in `COUNTERPARTY`/`getCounterpartyReputation`.

**Positive regression:** Seed two processors with distinct ids and verify independent scores.

**Negative regression:** Send to two processors and confirm one shared score is *not* silently credited to both.

## Regression scenarios

Positive: seed a fresh state and read `get_reputation(counterpartyId='processor')` → score 50, band neutral. Negative: read an unknown id → neutral fallback, must not be mistaken for processor state.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
