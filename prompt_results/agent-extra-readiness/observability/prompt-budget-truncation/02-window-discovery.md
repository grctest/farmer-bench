# 2. Window discovery — explicit, model-derived, or 12k fallback

**Verdict: PARTIAL (source-verified + runtime-probed).**

## Contract / docs

`lat.md/providers.md#Session loop` — sizing prefers an explicit budget, then adapter `contextTokens × 4`, then a 12,000-character default; a failed listing is marked `contextDegraded`.

## Evidence

- **source-verified** — `src/farmbench/providers/session.ts#discoverObservationChars` (lines 241-293): explicit → `source:'explicit'`; successful `listModels()` match → `model-context:N`; **throw** → `source:'fallback:list-error', degraded:true`; empty array or model-not-found falls through to `source:'default', degraded:false` (lines 287-292). Usable floor is `MIN_USABLE_PROMPT_CHARS = 4000`.
- **runtime-probed** — `discoverObservationChars({listModels: async () => []}, 'm1')` returned `{maxChars:12000, source:'default', contextTokens:null, degraded:false}` — indistinguishable from a deliberately configured default (finding PB-02).

## What works

Explicit budgets and genuine model-listed contexts are honored; a thrown listing is correctly flagged degraded.

## What is broken / missing

An empty listing or a missing requested model silently takes the 12k default with `degraded:false`, so a report can mistake a degraded window for a discovered one.

## Fix

Return `degraded:true` with a distinct `source` (e.g. `fallback:empty-list` / `fallback:model-not-found`) when the listing is empty or lacks the requested model, and surface `error` through `contextSource`/`contextDegraded`.
