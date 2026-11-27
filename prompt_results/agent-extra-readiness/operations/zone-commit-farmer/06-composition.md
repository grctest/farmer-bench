# 06 — Composition

## Question
Does the whole-field multiplier equal the documented composition of all zone factors?

## Documented intent
Docs: committing every zone composes to exactly the legacy whole-field multiplier at 100%.

## Source-verified trace
`zone-commit.ts#zoneFactor`:43 `legacyFactor ** fraction`; `applyProportionalFieldEffect`:94-175 applies one factor per commit for C-owned ops; `stone_pick`/`bale_straw` act only on the final zone (152-167) because their effects are integral. Caller loop `scheduler/index.ts`:974-1013 stamps each zone once.

## Runtime probe
Runtime-probed (synthetic 4-zone till order): residue after all four commits = 500.000000 from 1000 × 0.5, matching `zoneFactor(0.5,1)`; product of per-zone factors = 1.

## Verdict
**WORKS** for the six C-owned operations. D/E-gated operations (plant/fertilize/spray/harvest/irrigate) record coverage and emit `ZONE_COMPLETE` but apply no multiplier effect (`zone-commit.ts`:81), by design.

## Finding and fix
No defect; surface the composed multiplier to the agent (see 01).

**Fix:**
