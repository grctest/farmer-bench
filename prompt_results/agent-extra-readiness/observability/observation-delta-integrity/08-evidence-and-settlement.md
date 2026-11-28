# 8. Evidence and settlement — is the delta cosmetic?

**Verdict: PARTIAL (source-verified).** The delta is live and real, but a bounded delta can lose its most decision-critical content.

## Contract / docs

`lat.md/runner-internals.md#Turn transcripts` — `boundToolResultData` keeps a large observation from consuming context while preserving decision-critical fields; `lat.md/providers.md#Fidelity and perturbation` — the agent-visible boundary never changes canonical state.

## Evidence

- **runtime-probed** — seed-1 `borrow_operating_line` delta reconciled to real ledger movements (stages 3, 6); delta mode is not cosmetic.
- **source-verified** — `src/farmbench/runner/dispatcher.ts:884-890` bounds the projected/delta result; `src/farmbench/runner/dispatcher-transcript.ts:166-203` `decisionCriticalPreview` reads only top-level `deadlines`, `alerts`, `cashFlow`, `herdCare`. `observationDelta` nests alerts/deadlines under `changes` (`observe.ts:2824-2841`), so a >512 KiB delta gets no critical slice (finding OD-02).
- **source-verified** — `ObservationDelta` (observe.ts:2251-2276) has no counterparts for `capacity`, `cashFlow`, `pendingInputs`, `opportunities`, `readiness`, or `noticesDropped` (finding OD-05).

## What works

Normal (under-cap) deltas carry real, reconciling changes through the dispatcher; read-only projection and observability are applied before delta conversion.

## What is broken / missing

An oversized delta can drop the only approaching deadline or wake-worthy alert with only an opaque digest, and a delta-mode agent can miss a newly critical payable wall/capacity change until a full refresh.

## Fix

Teach `decisionCriticalPreview` to read `changes.alerts/changes.deadlines` (or compute the critical slice before delta conversion), and add deltas for decision-critical scalar slices — or require a full refresh whenever `changes` is non-empty.
