# Findings and fixes — the metered-export-outage-lien farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **M104-02 (was Low) — RESOLVED.** `generatorUsable` (`engine/power-system.ts:129-141`) now returns `true` when `automationAssets` exists without a `generator_auto_transfer` asset (and `true` when the seam is absent), so a fuelled switch is no longer silently ignored. The prior "false without a live asset" premise is stale.
- **M104-03 (was Low) — RESOLVED.** Pledge and lien-release notice ids now use the monotonic `${sequence}` (`tools/registry/finance-credit.ts:798,899`) instead of `applications.length`, so a same-day release/re-pledge cannot reuse an id.
- **Cross-lens re-verified (not findings):** one authoritative `lienSaleGuard` on both export tool names, shared `power-system.ts` Night carry, one-time metered settlement guard.

## Still open

### M104-01 — Low — outage cause persisted verbatim

**source-verified.** `reportGridOutage` (`engine/power-system.ts:167-195`) persists caller/event `cause` verbatim (default `unspecified`) with no catalog/event-id validation and echoes it in the alert (`engine/observe-alerts.ts`). Cosmetic only.

**Fix (exact symbol):** validate `cause` against known catalog event ids or normalize unknown strings to `unclassified` in `src/farmbench/engine/power-system.ts#reportGridOutage`.

**Positive regression:** a storm event reports a catalog-backed cause; **Negative regression:** an arbitrary string is rejected or echoed as `unclassified` without changing power behavior.

