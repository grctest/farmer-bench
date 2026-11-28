# 06 — Composition

## Question
Does the whole-field multiplier equal the documented composition of all zone factors?

## Documented intent
`lat.md/scheduler.md:27`: committing every zone composes to the legacy whole-field multiplier at 100%.

## Source-verified trace
`src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor:43-46` and `applyProportionalFieldEffect:94-175` apply one `factor^(zoneAcres/orderAcres)` per commit for the six committable ops (`ZONE_COMMITTABLE_OPS:25-32`). The product over all zones at 100% equals `factor^1`, i.e. the legacy scalar. Live caller `src/farmbench/engine/scheduler/index.ts:974-1013` also applies `applyZoneDECommit` (`:1000`) for D/E ops and stamps each zone once. D/E ops (plant/fertilize/spray/harvest/irrigate) apply no multiplier effect (`zone-commit.ts:81`), which `scheduler.md:29` now documents explicitly — that stale doc claim is **now fixed**.

## Verdict
**WORKS (source-verified)** for the six C-owned operations; the D/E exclusion is by design and no longer a doc mismatch.

## Fix
Only the observability fix in `01-orientation.md`: surface the composed value to the agent.

**Evidence:** source-verified (`zone-commit.ts#zoneFactor`, `#applyProportionalFieldEffect`, live caller `scheduler/index.ts:974-1013`, `scheduler.md:29` committed-artifact).
