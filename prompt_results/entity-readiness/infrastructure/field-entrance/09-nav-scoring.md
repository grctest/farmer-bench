# Stage 9: NAV, write-down and scoring

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_nav_breakdown` publishes `infrastructureAssetNavCents` as an optional audit bucket; schema declares it `Type.Optional(MoneySchema)` (`runner/results.ts:115`). |
| Reachable | PASS | `computeNav` / `computeDetailedNav` are read paths available in every phase via observation and NAV tools. |
| Executed | PASS | `computeNav` folds the single pricer once into `structures` and exposes the same value as an audit sub-bucket. |
| Effective | PASS | Condition loss and `failed` write the asset's NAV down once; repair restores the full-condition basis. |
| Observable and recoverable | PASS | `get_nav_breakdown` and `get_infrastructure_status` disclose the basis and condition; repair recovers value. |
| Settled and durable | PASS | Scoring is deterministic over persisted state; bucket survives both holding and forced bases. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** `get_nav_breakdown` (`tools/registry/observability.ts`, per tool-catalog) returns `reconcileNavBreakdown` rows; `NavBreakdownSchema` carries `infrastructureAssetNavCents` as an optional money field in both `holding` and `forced` (`runner/results.ts:115`; `scoring.ts:93,144,220,334,858,994`).
- **Registration & availability predicate.** Read-only, phase `'*'`.
- **Engine mutation.** None in scoring; NAV is derived from persisted asset state.
- **Single-authority pricer.** `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27-40`) = Σ `max(0, round(infrastructureRegistrationCostCents(kind) * conditionPct/100) − (failed ? repairCostCents : 0))`, with `bounded(conditionPct,0,100,100)` so absent/corrupt condition is neutral. `infrastructureAssetNavCents` (`infrastructure-service.ts:336-342`) simply delegates to that pricer; no second divergent path.
- **Scheduler/Night caller.** `computeNav` (`scoring.ts:1032`) at `:788` calls the pricer, adds it once to `structures` at `:795`, and exposes it as the audit sub-bucket at `:858`. `computeDetailedNav` (`:1922`) delegates to `computeNav`. `scoreFarmRun` (`:1305-1313`) scores opening vs terminal on the policy basis and always returns both bases.
- **Persisted state & invariants.** Asset `conditionPct`, `failed`, `repairCostCents`, registration basis validated by `assertInfrastructureState`; `assertNavBreakdownReconciles` keeps parts summing to the whole (`scoring.ts`).
- **Observation/alert.** NAV bucket and basis labels published through `reconcileNavBreakdown`/`navBasisLabels` (`scoring.ts`), read by `get_nav_breakdown`.
- **Ledger/NAV settlement.** Registration posts `structures debit / cash credit` once (`registry/infrastructure.ts:196-212`); repair posts one `repairs/cash` entry (`infrastructure-assets.ts:1028-1047`); NAV writes the asset down via condition plus one published repair-cost write-down and restores on repair — no double count (the audit field repeats a value already inside `structures`).
- **Exact source symbols.** `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27`); `infrastructureAssetNavCents` (`infrastructure-service.ts:336`); `computeNav` (`scoring.ts:788,795,858,1032`); `computeDetailedNav` (`scoring.ts:1922`); `scoreFarmRun` (`scoring.ts:1305`); `applyStructureWeatherDamage` (`infrastructure-assets.ts:1307`, single write-down authority).

## Entity-specific checks

- `computeNav`/`computeDetailedNav` apply the single-authority structure write-down owned by `applyStructureWeatherDamage` — PASS: scoring prices the published basis and one condition write-down, and weather damage lowers condition/resale together.
- A failed field_entrance reduces NAV once: basis×condition minus one `repairCostCents` write-down (15,000 cents at the published basis) — PASS; repair restores the full-condition basis — PASS.
- `FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the sale side via `market-system.ts:631` for stored grain — PASS; this is a storage asset interaction, not a field_entrance path, so it is recorded rather than credited to the entrance.
- The `extendedSystems.power.availabilityFactor` bucket is produced by `applyPowerAvailabilityBucket` (`power-system.ts:217,221`) only under the opt-in `runConfig.enablePowerAvailabilityBucket`; it is not a field_entrance seam and is not credited here — PASS (scope guardrail).

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- `infrastructureAssetNavCents` delegates to the single NAV pricer — verified at `infrastructure-service.ts:336-342` and `scoring.ts:788` (source-verified).

Back to the [pack index](README.md).
