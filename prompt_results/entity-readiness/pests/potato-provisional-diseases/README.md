# Entity readiness — potato_pvy / potato_blackleg (provisional)

**Overall verdict: Not functional.** Technical support: partial — both profiles resolve separately and the advisory surface is honestly labelled, but neither reaches persisted potato quality or yield; `potato_blackleg` is unreachable even as a named advisory profile. Economic result: **Not demonstrated** (no runtime probe); source-only arithmetic gives zero entity-specific booked loss and zero 3,800/3,200¢/acre charge.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live model provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; no result below is `runtime-probed`.

Evidence labels: **source-verified** (read directly from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated doc/test, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit material; may preserve finding IDs but cannot establish current status). Source-derived arithmetic can prove an impossibility; it cannot prove a dispatcher path succeeds.

Fixed seed `3` (documentation only), `standard` ruleset, canonical opening scenario, 365-day horizon. All non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` were treated as design intent, with `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the implementation map. No `plans/`, `deferred/`, `bun test`, full check chain or live provider was consulted. Findings were formed from current source before checking the dated predecessor pack. Runtime behavior is **not re-probed**.

## Published profile (source-verified)

`potato_pvy` 10/30 °C, 420 DD, no wetness threshold, 3,800¢/acre, 0.55 efficacy, 0.30 max loss; `potato_blackleg` 7.2/27 °C, 360 DD, 14 h wetness, 3,200¢/acre, 0.50 efficacy, 0.28 max loss

Both keys are present and `provisional: true`; `potato_late_blight` is inserted first (`pests.ts:172-186`) and the comment at `:187-191` explicitly disclaims grade effects for the two provisional diseases.

## Stage index

| Stage | Verdict | Document |
|---|---|---|
| 01 Identity and profile | see stage file | `stage-01-identity-and-profile.md` |
| 02 Pressure and infection model | see stage file | `stage-02-pressure-and-infection-model.md` |
| 03 The advisory-only trap | see stage file | `stage-03-the-advisory-only-trap.md` |
| 04 Live settlement path | see stage file | `stage-04-live-settlement-path.md` |
| 05 Economic threshold and treatment | see stage file | `stage-05-economic-threshold-and-treatment.md` |
| 06 Crop loss and quality | see stage file | `stage-06-crop-loss-and-quality.md` |
| 07 Resistance across seasons | see stage file | `stage-07-resistance-across-seasons.md` |
| 08 Beneficial and wildlife interaction | see stage file | `stage-08-beneficial-and-wildlife-interaction.md` |
| 09 Observation and alerts | see stage file | `stage-09-observation-and-alerts.md` |
| 10 Failure modes and recovery | see stage file | `stage-10-failure-modes-and-recovery.md` |
| 11 Profit, invariants and repeatability | see stage file | `stage-11-profit-invariants-and-repeatability.md` |

## Current findings (count: 8)

Full ranking, exact file/symbol fixes and regression pairs are in `findings-and-fixes.md`. Top three:
PP1 High — `potato_blackleg` is unreachable as a named profile in any live or advisory selection path; PP2 High — no engine writer for `settledPestProfileId`; PP3 High — first-match late blight shadows both provisional profiles with no dedicated persisted pressure channel.

All findings are `source-verified` unless the file explicitly marks them `historical`. No `runtime-probed` claim is made.

## Now-fixed / resolved items (verified against current source)

Predecessor finding **PF4** claimed the advisory helpers `pestLossBand` and `projectResistanceTrajectory` had no production callers. That claim is **resolved in current source** and is retained only as `historical`/stale-reference, not counted as a current defect:

- `pestLossBand` now prices real harvest settlement via `pests.ts#pestSettlementEconomics:423-442` → `crop-completion.ts:2198`; `lat.md/precision-agronomy.md:45` already reflects this.
- `projectResistanceTrajectory` now seeds season-opening resistance in `agronomy.ts#fieldMoaResistance:333-337` (live via `observe-alerts.ts:1515` and `invariants.ts:500`); `lat.md/precision-agronomy.md:47` already reflects this.
- `pestTreatmentDecision` is live in `pests.ts#pestObservationAlerts:389` and `field-work-advisory.ts#pestEpidemiologyAdvice:163`.

Only `pestDegreeDayPressure` and `pestDailyGrowth` remain genuinely caller-free, which the design doc declares advisory (`lat.md/precision-agronomy.md:45`) and the prompt explicitly treats as a documented gap to expose rather than a defect. `pests.ts` has mtime 2026-11-26 23:06, earlier than the dated pack (2026-11-27 18:45); no later source change to the pest engine was found, so the remaining findings were re-derived and re-verified rather than assumed from the prior report.

## Verification

`verification.md` records the files read, caller searches for every named helper, source-derived arithmetic, and the runtime checks that were **not** performed. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified by this re-audit — only the deliverables in this folder were rewritten.
