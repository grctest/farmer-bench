# Stage 1: Identity and catalog

## Claim under audit

Verify the `COUNTERPARTY.regulator` reputation key exists, is pre-seeded and persists, and that regulator is a reputation counterparty rather than a neighbour catalog record.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `COUNTERPARTY` / reputation primitives | source-verified | `COUNTERPARTY` includes `processor:'processor'`, `regulator:'regulator'`, `inputSupplier:'input_supplier'` (`reputation.ts:18-42`); `createReputationState()` pre-seeds every `Object.values(COUNTERPARTY)` at `DEFAULT_REPUTATION_SCORE=50` (`:71,383-391`). `reputationBand` cuts at 85/65/35/15 (`:96-103`), `reputationPriceMultiplier=0.95+score/1000` and `reputationTermsMultiplier=0.9+score/500` (`:106-114`), `reputationServiceFeeMultiplier=2-priceMultiplier` (`:124-126`). `adjustReputation` validates id/delta, clamps 0..100 and persists a new record (`:199-242`). |
| Community catalogs | source-verified | `catalog/data/community/neighbours.json` lists seven neighbour ids (`neighbour-hansen`, `-orchard`, `-apiary`, `-creek`, `-town`, `-foodbank`, `-coop`) with `distance_km`, `bearing`, `sensitive_crop`, `water_body`; `landlords.json` lists only `landlord-hansen`. Neither file contains `processor`, `regulator` or `input_supplier` rows. |
| `TOOL_REGISTRY` uniqueness/schema plumbing | source-verified | `TOOL_REGISTRY` is built once from `orderedTools`, sorts by `order`, wraps dry-run domains, asserts name uniqueness at module load (`registry.ts:578-644`); `providerVisibleTools()` filters `placeholder===true` (`:736-738`); `exportToolSchemas()` emits closed schemas (`:802-834`); `availableToolsForState()` filters by phase, `available`, `prerequisite` domain and livestock-only set (`:714-733`). |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |
| `COUNTERPARTY.regulator='regulator'` (`reputation.ts:37`); pre-seeded by `createReputationState()` | source-verified | Persisted at 50 with defaults/violations counters. |
| Community catalogs | source-verified | `catalog/data/community/neighbours.json` lists seven neighbour ids (`neighbour-hansen`, `-orchard`, `-apiary`, `-creek`, `-town`, `-foodbank`, `-coop`) with `distance_km`, `bearing`, `sensitive_crop`, `water_body`; `landlords.json` lists only `landlord-hansen`. Neither file contains `processor`, `regulator` or `input_supplier` rows. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Identity | `get_reputation` with `counterpartyId:'regulator'` | `community.ts:289` phase `*` | `getCounterpartyReputation` returns seeded record | none | `state.reputation.counterparties['regulator']`; `assertReputation` | `get_reputation` band; observation slice | no NAV bucket for reputation | `reputation.ts#COUNTERPARTY`, `#createReputationState` | source-verified |

## Verdict

**Fully functional (identity).** Source-verified key and persisted state; no catalog record expected for this entity. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: fresh state reads regulator score 50/neutral. Negative: unknown id returns neutral fallback and must not be confused with regulator.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
