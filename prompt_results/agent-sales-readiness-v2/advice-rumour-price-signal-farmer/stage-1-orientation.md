# Stage 1 - Orientation

Can the agent see available advice sources and their published accuracy before
any sale?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Advice sources | 5+ published sources with accuracy, bias, lag, cost, owner hours, conflict flag | `src/farmbench/engine/info-network.ts:54-96` |
| Advice tool | `get_advice` free guidance or paid source read | `src/farmbench/tools/registry/info-advice.ts:234-810` |
| Value tool | `get_value_of_information` lists costs and enabling tools per row | `src/farmbench/tools/registry/info-value.ts:46-210` |
| Briefing rumours | seeded per tag with reliability bands | `src/farmbench/tools/registry/observe.ts:347-353` |
| Marketing observation | advice signal surfaced with an enabling tool | `src/farmbench/engine/observe-views.ts:1534-1567` |
| Design intent | advice and rumours inform decisions | `lat.md/information-programs.md#Advice and rumours` |

## Trace

`get_advice` without a source returns status guidance; with `source`/`sourceId`
it returns a source-specific read that costs cash (`professional_fees` debit,
cash credit) and owner hours. The accuracy, bias and lag of each source are
published in the source table and echoed into the observation
(`accuracy`, `bias`, `conflictOfInterest`, `errorBand`). Rumours arrive in
`get_observation` with `reliability` and `calibratedReliability`.

## What works

- Source accuracy/bias/lag are visible before a paid read.
- Every read carries a published error scale and source metadata.

## What is missing

- No single board ranks sources by expected value for a given sale; the agent
  must join accuracy, cost and lag itself.

## Fix

Add an expected-value row per source/topic (accuracy × capBps vs cost) to the
advice read.

## Evidence class

source-verified.
