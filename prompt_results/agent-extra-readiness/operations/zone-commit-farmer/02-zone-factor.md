# 02 — Zone factor

## Question
Does `zoneFactor` reflect the real per-zone effect on the multiplier?

## Documented intent
Docs: `zoneFactor(legacyFactor, fraction)` computes `factor^(zoneAcres/orderAcres)` (`scheduler.md#Coverage encoding and zone commits`).

## Source-verified trace
`zone-commit.ts#zoneFactor`:43-46 returns `legacyFactor ** fraction` (guarded `<=0`). Its six live callers are all inside `applyProportionalFieldEffect` (`zone-commit.ts`:112,113,115,127,136,145) for till/mulch/roll/weed; `crop-zones.ts`:461 uses a different local `zoneFactor` variable, not this helper.

## Runtime probe
Runtime-probed with `bun` importing `zone-commit.ts` and a synthetic 4×25-acre order: `zoneFactor(1,0.25)^4 = 1`; field residue `1000 → 840.896 → 707.107 → 594.604 → 500.000` i.e. exactly `1000 × zoneFactor(0.5,1)`. This was a **local synthetic probe**, not a dispatcher probe.

## Verdict
**WORKS** — the helper feeds real field scalars and composes multiplicatively.

## Finding and fix
No defect; optionally add a direct observation field for the multiplier (see 01).

**Fix:**
