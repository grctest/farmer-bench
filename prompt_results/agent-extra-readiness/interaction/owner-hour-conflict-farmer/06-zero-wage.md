# Stage 6 — Zero wage

## Question

Does an unavailable owner earn nothing from `offFarmWageCents` even if hours are supplied — and can the agent actually supply the wage on the public tool surface?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:9-11` says off-farm wages are priced by `offFarmWageCents` and bounded by conflicts. `src/farmbench/engine/ancillary-income.ts:81-91` states "an injured owner earns nothing"; `src/farmbench/engine/wellbeing-system.ts:304-309` says off-farm income is forced to zero while unavailable. `lat.md/tool-domains.md#Schema fallbacks:31-35` says generated schemas expose handler arguments so native tool-callers can send real values.

## Observed `--seed 1` wage behavior

| Path | `offFarmWageCents` / handler input | Observed wage/cash | Source |
|---|---|---|---|
| helper, owner available | `(5, 1000, true)` | 5000c | probe `injured.directWageAvailable` |
| helper, owner unavailable | `(5, 1000, false)` | 0 | probe `injured.directWageUnavailable` |
| injured seam, full booking (5h + 1000c/h) | handler returns before wage | 0c posted; `CAPACITY_EXCEEDED` | probe `injured.result/after` |
| ill lifecycle, full booking | handler sees `ownerAvailable:true` | 5000c wage folded into 7000c gross; 6000c cash posted | probe `illLifecycle.result/after` |
| schema-driven booking (no wage key) | handler default `wageCentsPerHour:0` | 0c wage; 2000c custom-work cash | probe `schemaDrivenBooking` |

## What works

- The helper itself is correct and live: `src/farmbench/engine/ancillary-income.ts#offFarmWageCents:82-91` returns 0 when `ownerAvailable` is false; `src/farmbench/tools/registry/finance.ts:1824-1828` calls it on the only production path (`grep` shows no other `src/` caller).
- For an injury seam the tool refuses before wage computation (`finance.ts:1812-1823`), so no zero-wage-but-positive-cash posting occurs: the injured probe shows `customWorkAccountCents:0` and `ancillaryIncomeCents:0` after the call.
- The wage participates in the cap math correctly when supplied: `ancillaryIncomeCents(units, rateCents, wageCents, MAX_SAFE_INTEGER)` at `finance.ts:1829-1834` produced `grossCents:7000` and a 6000c morning cap (stage 2).

## What is broken or missing for an AI agent

- **The wage argument is absent from the provider-facing schema.** `schema.hasWageCentsPerHour:false`; `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` includes `offFarmHours` (line 126) but not `wageCentsPerHour` or `ownerHours`. A native tool-caller cannot express paid off-farm work, so the "healthy baseline" of stage 2 is only reachable through a scripted/direct caller that knows the undocumented key. `finance.ts:1802-1805` silently defaults the wage to 0 instead of rejecting an incomplete booking, so the agent gets an `OK` with 2000c of custom-work cash and no indication that its 5 off-farm hours were unpaid.
- **An ill owner still earns the wage.** Because `ownerAvailable` is derived only from the injury seam (`finance.ts:1806-1807`), the ill-lifecycle probe passes `true` into `offFarmWageCents` and books 6000c. `isOwnerUnavailable(undefined, {status:'ill'})` is true in the same probe — the helper that should zero the wage is not called by the handler.
- **No published zero-wage notice.** The refusal `data` carries `ownerHours`/`ownerHoursAvailable` only (`finance.ts:1821`); an agent cannot distinguish "wage zeroed because owner unavailable" from "no wage argument supplied" through the tool result.

## Fix

1. Add `wageCentsPerHour` and `ownerHours` to `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` (or a hand-written schema for `record_ancillary_income`) and regenerate `src/farmbench/api-manifest.json`.
2. Compute `ownerAvailable` from `isOwnerUnavailable(seam, lifecycle)` at `finance.ts:1806` so the helper sees `false` for an ill or injured owner; keep the early `CAPACITY_EXCEEDED` refusal and add `reason:'owner unavailable'` to its `data`.
3. Reject (or explicitly `NO_OFFER`) a call with `offFarmHours > 0` and no wage source, instead of defaulting the wage to 0; add `--seed 1` tests for schema-visible booking and for a zero-wage result under illness.

## Evidence citations

`src/farmbench/engine/ancillary-income.ts#offFarmWageCents:81-91`; `src/farmbench/tools/registry/finance.ts:1801-1834`; `src/farmbench/tools/input-schema-fallbacks.ts:126`; `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable:417-424`; `--seed 1` probes `injured.{directWageAvailable,directWageUnavailable,result}`, `illLifecycle.result`, `schema.hasWageCentsPerHour`, `schemaDrivenBooking`; `lat.md/enterprise-economics.md#Ancillary income:7-11`, `lat.md/tool-domains.md#Schema fallbacks:31-35`.
