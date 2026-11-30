# Stage 4 — Spatial and setback interaction

## Claim under audit

Do input purchases and terms read this standing rather than a caller label, using state-derived facts for any spatial seam?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-market.ts:624-628` | source-verified | score from state, not caller |
| `input-market.ts:645-652` | source-verified | strike draw seeded, not caller-supplied |
| `input-market.ts:614-619` | source-verified | stock cap from catalog + persisted `supplierStockUnits` ignored |
| `community.ts#neighbourIsDriftExposed:550-568` | source-verified | generic neighbour geometry; not input-supplier-specific |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `place_input_order` | state-derived score/seed | fill + quote | Night delivery | score persists | quote in data | balanced ledger | `input-market.ts:624-652` | source-verified |
| Geometry | neighbour setback | generic drift only | advisory | n/a | — | — | — | `community.ts:554-562` | source-verified |

## Verdict

**Mostly functional.** Purchases read persisted standing and ignore caller labels. Runtime not re-probed.

## Regression scenarios

Positive: a caller-supplied `score`/`factor` does not change availability or quote. Negative: a seeded strike walk-out returns a specific code with no debit.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `PESTICIDE_STORAGE_CENTS_PER_L`, `STORAGE_EFFICACY_HALF_LIFE_DAYS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
