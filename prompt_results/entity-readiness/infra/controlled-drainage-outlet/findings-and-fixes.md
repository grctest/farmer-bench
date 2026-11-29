# Findings and fixes — controlled drainage outlet

All active findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. 0 Critical, 0 High, 1 Medium, 1 Low active. Prior packs are **historical/committed-artifact**.
## F-D1 [Low] `get_drainage_status` omits outlet mode, blocked state and retention

**Evidence (source-verified).** The status tool (`tools/registry/infrastructure.ts` 841-877) reports tile installation, condition, blowout, effective mm/day and blowout probability, but never `outletControl`, `outletBlocked`, `outletSetDay` or `controlledDrainageRetention`. `buildObservation` does disclose mode/blocked (`observe-views.ts` 1595-1605), so this is localized drift, not hidden state. The tool layer also writes `outletBlocked` twice (`water-operations.ts` 605 and `tools/registry/water-operations.ts` 186) — idempotent but redundant.

**Fix.** Add the four outlet fields to the `get_drainage_status` projection and drop the redundant second write.

**Regression.** + a controlled outlet on day 100 shows mode/retention and effective mm/day drops; − an untile-drained field returns no outlet fields.

## F-D2 [Medium] economic viability not established

**Evidence (source-verified).** Physics and consequence paths are source-verified, but no fixed-seed 365-day run quantified the retained-water yield/work-window benefit against any outlet cost.

**Fix.** Add a seeded season scenario comparing controlled vs free outlet on yield, trafficable days and leaching.

**Regression.** + retained water changes work windows and yield once in the ledger/settlement; − free outlet shows the documented lower retention.

## Re-verification / now-fixed items


- **Still present:** F-D1, F-D2.
- No source, test, config, catalog or `lat.md/` file was modified during this audit.
