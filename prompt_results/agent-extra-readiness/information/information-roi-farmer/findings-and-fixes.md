# Findings and fixes

Ranked Critical / High / Medium / Low. Each finding is source-verified with a
live-caller chain; no runtime probe was run in this pass (batch rules), so
runtime behavior is **not re-probed**.

No Critical or High findings.

## IR-01 - Medium - The paid scouting visit is dominated by the free `scout_field` walk for the same spray-gate decision

- **Evidence class:** source-verified.
- **Where:** paid `scout_field_visit`
  (`src/farmbench/tools/registry/info-economy.ts:586-763`) charges
  `scoutingCostCents` plus owner hours (735-741) and writes a field observation
  with a `treatment` verdict (751-763). Free `scout_field`
  (`src/farmbench/tools/registry/field-work.ts:698-1000`) charges nothing, applies
  sensor/subscription noise (830-855) and writes the same `treatment` shape
  (901-935, 960-970). Both satisfy the spray gate
  (`src/farmbench/tools/registry/field-work-resistance.ts:120-215`, which lists
  both as `enablingTools`).
- **Why:** an ROI-maximizing agent can always take the free read to unlock or
  block a spray, so the paid visit's marginal value is only the info-network
  history record - not a better decision. Paid information that cannot change a
  decision the free option already enables is a weak purchase.
- **Exact fix:** either make the free walk materially coarser/bounded (e.g. no
  economic-threshold verdict, or a per-day limit) so the paid visit buys a real
  decision improvement, or remove the paid tool and price the walk. Document the
  intended difference in `lat.md`.
- **Positive regression scenario:** a paid visit yields a sharper treatment verdict (lower uncertainty / sensor-scaled error) than the free walk on the same field and day.
- **Negative regression scenario:** both still write a gate-satisfying record with a stable profile id.

## IR-02 - Medium - The settled strip-trial variety decision has no consumer

- **Evidence class:** source-verified.
- **Where:** `stripTrialVarietyDecision`
  (`src/farmbench/engine/strip-trials.ts:248-271`) is computed in
  `settleStripTrialsNight` (326-395) and written to `state.stripTrials`
  (357-390). The only reader of `state.stripTrials` is the invariant hub
  (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:74`).
  Seed purchase takes a caller `varietyId` but does not consult the mirror
  (`src/farmbench/tools/registry/inputs.ts:187-260`).
- **Why:** a multi-year, paid experiment ends with a state-derived recommendation
  that nothing acts on - the exact "estimate sits in data" failure. Only agent
  reasoning bridges it, and the mirror is invisible in any tool.
- **Exact fix:** surface `state.stripTrials.varietyDecision` in `get_trial_results`
  and let `buy_seed`/planting accept a `trialId` that resolves the winning
  variety (or publish it as the default recommendation), with an explicit
  enabling tool.
- **Positive regression scenario:** after a high-confidence settlement, the trial readout names the winning variety and a seed purchase can consume it by trial id.
- **Negative regression scenario:** low-confidence trials still yield no variety recommendation.

## IR-03 - Low - The same trials are persisted in two shapes (`info.stripTrials` and `state.stripTrials`) with no reconciliation

- **Evidence class:** source-verified.
- **Where:** `run_strip_trial` appends to both
  (`src/farmbench/tools/registry/info-economy.ts:1003-1010`);
  `settleStripTrialsNight` updates the info records and mirrors into
  `state.stripTrials` (`src/farmbench/engine/strip-trials.ts:326-395`);
  `toStripTrialState` converts one shape to the other
  (`src/farmbench/tools/registry/info-records.ts`).
- **Why:** two authorities for the same experiment can drift (the mirror is
  capped at `MAX_STRIP_TRIALS` on the info side but appended without pruning in
  `run_strip_trial`), and readers use different stores
  (`get_trial_results` reads info; invariants read the mirror).
- **Exact fix:** make one store authoritative and derive the other on read, or
  reconcile both in the Night settlement with a test.
- **Positive regression scenario:** after settlement both stores report the same status/estimate for a trial id.
- **Negative regression scenario:** existing trial tests keep passing.

## IR-04 - Low - The value readout prices only existing trials, not a new trial design

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/info-value.ts:207-213` maps
  `info.stripTrials`; the design cost formula is
  `stripTrialCostCents(acres, replicates)` (`src/farmbench/engine/strip-trials.ts:59-71`).
- **Why:** before the first trial the agent sees no price for `run_strip_trial`, and the advertised cost does not respond to replicates/years, so it cannot budget the experiment it is about to buy.
- **Exact fix:** publish a `designs` table (replicates x years x acres) computed from `stripTrialCostCents`/`stripTrialOwnerHours`, with `enablingTool: 'run_strip_trial'`.
- **Positive regression scenario:** the readout quotes the same cost the trial tool charges for a given design.
- **Negative regression scenario:** existing trials still list their actual cost.

## Notes (not findings)

- Subscriptions can be cash-positive after a single covered advice visit (market_news 24,000 vs analyst 50,000), and they tighten real advice noise - the clearest positive-ROI purchase path (stage 6).
- Sensor tightening does not buy information the agent lacks for irrigation, because exact field moisture is already public (`src/farmbench/tools/registry/observe.ts:394`); see the owned-sensor audit SN-04. Kept as an ROI input, not re-litigated here.
- A one-year strip trial started after day 300 cannot settle inside a 365-day run (`STRIP_TRIAL_PLANNED_HARVEST_DAY` = 300, `strip-trials.ts:37-46`).
- The A/B seasons were not run: **not re-probed**.
