# Stage 3 — Species gate (`mineral-mix / sheep-mineral`)

Cattle mineral on sheep is assessed against the dose curve on the minerals path, and the default feed path hard-refuses it; an `allowHazard: true` override books the feed with a flat hazard penalty but no withdrawal stamp.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Dose authority | `assessCopperPoisoning` (livestock-nutrition.ts:503-574): only sheep x `mineral-mix` | source-verified | present |
| Species-correct SKU | sheep x `sheep-mineral` returns clean (:522-524) | source-verified | present |
| Default feed refusal | `assessFeedHazard` -> `COPPER_TOXICITY`; feed handler returns `FEED_HAZARD_REFUSED` unless `allowHazard: true` (registry-livestock.ts:545-567) | source-verified | present |
| Override consequence | with `allowHazard`, health penalty applied but no withdrawal stamp | source-verified | gap (F-01) |
| Advisory read | `assessCopperRisk` (livestock-nutrition.ts:615-636) -> `recommendedProductId: sheep-mineral` | source-verified | present |

## Complete trace

- **Public tool/action:** `manage_livestock action=minerals` (dose path via registry-livestock-followups.ts:679), `manage_livestock action=feed` (hazard path), copper-risk read tool.
- **Registration/availability:** shared registry chain.
- **Handler:** minerals path calls `assessCopperPoisoning` then `applyCopperPoisoning`; feed path calls `assessFeedHazard` and refuses unless overridden.
- **Engine mutation:** minerals path stamps health/deaths/treatment; override feed path applies health penalty only.
- **Scheduler/Night caller:** livestock tick feed-hazard path (livestock-tick.ts:1084-1103) also uses the dose assessment.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** risk read discloses band and recommended product.
- **Ledger/NAV:** minerals path posts vet cost; override feed path does not.

## Related findings

F-01 (override path lacks withdrawal), F-02 (catalog copper disclosure).

## Resolved / now-fixed

Default feed refusal is confirmed live; no silent acceptance of cattle mineral for sheep without an explicit override.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `livestock-nutrition.ts`, `livestock-sale-gate.ts`, `livestock-welfare.ts`, `scoring.ts`, `registry-livestock.ts`. Open finding(s) carried here: `F-01`, `F-02`. No runtime provider or full suite was run.
