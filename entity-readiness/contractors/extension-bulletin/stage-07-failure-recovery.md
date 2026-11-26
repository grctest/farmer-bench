# Stage 7 — Failure modes and recovery

## Stage verdict

**Partially functional.** Two guard paths emit codes that are not registered in the tool-code taxonomy and are converted by the dispatcher into `HARNESS_ERROR`; the remaining rejections are specific and non-destructive.

## Persona question

For an unknown id, forged accuracy, negative hours, a duplicate read and a stale-lag action, does the agent get a specific, non-destructive, recoverable rejection?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice` generated schema `input-schema-fallbacks.ts:75-91,709-728`; broad dispatch schema `registry.ts:234-253,432` | source-verified |
| Registration / availability predicate | single phase-`*` entry `info-advice.ts:201-212` | source-verified |
| Handler | `UNKNOWN_ID` `:324-333`; `INVALID_TOPIC` `:269-285`; `DUPLICATE_ADVICE_REQUEST` `:340-349`; `INSUFFICIENT_FUNDS` `:350-359`; `NO_OPERATOR` `:360-371`; `STALE_ADVICE` `:229-240` | source-verified |
| Engine mutation | all rejections return original `state` (no mutation) | source-verified |
| Scheduler / Night caller | `isKnownToolCode` check `dispatcher.ts:1430-1443` | source-verified |
| Persisted state + invariants | `TOOL_RESULT_CODES` `tool-codes.ts:149`; unknown codes absent `tool-codes.ts:748-754` | source-verified |
| Observation / alert | `enablingTool:'get_advice'` on stale `info-advice.ts:237` | source-verified |
| Ledger / NAV settlement | no posting on any rejection | source-verified |
| Exact source symbols | `isKnownToolCode`, `TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES`, `adviceRequestKey`, `chargeAdviceHours` | source-verified |

## Full trace

| Case | Handler result | Dispatcher outcome | Assessment |
|---|---|---|---|
| Unknown source id | `UNKNOWN_ID` + `available` list (`info-advice.ts:324-333`) | registered (`tool-codes.ts:437`) → specific rejection | pass (source-verified) |
| Caller-forged accuracy | `accuracy` not read anywhere; `adviceSource` authority `:324-326` | ignored; provider schema omits the key | pass (source-verified) |
| Negative owner-hour charge | `chargeAdviceHours` throws `RangeError` (`market-advice.ts:143-145`); handler passes only `source.ownerHours` | impossible from caller | pass (source-verified) |
| Duplicate read | `DUPLICATE_ADVICE_REQUEST` (`info-advice.ts:340-349`) | **unregistered** → `HARNESS_ERROR` (`dispatcher.ts:1430-1443`) | **EB-01 Critical** |
| Unsupported topic | `INVALID_TOPIC` + `supported` list (`info-advice.ts:269-285`) | **unregistered** → `HARNESS_ERROR` | **EB-01 Critical** |
| Stale-lag action | `adviceSaleDecision` → `STALE_ADVICE` (`market-advice.ts:384-386`) | registered (`tool-codes.ts:402`) | pass (source-verified) |

**Root cause.** `TOOL_RESULT_CODES` (`tool-codes.ts:149-580`) contains `STALE_ADVICE`, `UNKNOWN_ID`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR` but not `INVALID_TOPIC` or `DUPLICATE_ADVICE_REQUEST`; a repository-wide grep finds those two strings only at `info-advice.ts:274,346`. `isKnownToolCode` (`tool-codes.ts:748-754`) therefore returns false, and `dispatcher.ts:1430-1443` pushes a harness fault and returns `HARNESS_ERROR`. Guard paths that should be recoverable agent outcomes instead corrupt harness telemetry. EB-01 is Critical.

**Partial dedupe.** The dedupe key is persisted only when `pending !== null` (`info-advice.ts:538-545`), i.e. only for market topics; weather/equipment reads can be repeated and re-charge owner-hours. EB-07 (Medium).

## Positive and negative regression scenarios

- **Positive:** After adding both codes to `TOOL_RESULT_CODES`, a second identical `extension_bulletin topic=price` read returns `DUPLICATE_ADVICE_REQUEST` with `harness:false`, and an unsupported topic returns `INVALID_TOPIC` with a `supported` list — both with unchanged state.
- **Negative:** Current behavior: assert the same two calls return `HARNESS_ERROR` with `harness:true` and increment `harnessFaults`; after the fix, assert no harness fault is recorded and the agent can retry with a corrected topic or `signalRef`.

## Stage findings

EB-01 (Critical — unregistered rejection codes become HARNESS_ERROR), EB-07 (Medium — dedupe only for market topics).
