# Mineral-and-copper-safety farmer — agentic readiness audit (v4)

## Scope

One narrow strategy over a full 365-day season on the public tool surface: a trace-mineral balancer that reads deficiency signals, doses balanced minerals with precision, scores copper risk before dosing, honours withdrawal days and watches mineral spend against condition and survival. Energy-ration formulation, breeding, health programmes and marketing are out of scope except where a mineral decision changes them.

This is a **fresh current-state re-analysis**. v3 `mineral-copper-safety-farmer/` was read in full (README, seven stages, findings-and-fixes), with `CHANGELOG.md` and `lat.md/agent-readiness.md` (V3 findings remediation, Post-v2/Final passes) consulted to identify applied fixes. Every cited symbol was re-opened; the deficiency-consumption and night feed-hazard changes were verified in source, and the SCC/withdrawal/schema findings were re-checked with seed-1 probes.

## Method

1. Read prompt 75 and all seven v3 stage docs; preserved stage filenames and re-derived each finding.
2. Verified source changes after v3: `deficiencySeverity` is now consumed by the night tick (`src/farmbench/engine/livestock-tick.ts:79,942-944,1013,1033`), and the night hazard-lot path now triggers on wet holding, moisture, spoilage and sheep+`mineral-mix` copper mismatch (`livestock-tick.ts:895-923`) instead of only four legacy ingredient strings.
3. Seed-1 probes through `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no provider) confirmed the exported-schema widening, the `WITHDRAWAL_TOO_SHORT` label floor, and that the pure `feedHazard('cattle-grain', 600)` still returns `Unknown ingredient` while `feedHazard('moldy grain', 600)` returns hazardous. Probes are under `/tmp/opencode/v4-probe*.ts`. The 20-day balanced-vs-deficient A/B was **not re-executed** in v4; MC-01 is source-verified only for the newly wired consequence, and the NAV comparison remains open.

## Fresh bottom line

**Now FIXED.** Deficiency flags are no longer cosmetic: `deficiencySeverity` feeds both a nightly health penalty (`livestock-tick.ts:1013`, −1.5 × severity) and a mortality term (`:1033`, +0.006 × severity), closing the core of v3's MC-01. The night feed-hazard downgrade is now reachable from persisted lot state — wet holding, moisture >18%, storage loss or sheep+`mineral-mix` mismatch all trigger a graded health/mortality penalty and a named `FEED_HAZARD_LOT` notice (`livestock-tick.ts:895-923`), closing MC-05. Withdrawal length is label-floored (`WITHDRAWAL_TOO_SHORT`), and the exported schema now exposes `moldRisk`.

**Still open.** There is still no pre-dose copper-risk tool — `assessCopperPoisoning` remains internal (`livestock-nutrition.ts:463`; called only at `registry-livestock-followups.ts:554`), so risk is commit-then-report. Deficiency/copper signals remain absent from default observation (`observe*.ts` has no mineral fields). Feed-path copper still books no treatment or withdrawal, so sales are ungated. `deficiencyFlags`/`clearDeficiencies` are still missing from the published schema. There is no spend-vs-gain readout, and the seed-1 baseline is −478,835 c.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| MC-01 | Critical | FIXED (source-verified; A/B not re-probed) | Deficiency severity now drives health and mortality in the night tick |
| MC-02 | Critical | still-open (partial) | No spend-vs-gain readout; dosing still a net cost without calibrated payoff |
| MC-03 | High | still-open | No pre-dose `assess_copper_risk` tool; assessment is commit-then-report |
| MC-04 | High | still-open | Deficiency/copper signals absent from default observation |
| MC-05 | Medium | FIXED | Night hazard-lot downgrade now triggers on persisted lot state and posts a notice |
| MC-06 | Medium | still-open | Feed-path copper cuts health but books no treatment/vet bill/withdrawal |
| MC-07 | Low | still-open (partial) | `moldRisk` now in exported schema; `deficiencyFlags`/`clearDeficiencies` still absent |
| MC-08 | Medium | still-open (improved) | Seed-1 baseline −478,835 c; no mineral economics calibration |
| FX-01/02/03 | — | FIXED | Copper toxicity commits deaths/vet bill/withdrawal; Night flag clearing; withdrawal gate |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Balancing | [stage-2-balancing.md](stage-2-balancing.md) |
| 3. Copper assessment | [stage-3-copper-assessment.md](stage-3-copper-assessment.md) |
| 4. Withdrawal | [stage-4-withdrawal.md](stage-4-withdrawal.md) |
| 5. Hazard interplay | [stage-5-hazard-interplay.md](stage-5-hazard-interplay.md) |
| 6. Cost control | [stage-6-cost-control.md](stage-6-cost-control.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Severity legend

- **Critical** — core mechanism does not change outcomes. **High** — enabling tool/signal missing. **Medium** — works but inconsistent/unreachable/economically open. **Low** — schema/polish gap.
- Status relative to v3, re-derived against current source: FIXED / still-open / NEW / REGRESSED.
