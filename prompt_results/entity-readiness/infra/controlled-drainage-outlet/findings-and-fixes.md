# Findings and fixes — controlled drainage outlet (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 1 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

## F-D2 [Medium] economic viability not established

**Evidence (source-verified).** Physics and consequence paths are source-verified, but no fixed-seed 365-day run quantified the retained-water yield/work-window benefit against any outlet cost.

**Fix.** Add a seeded season scenario comparing controlled vs free outlet on yield, trafficable days and leaching.

**Regression.** + retained water changes work windows and yield once in the ledger/settlement; − free outlet shows the documented lower retention.

## Resolved since the prior audit

- **F-D1.** Closed by `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status projecting outletControl / outletBlocked / outletSetDay / retentionPct from water-operations.ts#controlledDrainageRetention`; the status tool now publishes mode, blocked state, set day and retention; observation also discloses mode/blocked.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
