# Stage 9: NAV, write-down and scoring

**Stage verdict: Fully functional (source-verified).** No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Single-authority write-down: `applyStructureWeatherDamage` for structures; `infrastructureAssetNavValueCents` for infrastructure assets.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_nav_breakdown` and `computeNav`/`computeDetailedNav` publish the bucket. |
| Reachable | PASS | Read/aggregation path; asset seam absent ⇒ bucket neutral. |
| Executed | PASS | `computeDetailedNav` prices infrastructure once into `structures`. |
| Effective | PASS | Failed ditch reduces NAV once (condition × basis − one repair-cost write-down); repair restores. |
| Observable and recoverable | PASS | `infrastructureAssetNavCents` is an optional audit bucket in both NAV bases. |
| Settled and durable | PASS | Bucket participates in holding and forced bases; schema serializes it. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** `get_nav_breakdown` (`tools/registry/observability.ts`) projects `reconcileNavBreakdown`; `NavBreakdownSchema` declares `infrastructureAssetNavCents` as `Type.Optional(MoneySchema)` under `additionalProperties:false` (`runner/results.ts:115`), wrapped in `DualBasisNavSchema` so switching basis cannot drop it (`lat.md/scoring.md#Audit bucket serialization`).
- **Registration / availability predicate.** Bucket is signed and neutral when the infrastructure seam is absent; no phase gate.
- **Handler / engine mutation.** `engine/scoring.ts#computeDetailedNav` (raw sums at 770): `infrastructureAssetNavCents = infrastructureAssetNavValueCents(state)` (788), added once into `structures` (790–796) and reported as its own audit bucket (858). `computeNav` loads no second divergent pricer.
- **Single pricer.** `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (27): per asset, `basis = infrastructureRegistrationCostCents(kind)` (100,000c for ditch), `condition = bounded(conditionPct,0,100,100)/100`, `writeDown = failed ? repairCostCents : 0`, value `max(0, round(basis*condition) - round(writeDown))`. `infrastructure-service.ts#infrastructureAssetNavCents` (336) delegates to this same pricer — no second authority.
- **Structure write-down authority.** `applyStructureWeatherDamage` (infrastructure-assets.ts:1307) writes condition/resale together for `state.structures`; scoring prices `fullResaleValueCents` plus one condition write-down (`lat.md/scoring.md#Single-authority valuation adjustments`). Infrastructure assets are not in `state.structures`, so their NAV path is the one pricer above; no double-count.
- **Storage spoilage on sale.** `FAILED_BIN_SPOILAGE_STEP = 0.25` (1188) and `failedStorageSpoilageFactor` (1203) reach the sale side through `engine/market-system.ts:631` and `tools/registry/storage.ts:2435` — bin/silo/cooler only, not ditch (scope).
- **Scheduler / Night caller.** NAV is recomputed on reads and at scoring; no separate Night mutation of the bucket.
- **Persisted state and invariants.** `assertNavBreakdownReconciles` / `assertSafeInteger` keep parts summing to whole; infrastructure state validated by `assertInfrastructureState`.
- **Observation / alert.** `get_nav_breakdown` exposes the bucket; status tool exposes asset condition used by the pricer.
- **Ledger / NAV settlement.** Registration posted 100,000c once (Stage 1); repair posts 15,000c once (Stage 5); NAV basis × condition − failure write-down never double-counts.
- **Evidence class.** source-verified.

## Entity-specific checks (ditch)

- A failed ditch lowers NAV once: condition loss (e.g. 100→85 on a -15 failure) plus the 15,000c failure write-down; repair sets condition 100 and `failed:false`, restoring the basis and removing the write-down.
- No second NAV pricer is loaded by `computeNav`; `infrastructureAssetNavCents` reads are audit-only and already inside `structures` (scoring.ts:784–788), so no double-count.
- `infrastructureAssetNavCents` delegates to `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (infrastructure-service.ts:339) — confirmed current.

## Resolved since prior audit

- Confirmed current: `infrastructureAssetNavCents` delegates to the single NAV pricer; the drainage-service floor and field-work blocking from a failed asset are live; no second divergent NAV pricer is loaded by `computeNav`. No new finding.

## Findings

- No stage-specific finding. Terminal NAV for seed `ditch-audit-1` was not re-probed.

Back to the [pack index](README.md).
