# Feed-hazard auditor farmer — agent-readiness audit

Audit of `prompts/scenario-prompts/77-feed-hazard-auditor-farmer.md`, re-derived
from current source on 2026-12-29 and remediated/verified on 2026-12-31.

## Verdict (post-remediation, 2026-12-31)

**Fully functional (technical support). Economic viability is not established.**

- **Technical support: fully functional.** Every open finding (F4, F5, F6, F7) is
  implemented and covered by targeted regression tests. `FEED_HAZARD_LOT` is now a
  high-severity notice projected to the observation with an enabling tool; the live
  ingredient-hazard probe is keyed to real catalog feed SKUs; damp, spoiled, wet-held
  and copper-flagged active lots all raise the named notice; the `allowHazard` /
  `allowIncompleteRation` / `rationPolicy` opt-ins are advertised and admitted;
  `mix_tmr` and secondary `feed` components can no longer launder quarantine or
  contamination; copper poisonings post a matching livestock write-off; and
  `manage_feed_safety dispose` handles a zero-value lot without throwing.
- **Economic result: not established.** No fixed-seed 365-day dispatcher probe was
  run, so no persona profitability claim is made. The committed reference-year
  artifact (seeds 1–3, all unprofitable) is historical context only and does not
  establish persona viability.

Evidence basis for the remediation: targeted unit/regression tests named in
[verification.md](verification.md) plus source re-verification. No full 365-day
runtime trial was executed.

## Stage verdicts (post-remediation)

| Stage | Gate | Verdict | Evidence |
|---|---|---|---|
| 1. Orientation | Exposed / Reachable | Fully functional | source-verified + prior read surface unchanged |
| 2. Triggering | Exposed / Executed | Fully functional | opt-in schema exposure test; hazard/refusal paths tested |
| 3. Health cuts | Effective / Observable | Fully functional | damp/copper notice + copper write-off tests |
| 4. Condition & mortality | Effective | Fully functional | Night downgrade + notice tick tests |
| 5. Quarantine & replacement | Executed / Effective | Fully functional | `mix_tmr` / secondary-component quarantine tests |
| 6. Mycotoxin path | Effective / Observable | Fully functional | catalog-keyed hazard probe + clean-lot negative test |
| 7. Profit & repeatability | Settled / Repeatable | Settled and durable; 365-day economics not probed | source-verified + targeted tests |

## Findings summary (post-remediation)

| ID | Severity | Status | Title |
|---|---|---|---|
| F1 | High | resolved (re-verified) | `manageLivestock` refuses moldy / copper-toxic lots with `FEED_HAZARD_REFUSED` |
| F2 | High | resolved (re-verified) | `moldRisk` is the max of `feedSafetyAssay` and caller |
| F3 | Medium | resolved (re-verified) | `feedSafetyAction` exposed and description names `manage_feed_safety` |
| F4 | Medium | implemented and verified | `FEED_HAZARD_LOT` alert projection, notice for damp/spoiled/wet/copper, opt-in exposure, copper head-loss write-off |
| F5 | High | implemented and verified | catalog-SKU-keyed ingredient hazard probe fires for real feed lots |
| F6 | Medium | implemented and verified | `mix_tmr` and secondary `feed` components cannot launder quarantine/assay |
| F7 | Low | implemented and verified | `manage_feed_safety dispose` handles a zero-value lot without throwing |

Details and exact files/symbols/tests are in
[findings-and-fixes.md](findings-and-fixes.md) (Implementation status section).

## Report contents

- [README.md](README.md) — this index
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-triggering.md](stage-2-triggering.md)
- [stage-3-health-cuts.md](stage-3-health-cuts.md)
- [stage-4-condition-mortality.md](stage-4-condition-mortality.md)
- [stage-5-quarantine-replacement.md](stage-5-quarantine-replacement.md)
- [stage-6-mycotoxin-path.md](stage-6-mycotoxin-path.md)
- [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

`prior/` and `probes/` (if present) were left untouched. The remediation changed
`src/`, `lat.md/nutrient-herd-detail.md`, and added one test file, all listed in
`findings-and-fixes.md`.

---

## Pre-remediation audit snapshot (2026-12-29, preserved)

The following verdict, stage verdicts and findings table are the original
source-only audit from 2026-12-29. They are kept as evidence of what was found
before remediation; they are not the current status.

### Pre-remediation verdict

**Partially functional** (source-only audit; runtime behaviour was **not** re-probed).

- **Technical support: partial.** The feed-time hazard refusal (`FEED_HAZARD_REFUSED`),
  the assay-derived `moldRisk` floor, the Night active-lot downgrade for
  damp/spoiled/wet-held/copper lots, the storage-risk readouts and the
  `manage_feed_safety` recovery actions all exist and are wired through the public
  registry. However the live ingredient-hazard probe is keyed on free-text ingredient
  names that never equal a catalog feed SKU, so `feedHazard`/`feedHazardTrigger` never
  fire and the `FEED_HAZARD_LOT` notice is dead for real feed lots; `mix_tmr` strips
  hazard/quarantine labels; the exposed schema rejects the handler's `allowHazard` /
  `allowIncompleteRation` / `rationPolicy` opt-ins; and copper-poisoning head loss is
  not written off to the ledger.
- **Economic result: not verifiable.** No fixed-seed 365-day dispatcher probe was run,
  so no persona profitability claim is made. The committed reference-year artifact
  (seeds 1–3, all unprofitable) is historical context only and does not establish
  persona viability.

### Pre-remediation evidence basis

- No seed, opening scenario or horizon was probed. Source-only evidence:
  `source-verified` for every finding. Prior-report statements are `historical`.
- Ruleset resolved from source: `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Run horizon from the benchmark definition: 365 days / 4 phases / 1,460 ticks
  (`README.md`). No runtime trial was executed.
- Method: `lat.md/` docs → `TOOL_REGISTRY` → `availableToolsForState` →
  `exportToolSchemas`/`validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` →
  handler → engine mutation → Night/scheduler → observation/alerts → ledger/scoring →
  invariants. No `bun test`, check chain or live model provider was run.

### Pre-remediation stage verdicts

| Stage | Gate | Verdict | Evidence class |
|---|---|---|---|
| 1. Orientation | Exposed / Reachable | Fully functional (read surface) | source-verified |
| 2. Triggering | Exposed / Executed | Partially functional | source-verified |
| 3. Health cuts | Effective / Observable | Partially functional | source-verified |
| 4. Condition & mortality | Effective | Partially functional | source-verified |
| 5. Quarantine & replacement | Executed / Effective | Partially functional (laundering) | source-verified |
| 6. Mycotoxin path | Effective / Observable | Partially functional | source-verified |
| 7. Profit & repeatability | Settled / Repeatable | Not verifiable (source-only); settlement gaps found | source-verified |

### Pre-remediation findings summary

| ID | Severity | Status | Title |
|---|---|---|---|
| F1 | High | resolved | `manageLivestock` refuses moldy / copper-toxic lots with `FEED_HAZARD_REFUSED` |
| F2 | High | resolved | `moldRisk` is the max of `feedSafetyAssay` and caller |
| F3 | Medium | resolved | `feedSafetyAction` exposed and description names `manage_feed_safety` |
| F4 | Medium | open (narrowed) | `FEED_HAZARD_LOT` has no alert projection; hazard notices suppressed for damp/spoiled/wet/copper; `allowHazard`/`allowIncompleteRation`/`rationPolicy` absent from exported schema; `mix_tmr` launders labels; copper-poisoning head loss posts no write-off |
| F5 | High | open (new) | The live ingredient hazard probe compares catalog feed SKUs against a free-text hazard table, so `feedHazard`/`feedHazardTrigger` never fire for real feed lots |
| F6 | Medium | open (new) | `manage_livestock action=feed` quarantine check covers only the primary lot, not secondary `components`; `mix_tmr` has no quarantine check at all |
| F7 | Low | open (new) | `feedSafetyFollowup` `dispose` throws on a zero/absent-value lot and posts no disposal cost |

Prior-claim re-derivation: the "feed-safety disposal posts an inverted ledger entry"
claim from the previous pass does **not** reproduce in current source — `dispose`
posts debit `losses` / credit `inventory` (same shape as `postMarketRealizedLoss`).
