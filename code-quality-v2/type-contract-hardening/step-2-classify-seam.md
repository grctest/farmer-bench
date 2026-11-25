# Step 2 — Classify the seam

Decide whether each value is an **open bag** (bracket access plus `typeof`/`??`
guards) or a **closed key set** (named fields on an interface), per
`lat.md/design-decisions.md:63-66`. No code was changed.

## 2.1 The governing rule

`lat.md/design-decisions.md:66`:

> Open bags such as tool `input` use bracket access with the existing `typeof`
> and `??` guards — never a non-null assertion — while closed key sets are named
> fields on interfaces such as `TickSystemContext` and `FinanceNightContext`.

`tsconfig.json:8-23` backs this with `strict`, `noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`, and `noPropertyAccessFromIndexSignature`.

## 2.2 Closed key sets — now correctly named (fixed)

- `src/farmbench/engine/tick.ts:49-53` — `TickSystemContext` extends
  `Readonly<Record<string, unknown>>` but names `completedClock: SimClock` and
  `seed?: string`. The `seed?: unknown` of the prior audit is **now `string`**;
  the 27 duplicated `typeof seed === 'string'` fallbacks are no longer forced by
  the type (prior F-07 fixed; verify-fixed control TCH-11).
- `src/farmbench/engine/finance/night-context.ts:18-28` — `FinanceNightContext`
  names `clock`, `seed`, `inspectionProbability`, optional
  `ecosystemPrograms`, `paymentFailureCandidate`, `forceMajeureGrantedNight`.
  Consumers take `ctx.<field>` directly (`finance/transfers-night.ts:44,145,194,260`).
- `src/farmbench/core/errors.ts:159-164` — `HarnessFault` closes `at`,
  `message`, optional `stack`.
- `src/farmbench/tools/tool-codes.ts:55-59` — `ToolResultCode` is a closed union.

## 2.3 Open bags handled correctly (do not regress)

- `tools/registry-types.ts:128-133` — `asRecord(args: unknown): Record<string, unknown>`
  is the canonical guarded coercion; callers use `asRecord(...)[...]`.
- `runner/dispatcher.ts:179-181` — `ownerExposureForTool` uses
  `asRecord(args)` then `input['operator'] ?? input['operatorId'] ?? input['operator_id']`
  with `typeof === 'string'` guards: the model pattern.
- Same file: `:980` (`asRecord(args)['dry_run'] === true`), `:1181`, `:1202`,
  `:1305`, `:1358` area, `:1429`, `:1440`, `:1481-1487`.
- `tools/registry-work-orders.ts:1360,1376,1522` use `asRecord(created.data)` /
  `asRecord(activated.data)` rather than casting `data` — the preferred fix for
  TCH-06 below.

## 2.4 Open bags still cast instead of guarded

| Site | Current construct | Seam | Finding |
|---|---|---|---|
| `engine/profit-opportunities.ts:534` | `state.extendedSystems as unknown as Record<string, unknown>` | open bag | TCH-05 |
| `tools/registry/markets-tool-sell-spot.ts:66,76` | `state as unknown as Record<...>`, `state.extendedSystems as unknown as ...` | open bag | TCH-05 |
| `runner/run-provenance.ts:80` | `(state as unknown as Record<string, unknown>)[STATE_PROVENANCE_KEY]` — non-enumerable out-of-band seam | open bag (seam) | TCH-05 |
| `tools/registry/inputs.ts:214` | `refugeGate.data as Record<string, unknown>` spread into result `data` | loosely typed `ToolInvocationResult.data` | TCH-06 |
| `engine/input-market.ts:541` | identical `refugeGate.data as Record<string, unknown>` | same | TCH-06 |
| `tools/registry/market-channels.ts:434` | `sold.data as Record<string, unknown>` then `typeof soldData['revenueCents']` | same | TCH-06 |
| `cli/args.ts:27-31` → `cli/commands/run.ts:183-210,248`, `cli/commands/smoke.ts:39` | `parsed['x'] as string \| undefined` / `as number \| undefined` | open option bag | TCH-10 |

Across `src/` there are 70 `as Record<string, unknown>` casts; most are preceded
by a `typeof === 'object'` check, which is a de-facto guard expressed as a cast.
The three `ToolInvocationResult.data` sites above have **no** preceding guard
and spread the asserted shape into an agent-visible payload.

## 2.5 Closed key sets asserted by cast

Nineteen `as keyof typeof …` lookups assert membership in a closed key set
instead of narrowing it. Representative:

- `engine/sprayer-hygiene.ts:26-27` — `productMode(productId: string)` returns
  `PRODUCT_MODE[productId as keyof typeof PRODUCT_MODE]`; the cast claims the
  caller passed a published product id, but the signature accepts any `string`.
  The `=== undefined` result is handled at runtime only.
- `validity/performance.ts:521-526` — `sample.label as keyof typeof baseline.expectedP95Ms`
  with an `if (expected === undefined) continue;` fallback.
- `runner/dispatcher.ts:1051` — `OWNER_RECOVERY_DAYS[severity as keyof typeof OWNER_RECOVERY_DAYS]`
  guarded by `typeof severity === 'number'` (a number is not statically a key).
- Others: `tools/registry/intercropping.ts:138`, `tools/registry/observability.ts:1277`,
  `tools/registry/shop.ts:66`, `tools/registry/perennial-blocks.ts:37,301,317`,
  `engine/calibrated-finance.ts:357`, `engine/crop-zones.ts:1311`,
  `engine/fsa.ts:78`, `engine/observe-alerts.ts:714,721`,
  `engine/manure-application.ts:321-322`, `engine/livestock-reportable.ts:72`.

These belong to TCH-07. They are not runtime bugs (each tolerates `undefined`),
but they defeat compile-time verification of the key set.

## 2.6 Union members asserted by double-cast

- `tools/registry/advanced-systems.ts:1129-1132` and `:1233-1236` build a
  cancelled/relieved contract and cast
  `as unknown as (typeof contracts)[number]`, then check
  `isExcusedContractStatus(cancelled.status)` at `:1133` / `:1237`. The guard
  arrives *after* the cast; TCH-08 proposes reordering/narrowing.

## 2.7 Classification summary

- **Do not touch:** the closed interfaces in §2.2 and the guarded open-bag
  patterns in §2.3; they already implement the documented model.
- **Proposed hardening:** §2.4 (guard or `asRecord`), §2.5 (typed key access /
  membership predicate), §2.6 (guard before typing). Full fixes in
  [`findings-and-fixes.md`](findings-and-fixes.md).
