# Stage 6 — Label gates (weed-program farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`spray_field`, `activate_work_order`, harvest/re-entry paths: crop/stage windows, annual rate, buffer, wind, rainfast, PHI, REI, supervisor override consequences, non-destructive recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Spray booking/activation and harvest tools registered once. | source-verified |
| Reachable | Label checks at booking (`registry-work-orders.ts:1645,1667`) and activation (`:736`). | source-verified |
| Executed | `work-order-label-checks.ts#applySprayLabelChecks:91`, `#checkStandardSprayBlocks:514`; `checkApplicationLabel:343`. | source-verified |
| Effective | `reiOverrideConsequence:1244` prices supervisor overrides; PHI/REI gates consume state. | source-verified |
| Observable/recoverable | Specific label rejection codes with enabling tools; no state mutation on reject. | source-verified |
| Settled/durable | Override consequences posted once; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Retry inside label windows succeeds; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `spray_field`, `activate_work_order`, harvest/re-entry actions.
- **Registration/availability:** work-order/field-work registries; `TOOL_REGISTRY:579`.
- **Handler:** `registry-work-orders.ts#createSprayWorkOrder:1411`, activation `:129,736`.
- **Engine mutation:** label checks block or allow completion; consequences via `checkApplicationLabel:343` / `reiOverrideConsequence:1244`.
- **Scheduler/Night caller:** activation is the live gate.
- **Persisted state/invariants:** label/rei markers; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** override consequence posts via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/tools/work-order-label-checks.ts:91,355,514`; `src/farmbench/engine/application-constraints.ts:343,1244`; `src/farmbench/tools/registry-work-order-activation.ts:129,736`.

## Positive path
Spray inside all label windows; assert completion with no override consequence.

## Negative / guard path
Spray inside REI with supervisor override; assert priced worker-injury consequence and no silent bypass.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`. Historical stage analysis above is retained; no runtime probe was run.
