# Stage 1 — Orientation

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized.

## Stage verdict

**Source-complete; runtime not re-probed.** The four orientation reads exist, are registered
once, are provider-visible, run in every phase, and disclose the pre-commitment facts the
persona needs: bearing age, care windows, establishment cost, training factors, and a
payback / horizon warning. No defect was found in the read surface. Because no dispatcher
probe was authorized, this is not a claim that the runtime path succeeds. Two disclosure
weaknesses are recorded (gross-only realizable value; the `paybackBeyondHorizon` flag
appears only after establishment).

## Evidence matrix

| Gate | Authority (exact symbol) | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` | `get_perennial_profiles` (order 150.85) and `get_perennial_status` (order 150.8), each `readOnly: true`, phase `'*'`, one registration | source-verified |
| Exposed (field read) | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | `get_field_status` includes `perennialBlock` view + `perennialQualityFactor` only when a block exists (lines 575-587) | source-verified |
| Exposed (observation) | `src/farmbench/engine/observe.ts#buildObservation` | `perennialPayback` field (line 4483) plus merged alerts from `observe-views.ts` (lines 5036-5050) | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#availableToolsForState` | No `available` predicate and no `prerequisite` domain on any block entry; all reads pass phase `'*'` | source-verified |
| Executed | dispatcher `invokeTool` → `invokeToolCore` | Arguments validated; handlers are pure projections returning `{ state, code: 'OK', data }` | source-verified |
| Effective | `PERENNIAL_PROFILES`, `perennialBlockView`, `perennialPaybackAlerts` | Reads derive from persisted block state and published tables, not caller labels | source-verified |
| Observable / recoverable | `careWindowData`, `perennialBlockAlerts` | Window, next-open day and enabling tool are published; `paybackBeyondHorizon` carries a warning string | source-verified |
| Settled / durable | none | Reads post nothing and mutate nothing | source-verified |

## Trace

1. **Public tool and schema.**
   - `get_perennial_profiles`: no `inputSchema`, no required args, domain `field_work`,
     action `get_perennial_profiles`. Because it is a `get_` read, the generated provider
     schema is narrowed to identity/filter/paging keys (`src/farmbench/tools/registry.ts#fallbackInputSchema`,
     `#withRequiredArgs`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
   - `get_perennial_status`: same shape; returns per-block rows.
   - `get_field_status`: hand-written read in the `observe` domain; accepts `fieldId`/`field_id`
     and zone filters.
   - `get_observation`: the bounded farm observation; `perennialPayback` is an optional
     `AlertObservation[]` field (`src/farmbench/engine/observe.ts` line 2835).
2. **Registration and availability.** Both block reads are spread into
   `src/farmbench/tools/registry.ts#TOOL_REGISTRY` through `perennialBlockToolEntries`
   (line 159) and survive `providerVisibleTools()` because they are not placeholders and
   are agent-safe (`isAgentAdmitted`). No state predicate hides them.
3. **Handler.**
   - `get_perennial_profiles` (`registry/perennial-blocks.ts` lines 552-608) iterates
     `Object.entries(PERENNIAL_PROFILES)` and publishes, per profile: `bearingAgeYears`,
     `careWindows.dormantPrune` and `.fruitThin`, `establishmentCostCentsPerAcre`,
     `yieldLbPerAcreAtBearing`, `priceCentsPerLb`, `realizableValueCentsPerAcre`
     (`yield × price`), `noMonetizationPath` (`bearingAgeYears > 1`), `inHorizonSaleOutlet`
     (`bearingAgeYears <= 1 ? 'sell_perennial_fruit' : null`), `yearsToBearing` and every
     training system's yield/cost factor. It also publishes `ownerHourGateDisclosure`
     (advisory vs enforced 12 h cap).
   - `get_perennial_status` (lines 609-706) walks fields carrying `perennialBlock` and
     publishes the block record plus `yearsToBearing`, `salvageValueCents`,
     `realizableValueCents`, `establishmentCostCents`, `costVsRealizableValue`,
     `realizableValueMinusEstablishmentCostCents`, `paybackBeyondHorizon` and a warning
     when beyond. `paybackBeyondHorizon` is true when `yearsToBearing > 0` **or**
     realizable minus establishment ≤ 0.
4. **Engine mutation.** None: both handlers return the input state unchanged. The field
   view calls `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (pure) and
   `#perennialQualityFactorForField`, which draws one seeded noise value but writes no state.
5. **Scheduler / Night caller.** No work orders. `perennialPaybackAlerts` and
   `perennialBlockAlerts` are recomputed on every observation build; `structuresWearNight`
   and the agronomy winter-injury stamp are the only Night writers that touch block records
   (stages 3 and 6).
6. **Persisted state and invariants.** `FieldState.perennialBlock` is an optional field
   record (`src/farmbench/engine/state/field-state.ts#PerennialBlockState`, lines 292-302),
   validated by `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`
   (lines 530-547) through `assertStateInvariants`. No new state from reads.
7. **Observation / alert.** Field observations publish the compact block view with
   `enablingTool: block.nextTool`, `basis: 'advisory-projection'` and
   `settlementInput: false` (`observe-alerts.ts` lines 3903-3930; interface in
   `observe.ts` lines 1185-1201). Observation alerts merge `perennialBlockAlerts` and
   `perennialPaybackAlerts`; the payback alert resolves its enabling tool to
   `get_perennial_status` through `salesAlertEnablingTool` (`observe-alerts.ts` line 4591).
8. **Ledger / NAV settlement.** None. Orientation reads post no ledger entry and change no
   NAV bucket.

## Orientation findings

- **PO-06 (Medium, disclosure):** `realizableValueCentsPerAcre` is gross of the
  `perennialBlockFactor` and of the strawberry provisional haircut. At the published
  strawberry figures (14,000 lb/ac × 110 c/lb = 1,540,000 c/ac) against 600,000 c/ac
  establishment, the readout implies a 2.57× return; the actual harvest applies a
  quality factor around 0.76–0.92 and a 50% provisional haircut, so net value is roughly
  0.4–0.7× of the quoted figure. A pre-commitment read should publish the haircut and the
  expected quality band, not only the gross ceiling.
- **PO-13 (Low, latent):** `bearsWithinHorizon` is `yearsToBearing <= horizonYears` with
  `horizonYears = PERENNIAL_RUN_HORIZON_YEARS = 1`. That is true when a block bears *one
  year from now*, not *inside the remaining run*, so the flag would be wrong for a
  two-year-bearing profile or a mid-run read of a multi-year attempt. No shipped profile
  triggers it today (bearing ages are 1, 3, 3, 4, 5).
- `paybackBeyondHorizon` is only available from `get_perennial_status` after a block
  exists; the pre-commitment `get_perennial_profiles` read uses the differently named
  `noMonetizationPath`. The information is present, but the exact disclosed flag the
  persona prompt names is post-commitment.
