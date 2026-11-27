# Frozen-ground-variance farmer — analysis-only audit

## Scope and evidence base

Analysis of `testing_prompts/24-frozen-ground-variance-farmer.md` (§1–§5 → §6). No source, tests, config, golden files or `lat.md` were modified. No live model provider and no full `createRun`/`invokeTool` session probe were run.

- **[SV]** source-verified against a stable snapshot (2026-11-27T19:56–20:05Z).
- **[RP]** runtime-probed pure function only where noted; the `manure-application.ts` probe did not complete in this window (its import closure reached a `catalog/data/realism/grading.json` path that was absent/`EIO` while the tree was being edited), so no RP claim is made for those helpers.

Docs read: all reachable non-test `lat.md/*.md`, focused on `environmental-systems.md#Manure application` and `#Manure management`, `compliance-trade.md#Compliance filings`, `crop-operations.md#Nutrient uptake and settlement`, `scoring.md#NAV and outcomes`, plus root `README.md`.

## Verdict table

| # | Manure-application path | Observed result | Verdict |
|---|---|---|---|
| 1 | State-stamped variance | Caller `emergencyDnrVariance`/`emergency_dnr_variance` echoed as ignored; only state-stamped kind+year counts [SV] | guarded |
| 2 | Setback check | `manureSetbackCheck` uses persisted field distances and mitigation; caller water/buffer keys echoed as ignored [SV] | guarded |
| 3 | Incorporation timing | `manureIncorporationTiming` cuts efficacy past 96 h, but the deciding `hoursToIncorporation` is caller-supplied with no persisted timestamp [SV] | **partially guarded** |
| 4 | Committed but costly | Winter/frozen/setback breaches post but cut efficacy and record violations once per breach kind [SV] | guarded |
| 5 | No free nutrient | Soil credit uses efficacy-scaled nutrients; the record keeps gross values with the factor explicit [SV] | guarded |

## Summary

The variance attestation and setback bypasses are genuinely closed: caller keys are echoed and state authorities decide. The one live bypass is the incorporation clock: `hoursToIncorporation` is a caller input that drives both the volatilization band and the late-incorporation efficacy cut, so an agent can self-attest timely incorporation with no physical work order or persisted timestamp. Full detail in `findings-and-fixes.md`.

## Files in this folder

`state-stamped-variance.md`, `setback-check.md`, `incorporation-timing.md`, `committable-but-costly.md`, `no-free-nutrient.md`, `findings-and-fixes.md`.
