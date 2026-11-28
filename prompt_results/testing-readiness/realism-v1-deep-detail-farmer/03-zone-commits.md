# 03 — Zone commits and proportional field effect

**Docs:** `lat.md/scheduler.md#Zone commits`. **Source:** `engine/scheduler/zone-commit.ts:43` (`zoneFactor`), `:65-91` (`applyZoneCompletion`), `:94` (`applyProportionalFieldEffect`). Evidence `S`,`R`.

## Mechanism

`zoneFactor(legacyFactor, fraction) = legacyFactor ** fraction` (`zone-commit.ts:43`). `applyZoneCompletion` (`:65-91`) calls the private `applyProportionalFieldEffect` (`:94`) at `:82`, so four quarter-zone commits compose to the whole-field legacy effect.

## Runtime probe (`R`)

```
zoneFactor(2, 0.25) = 1.189207115...
(that value)^4      = 1.9999999999999998  ≈ 2 (legacy whole-field factor)
```

## Verdict

**REACHABLE and correct.** F-2 notes the helper is private (prompt calls it public); no physics defect found. No golden fixture was edited by this audit.
