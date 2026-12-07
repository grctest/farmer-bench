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
