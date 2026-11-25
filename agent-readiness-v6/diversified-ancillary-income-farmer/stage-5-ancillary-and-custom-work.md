# Stage 5 — Ancillary and custom work

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`post_custom_offer` and `record_ancillary_income`: published rate/units, off-farm wage path, owner availability, phase/season caps, dominance guard, costs, late liability, and capped cash without duplicate income.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/finance.ts#financeToolEntries` names `post_custom_offer` / `record_ancillary_income` | `finance`, `M/A/E`, one each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `offerId`, `rateCents`, `units`, `offFarmHours`, `wageCentsPerHour`, `licenceGranted` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | numeric typing |
| Handler | `record_ancillary_income` invoke in `src/farmbench/tools/registry/finance.ts#financeToolEntries` | wage-only vs listed-offer matching; ignored caller rate args |
| Engine mutation | `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents`, `#phaseAncillaryCapCents`, `#ancillaryDominanceGuard`, `#customWorkMarginCents`, `#customWorkLateLiabilityCents` | phase/season caps, dominance guard, cost/late liability |
| Scheduler / Night caller | none (synchronous posting) | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | integer cents and bounded caps |
| Observation | `get_profit_levers` | levers and prerequisites published |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` | margin/liability ledger postings |

## Positive path

`record_ancillary_income` matches a listed `custom_offer:<id>:rate:units:licence` application when offers exist, or settles wage-only work from `offFarmHours × wageCentsPerHour`; caller `rateCents`/`units` are ignored and reported. `ancillaryIncomeCents` applies `phaseAncillaryCapCents` and `ancillaryDominanceGuard`; `customWorkMarginCents` and `customWorkLateLiabilityCents` net costs through the ledger.

## Negative / guard path

`OWNER_CAPABILITY_BLOCKED` when the owner is ill/injured, `NO_OFFER` when no matching posted offer exists (with `ignoredArgs`), and validation failures on non-positive hours/rate. Caps truncate gross income rather than erroring.

## Findings

No stage-specific finding.
