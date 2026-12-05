# Stage 4 — Application (`apply_manure`)

Gate verdict: **Partially functional** (source-verified). Free-will design is implemented as described (efficacy cuts + violations, never refusal), gross-vs-scaled nutrient accounting is exactly-once, but calibrated winter snow branch is dead via the handler and several caller inputs are validated-then-silently-ignored.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `apply_manure` phase `*` (mutation blocked only by dispatcher Night-phase rules), domain `field_work`, order 19 | `manureToolEntries` (`tools/registry/manure.ts:751-763`) | `applyManure` (`:212-747`) | herd pool debit, storage draw, soil N/P/K+OM, record append, violations | Night skips `storageDrawn` records | `manureApplicationRecords[]`, field soil | `get_manure_applications`, warnings+efficacyFactor in result | **none — labour/machinery/spreading cost explicitly `not_modeled`** (`:734-735`) | `tools/registry/manure.ts:212 applyManure`; `engine/manure-application.ts:456 calculateManureNutrients` | source-verified | Executed/Effective~ |

## Trace (prompt-required checks)

- Schema/handler args: `fieldId|field_id`, `herdId|herd_id`, `manureKg|manure_kg` (finite positive, **not** safe-integer — fractional kg accepted), `applicationMethod|application_method` closed set of 3, optional `acres` (≤ field acres). Generated fallback schema admits camel+snake spellings (`tools/input-schema-fallbacks.ts` V4 keys list manure args).
- Exactly-once nutrients: record stores **gross** nutrients + `efficacyFactor`; soil receives `scaleNutrientsByEfficacy(calculation, efficacyFactor)` (`manure.ts:641,695-703`); comment+code agree MRTN consumers apply factor once. Unit validation `validateManureApplicationRecordUnits` throws on inconsistency (`:674-694`) — a throw inside handler would propagate (dispatcher has no rollback wrapper visible in `invokeToolCore` path read; rejection paths before mutation all return original `state`).
- Pool checks are doubled correctly: herd `manureKg` check (`:251-258`), then `removeManureFromPool` shortfall returns original state (`:704-711`), then `drawManureFromStorage` sync debit. Record id `MANURE-(priorRecords.length+1)` — unique while records are append-only (no deletion path found).
- Winter/setback (free will): calibrated branch only when profile basis `thousand_gallons` **and** design `animalUnitCapacity>=500` (`:460-462`); else provisional Dec21–Apr1 ban (`isWithinProvisionalWinterManureBan`, `manure-application.ts:118-132`). AU here is `manureManagementStatus(...).animalUnitCapacity` (design+storage, **not** effective/live-herd) — herd-only >500 AU CFOs fall to provisional branch (MF-G).
- **Dead snow branch (MF-G):** handler derives `snowCoverCm = precip>0 && tMin<=0 ? 5 : 0`, but `manureWinterSpreadAssessment` requires ≥10 cm (`manure-application.ts:256-260`). Snow-covered reason can never fire from this handler; frozen-ground reason can. Caller `snowCoverCm`/`groundFrozen` are type-validated (`:310-320,373-394`) then shadowed by weather-derived values inside the calibrated branch, with **no** `ignoredArgs` echo (contrast `emergencyDnrVariance` and `animalUnitCapacity`, which are echoed). `waterClass` similarly: validated, then replaced by `field.waterClass`; echoed as ignored only when field lacks the stamp (`:533-549`).
- Setbacks: state distances; unknown distances → warning + efficacy ×0.5 + `manure_runoff` violation **every** application (`:570-582`) — fields without stamped distances can never spread cleanly, and no tool in scope stamps distances.
- Repeat-runoff escalation at ≥3 prior `manure_runoff` violations adds `community_complaint` (`:627-637`); inspection fines are Night lottery (`inspectionLotteryNight`, finance-system), not charged at spread.

## Gate assessment

Exposed ✓, Reachable ✓ (phase `*`), Executed ✓, Effective ~ (soil truth changes; efficacy stacking can multiply 0.5 several times — winter×frozen×setback-unknown×freeboard — source-verified possible, intended?), Observable ✓ warnings, Settled — (no cash by design), Repeatable ✓.
