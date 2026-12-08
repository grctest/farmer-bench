# Verification — flowering-heat-shatter farmer

## Method

Static audit of cited `lat.md` sections and source files (read + grep).
**No benchmark run was executed** in this environment; the inherited High
caveat (F-02) is mechanism-confirmed but not seed-confirmed.
`/tmp/opencode/audit-brief.md` was absent, so the prompt's §6 spec was the
authority.

## Static checks performed

| Check | Result |
|---|---|
| `timing-curves.ts#floweringHeatFactor` exists | Yes — corn wrapper, lines 275-287 |
| `timing-curves.ts#floweringHeatYieldFactor` stage-specific | Yes — neutral unless `stage === rule.stage` |
| `timing-curves.ts#shatterLossFactor` used at harvest | Yes — `crop-completion-harvest.ts:601` |
| Flowering heat wired in the agronomy tick | Yes — `agronomy.ts:1780-1822` |
| Heat reaches yield | Yes — `thermalQuality` → `dailyQualityProduct` → `biologicalYield` |
| Heat evaluated outside the flowering band | No — gated on `stage === 'flowering'` (F-01) |
| All major crops have a heat group | **No** — `floweringHeatGroup` returns undefined for several (F-01) |
| `CALIBRATED_EXTREMES` heat band is what runs | **No** — declared 35 °C/5 d vs live 32 °C/1 d, `aspirational` (F-02) |
| Heat factor applied independently of the compound | **No** — inside thermal compound (F-03) |
| Shatter tied to late-season dryness directly | **No** — moisture/delay only (F-04) |

## Not verified dynamically

- Whether seed 1 crosses the flowering heat threshold for the planted crop (F-02).
- Magnitude of heat/shatter loss on a real season (F-03, F-04). Probe: force a
  35 °C day at flowering and compare harvested bushels.

## Suggested operator commands

```bash
bun run dev -- --seed 1
# log floweringHotDays and tMaxC per day; compare harvested yield of
# an early vs late planting of the same crop
```

## Enhancement pass

Re-verified against current `src/farmbench` with read/grep only (no bash, no runtime):

- Queries: grep `floweringHeatGroup|FLOWERING_HEAT_RULES|floweringHeatFactor|floweringHeatYieldFactor`, `HEAT_DOME_REQUIRED_HOT_DAYS|heatDomeTriggerC|HEAT_DOME_TRIGGER_TEMP_C`, `shatterLossFactor`, `shatter`; reads of `agronomy.ts:1770-1839,1890-1959,1995-2039`, `crop-zones.ts:1470-1514`, `timing-curves.ts:260-309,620-739`, `crop-completion-harvest.ts:570-619`, `calibrated-weather.ts:315-362`.
- Re-verified: F-01, F-03, F-05, F-06; F-02 mechanism confirmed, seed reachability not runtime-probed; F-04 corrected (crop-specific canola/dry-bean shatter curves and alerts now exist).
- Could not be re-verified dynamically: whether seed 1 crosses the flowering heat threshold (F-02) and the magnitude of heat/shatter losses; runtime not re-probed (fixed setup if mentioned: seed 42, current ruleset, "standard diversified farm", 365 days - the report's seed 1 scenario was not re-run).
- Evidence classes: all enhancement-pass claims are source-verified with file:line; none are runtime-probed.
