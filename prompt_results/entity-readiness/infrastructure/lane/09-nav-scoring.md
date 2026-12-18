# Stage 9: NAV, write-down and scoring

**Stage verdict: Fully functional (source-verified).** A registered lane is priced once into the structures NAV bucket from the published basis and persisted condition, with one failure write-down restored on repair. No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. A failed lane must reduce NAV once and repair must restore it; the audit bucket must be enumerable but not double-counted.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `infrastructureAssetNavValueCents`, `infrastructureAssetNavCents`, `computeNav`/`computeDetailedNav`, `NavBreakdownSchema` optional bucket. |
| Reachable | PASS | `computeNav`/`computeDetailedNav` call the pricer on every scoring pass; no opt-in flag. |
| Executed | PASS | Pruner fold runs over every registered asset. |
| Effective | PASS | Condition and `failed` change the priced value; repair restores it; both NAV bases carry it. |
| Observable and recoverable | PASS | `get_nav_breakdown` exposes `infrastructureAssetNavCents`; status shows condition; repair recovers value. |
| Settled and durable | PASS | Integer/NAV reconciliation and safe-integer checks; audit bucket excluded from totals to avoid double count. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run; arithmetic is source-derived. |

## Complete trace

- **Public tool / action + schema.** `get_nav_breakdown` and `get_infrastructure_status`; `NavBreakdownSchema` declares `infrastructureAssetNavCents` as `Type.Optional(MoneySchema)` in a `NavBreakdown` with `additionalProperties:false` (`scoring.ts:93,144,220,334`), so the audit bucket can be present or absent without validation error.
- **Registration / availability predicate.** Registration basis from `infrastructureRegistrationCostCents('lane') = 100_000` cents; none optional.
- **Handler / engine mutation.** `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (27–40): for each asset, `basis = infrastructureRegistrationCostCents(asset.kind)`, `condition = bounded(conditionPct,0,100,100)/100`, `writeDown = failed ? repairCostCents : 0`, contributes `max(0, round(basis*condition) − round(writeDown))`. `infrastructure-service.ts#infrastructureAssetNavCents` (336–342) delegates to it — the single NAV pricer.
- **Scheduler / Night caller.** Scoring is the reserved `scoring` tick slot (`tick.ts:41`) and runs at Night close; Night failures/repairs change condition before scoring consumes it.
- **Persisted state and invariants.** `reconcileNavBreakdown`/`assertNavBreakdownReconciles` and safe-integer sweep (`scoring.ts:1008–1012`) keep every bucket an integer; `navBasisLabels` publishes basis labels.
- **Observation / alert.** `get_nav_breakdown` publishes the bucket; `get_infrastructure_status` publishes the condition that drives it.
- **Ledger / NAV settlement.** `computeDetailedNav` folds infrastructure into `structures` once (788–796) and repeats the same value as `infrastructureAssetNavCents` for audit readers (858); the total uses `structures` (949–971), and the comment at 1004–1007 confirms the audit buckets are excluded from totals to prevent double counting. Forced-liquidation basis applies the published structure haircut to the same priced value.
- **Exact source symbols.** `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27`), `infrastructureAssetNavCents` (`infrastructure-service.ts:336`), `computeDetailedNav` (`scoring.ts:788`), `NAV_BUCKET_BASES` / `NAV_BUCKET_PRODUCERS` (`scoring.ts:144,220`).
- **Evidence class.** source-verified.

## Entity-specific checks

- Single-authority structure write-down: structures (barn/shed) are priced by `applyStructureWeatherDamage` condition/resale (`scoring.ts:19–23`); infrastructure assets are priced by `infrastructureAssetNavValueCents` — one pricer, not a second authority — PASS.
- `FAILED_BIN_SPOILAGE_STEP = 0.25` (`infrastructure-assets.ts:1188`) and `failedStorageSpoilageFactor` (1203–1231) reach the sale/night-shrink side (`market-system.ts:631`, `storage.ts:2435`) but apply only to a linked grain bin/silo/flower cooler — not a lane; correct per scope.
- Failed lane reduces NAV once (condition 100→85 = −15,000c plus `repairCostCents` 15,000c write-down on the 100,000c basis) and repair restores basis × 100 with no write-down — PASS (source-derived arithmetic; no runtime probe).
- No double count: the audit bucket is inside `structures` and excluded from `total`/`navAssetTotalCents` — PASS (1004–1007).

## Resolved since prior audit

- Confirmed current: `infrastructureAssetNavCents` delegates to the single NAV pricer (`infrastructure-service.ts:336–342`); registration's `conditionPct:100` closes the cash/NAV asymmetry (stage 1).

## Findings

- No stage-specific finding; see the pack-wide findings in `findings-and-fixes.md`.

Back to the [pack index](README.md).
