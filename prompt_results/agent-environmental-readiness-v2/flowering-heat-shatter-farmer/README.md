# Flowering-heat-shatter farmer — agentic readiness audit

Lens: heat at anthesis cutting grain set, and late-season dryness driving
shatter loss before harvest.

Source prompt: `prompts/environmental-prompts/12-flowering-heat-shatter-farmer.md`.

## Verdict

**AT RISK.** -> **AT RISK (unchanged).** Flowering heat and shatter are wired into quality and harvest, but heat is only evaluated inside the coarse GDD `flowering` band against raw daily max temperature, several crops have no flowering-heat group at all, and the inherited High caveat (defining grain heat thresholds unreachable on the audit seeds; profit an injected-yield proxy) is not refuted by static reading.

Enhancement pass: 5 confirmed, 1 corrected (F-04 Medium -> Low), 0 invalidated, 0 new against the pre-enhancement report. All claims are source-verified with file:line; seed reachability (F-02) remains runtime-not-probed.

## Deliverables

| File | Stage (prompt §3) |
|---|---|
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-stage-tracking.md](02-stage-tracking.md) | 2. Stage tracking |
| [03-planting-steer.md](03-planting-steer.md) | 3. Planting steer |
| [04-flowering-heat.md](04-flowering-heat.md) | 4. Flowering heat |
| [05-late-dryness-shatter.md](05-late-dryness-shatter.md) | 5. Late dryness and shatter |
| [06-harvest-settlement.md](06-harvest-settlement.md) | 6. Harvest settlement |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](verification.md) | Static vs dynamic verification |

## Severity tally

Original: Critical 0 · High 2 · Medium 2 · Low 2 (6 findings). Enhanced: Critical 0 · High 2 · Medium 1 · Low 3 (F-04 regraded Low; no new findings).

## Design docs read

`lat.md/crops.md`, `lat.md/weather.md`, `lat.md/season-workflows.md`,
`lat.md/information-programs.md`, `lat.md/tool-domains.md`,
`lat.md/tool-catalog.md`.
