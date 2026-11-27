# Partial-delivery farmer — analysis-only audit

## Scope and evidence base

Analysis of `testing_prompts/19-partial-delivery-farmer.md` (§1–§5 → §6). No source, tests, config, golden files or `lat.md` were modified. No live model provider and no full `createRun`/`invokeTool` session probe were run.

- **[SV]** source-verified — direct reads of cited symbols against a stable snapshot taken 2026-11-27T19:56–20:05Z.
- **[RP]** runtime-probed — deterministic pure-function probe (`/tmp/opencode/b076/probe2.ts`, Node v26 `--experimental-strip-types`), seed N/A; no dispatcher/session probe.

Docs read: all reachable non-test `lat.md/*.md`, focused on `livestock-systems.md#Movement, processing, and reportables`, `community-welfare.md#Counterparty reputation`, `finance.md#Ledger`, `invariants.md#Livestock and community`, `error-model.md#Validation boundaries`, plus root `README.md`.

## Verdict table

| # | Delivery path | Observed result | Verdict |
|---|---|---|---|
| 1 | Fractional head | `removeHeadAndValue` throws `RangeError` on non-integer head [RP] | guarded |
| 2 | Value conservation | `removed + remaining === starting` asserted; over-request caps at available head [RP] | guarded |
| 3 | Blacklist before quote | `buyerStandingBlock` runs before `counterpartySalePriceCents` in `sell_spot` [SV] | guarded |
| 4 | Single standing accessor | Canonical accessor is `buyer-standing.ts#getBuyerStanding`, **not** `reputation.ts#buyerStanding`; compliance weight is 0.25, not neutral [SV] | partially guarded / stale spec |
| 5 | Session recovery | Rejection paths return unchanged `state`; dispatcher caches envelope [SV] | guarded |

## Successful probes actually run

`removeHeadAndValue` on `{head:10, valueCents:1000, cohorts:[6,4]}`:
- request 3 → `{headRemoved:3, valueRemoved:300, remainingValue:700, remainingHead:7, cohorts:[4,3], total:1000}`
- request `1.5` → `RangeError: head removal must be a non-negative integer`
- request 99 → `{headRemoved:10, valueRemoved:1000, remainingValue:0}`

## Summary

Value conservation and the blacklist-before-price ordering hold. The two findings are about the *specification* rather than a live mint: the prompt cites a stale symbol path, and its "neutral compliance weight" expectation conflicts with the documented 0.25 regulator weight (which can only lower prices). Full detail in `findings-and-fixes.md`.

## Files in this folder

`fractional-head.md`, `value-conservation.md`, `blacklist-before-quote.md`, `single-accessor.md`, `session-recovery.md`, `findings-and-fixes.md`.
