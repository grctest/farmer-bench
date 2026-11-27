# Stage 3 — Source catalog

## Question

Trace `PUBLISHED_ADVICE_SOURCES`: is every catalogued source's hidden truth withheld before it reaches the tool layer?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` (lines 9–11) says sources differ in accuracy and bias and points at `PUBLISHED_ADVICE_SOURCES` as the published table, with `adviceSource` resolving one by id. `lat.md/providers.md#Fidelity and perturbation` (lines 25–29) promises that the observable/perturbed view never changes canonical hidden state.

## What works

- `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:48-129`) is a static catalog of eight `AdviceSource` records. Its shape (`id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours`, `sellsRecommendation`) contains **no** `truth`, `value`, or `error` field. Probe: `catalogHasTruthKey: false`.
- `adviceSource` (`:132-140`) resolves an id from that static table and throws on an unknown id; the handler catches the throw and returns `UNKNOWN_ID` with the available list (`info-advice.ts:92-101`).
- The catalog is exposed twice without hidden truth: the free `get_advice` read builds a `sources` array from it (`info-advice.ts:60-76`, probe `publishedSources: 8`, `publishedHasTruthKey: false`), and `get_info_network` publishes the raw table through `catalogue()` (`info-economy.ts:117-124`, `:163`). The first entry is byte-equivalent in its published fields (accuracy 0.55, bias 0.08, cost 0, lag 1, ownerHours 0.25) with `sellsRecommendation` renamed to `conflictOfInterest` and an added `coveredBySubscription`.
- The event catalog (`FARM_EVENT_OFFERS`, `:428-464`) is likewise published through both paths and contains only fees/hours/flags/phases — no ground-truth value.

## What is broken or missing for an AI agent

- The catalog itself is clean, so the redaction failure is **not** at this stage. What *is* missing is any guard that keeps it clean: nothing type-checks that the published source view excludes derived fields, and the same `PUBLISHED_ADVICE_SOURCES` objects are handed to public callers by reference through `get_info_network`. A future field added to `AdviceSource` would be auto-published by `catalogue()` without review.
- `PUBLISHED_ADVICE_SOURCES` is also re-exported on the public barrel (`src/farmbench/public/engine-misc.ts:88`, `engine.ts:684`), so its raw shape is an API contract; this is benign today but means catalog redaction is convention, not enforcement.

## Fix

1. Define an explicit `PublishedAdviceSource` shape (id/kind/accuracy/bias/cost/lag/ownerHours/conflictOfInterest) and have both `get_advice` and `catalogue()` project into it, so new engine-only fields cannot leak by spreading the source object.
2. Add a test that every key of `informationNetworkSnapshot().catalogue.adviceSources[0]` and of the free read's `sources[0]` is in the published allow-list.

## Evidence citations

`lat.md/information-programs.md#Advice and rumours:7-11`; `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES:48-129`, `#adviceSource:132-140`, `#FARM_EVENT_OFFERS:428-464`; `src/farmbench/tools/registry/info-advice.ts:60-76,92-101`; `src/farmbench/tools/registry/info-economy.ts#catalogue:117-124`; `probes/out-orientation.json` fields `sourceCatalog.*`.
