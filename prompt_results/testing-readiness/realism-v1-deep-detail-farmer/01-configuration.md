# 01 — Configuration and ruleset resolution

**Docs:** `lat.md/architecture.md#Rulesets and comparability`. **Source:** `engine/run-config.ts:98` (`parseRulesetId`), `:129` (`parseLivestockDetail`), `:169-188` (`resolveLivestockDetail`), `STANDARD_SPATIAL`/`REALISM_SPATIAL`. Evidence `S`,`R`.

## Runtime probe (`R`)

```
parseRulesetId('standard') -> standard ; ('realism_v1') -> realism_v1
parseRulesetId('nope')     -> RangeError '--ruleset must be one of standard, realism_v1.'
STANDARD_SPATIAL = {cellM:10, zonesEnabled:false, gridEnabled:false}
REALISM_SPATIAL  = {cellM:1,  zonesEnabled:true,  gridEnabled:true}
resolveLivestockDetail('realism_v1')            -> cohort
resolveLivestockDetail('realism_v1','individual')-> individual
resolveLivestockDetail('standard','individual') -> RangeError (standard requires herd)
```

## Verdict

**REACHABLE.** Unknown rulesets rejected; standard stays at 10 m / no zones / no grid and herd detail; realism opts into 1 m grid + zones + individual detail. No defect found.
