# Findings and fixes

Severity scale: **High** = an agent can make a wrong irreversible decision now;
**Medium** = guarantee is unverified or the policy is inconsistent; **Low** = latent or
cosmetic inconsistency. Every finding cites a source symbol and its live-caller chain; no
runtime probe was executed (`prompt_results/_rerun/RULES.md`).

## F1 (High) — `delayed` hides live alerts and keeps expired ones

**Evidence.** `runner/observability.ts#applyObservability` (lines 226-230) keeps an alert
when `expiresAtTick === undefined || expiresAtTick <= observation.tick`. Live alerts
(`expiresAtTick > tick`) are removed; expired alerts remain and carry no staleness marker
(`engine/observe.ts#AlertObservation` has no `expired` flag). Caller chain:
`providers/prompt.ts#buildDayPrompt` → `applyObservability`; and
`runner/dispatcher-transcript.ts#observationWithSessionContext` → `applyObservability` for
`get_observation`.

**Impact.** At the `delayed` level an agent loses exactly the alarms that still need
action (incidents with deadlines, work-order alerts) while seeing stale ones as if current.
`providers/prompt.ts:537-553` records the hidden critical alerts only in the
`PromptWindow` metadata, which is not part of the prompt text.

**Fix.** In `applyObservability`, for `delayed` filter by record age (e.g. keep alerts whose
creation/deadline day is before today) instead of by expiry inversion, keep unexpired
critical alerts with a `delayed: true` label on `AlertObservation`, and add
`expired?: boolean` when an alert is past `expiresAtTick` so stale rows are self-describing.
Add a unit case in `tests/unit/runner/agent-surface.test.ts` asserting a live alert survives
and an expired one is labelled.

## F2 (High) — Two divergent fidelity policies for the same level

**Evidence.** `runner/observability.ts#applyObservability` and
`#applyAgentObservability` implement different semantics:

| Level | `applyObservability` (get_observation/prompt) | `applyAgentObservability` (other reads) |
|---|---|---|
| delayed | filters alerts by expiry; clears postings/events | leaves alerts; strips current-day notices/postings/events/transcript/activity |
| missing | drops fields/herds/workOrders/notices only | drops any array under `MISSING_RECORD_KEYS`, including alerts, inventory, deadlines |
| noisy | transforms fields/herds + ambiguous alert | scales only `NOISY_NUMERIC_KEYS` object values |

Callers: `providers/prompt.ts#buildDayPrompt`, `runner/dispatcher-transcript.ts#observationWithSessionContext`,
`runner/play.ts#playBriefing`. The doc comment at `observability.ts:338-340` claims the
generic path uses "the same deterministic observability policy".

**Impact.** The same agent at the same level gets contradictory views depending on which
read tool it uses (e.g. alerts visible in `get_observation`, gone in another read at
`missing`), which undermines the fidelity model and can change decisions.

**Fix.** Extract one policy core (level → per-record-class decision: noise magnitude,
delay predicate, missing draw) and have both entry points consume it, differing only in
schema adaptation (main observation fields vs arbitrary JSON leaves). Pin the shared table
with a unit test that runs both transforms at each level over one fixture and asserts the
per-class outcomes agree.

## F3 (Medium) — Fidelity knobs in run config are dead records

**Evidence.** `engine/run-config.ts#resolveRunConfig` writes `noisePct`, `delayHours`,
`missingRecordPct` and `ambiguousAlertPct` into `FarmState.runConfig`
(`engine/state/advanced-systems-state.ts:51-54`), and
`engine/state/invariants-advanced-systems.ts:425-428` validates them. No reader exists:
`applyObservability` uses hardcoded magnitudes (0.08 water, 0.03 GDD, 3 health points,
0.2 missing, 0.5 ambiguity at `observability.ts:104-158`, `168`) and `applyAgentObservability`
uses its own table (`NOISY_NUMERIC_KEYS`, `MISSING_RECORD_KEYS`). `delayHours` and the
delayed-level `ambiguousAlertPct` are never used at all.

**Impact.** Scenario/catalog configuration cannot tune fidelity; the persisted values
imply a control that does not exist, and the docs' published bands are hardcoded rather
than configured.

**Fix.** Thread the resolved run config into `ObservabilityOptions` (the dispatcher already
has `session.run.state.runConfig` at `runner/dispatcher.ts:480-483`) and use
`missingRecordPct/100`, `ambiguousAlertPct/100`, `noisePct/100` and `delayHours` in the
transforms; or delete the fields and their invariant checks if hardcoding is intended.
Add a test that two configs with different percentages produce different transforms.

## F4 (Medium) — No cross-level equivalence evidence; `missing` is unreachable via run config

**Evidence.** No test compares canonical state across levels; `tests/unit/runner/agent-surface.test.ts:171-210`
only checks determinism. `runner/scenario-library.ts:789-792` maps `missing` → `full`;
`engine/state/invariants-advanced-systems.ts:425-428` allows only three levels in run
config; `runner/results.ts:216-223` cannot represent `missing` in provenance. `missing` is
reachable only through `createSession` options (`runner/dispatcher.ts:480-483`) or provider
day options.

**Impact.** The central guarantee of this lens ("identical calls, identical canonical
state") is asserted by code structure but never demonstrated; `missing` cannot be part of a
persisted benchmark run even though it is a published level.

**Fix.** Add a scripted dispatcher test that runs one fixed call script at each of the four
levels and asserts equal cash/NAV and equal `stateHash` after normalizing `runConfig`.
Either admit `missing` to run config/provenance unions or remove it from
`OBSERVABILITY_LEVELS` and the provider options so the published surface matches reality.

## F5 (Medium) — Paid `get_advice` bypasses fidelity entirely

**Evidence.** `tools/registry/info-advice.ts:243` sets `readOnly: false`; `isReadOnlyTool`
honours it (`tools/registry-types.ts:128-131`); the dispatcher projects only read-only
results (`runner/dispatcher-transcript.ts:70`). The payload of this paid read is therefore
identical at `full`, `noisy`, `delayed` and `missing`.

**Impact.** The one read an agent pays cash for is exempt from the information-quality
model, so at low fidelity it is a full-truth oracle; conversely a policy that intends
"paid info is exact" is nowhere documented as an exemption.

**Fix.** Keep the cash charge as a mutation but project the advice content fields through
`applyAgentObservability` before returning them (or split the envelope into
`{charge, read}` and project `read`), and document the exemption in
`lat.md/providers.md#Fidelity and perturbation`.

## F6 (Medium) — `missing` leaves dependent fields pointing at dropped records

**Evidence.** `applyObservability` recomputes `fieldCount`, `workOrderIds`,
`workOrderCount`, `noticeCount` (`observability.ts:256-274`) but not `noticesDropped`,
`actionableNotices`, `settlementBasis.persistedIds`, `advisoryProjection.herdIds/fieldIds`
or `advisoryProjection.forecastFieldIds` (`engine/observe.ts:2312-2339`). `alerts` may also
name dropped work orders.

**Impact.** At `missing` the agent sees internally inconsistent ids/counts, which is exactly
the kind of quiet mismatch that causes a bad lookup or a missed deadline.

**Fix.** After filtering, recompute every count/derived field from the retained lists (or
strip the dependent ids with an explicit `droppedIds` disclosure). Add an invariant-style
unit test: every id referenced by a count/basis field at `missing` exists in the retained
records.

## F7 (Low) — Generic projection keeps stale totals and freezes its draws

**Evidence.** `applyAgentObservability`'s root note admits "sibling totals remain as
originally reported" (`observability.ts:455-461`). Its key is `${seed}:${context.key}`
without day/tick (`observability.ts:399-405`, `418-423`), so the same record is dropped (or
scaled) identically on every day, unlike `applyObservability`, whose `baseKey` includes
date/tick (`observability.ts:87-95`).

**Impact.** Long-horizon averaging cannot reduce the noise bias, and a missing record never
reappears, which may be intended ("per id") but is inconsistent with the main path and
undisclosed in the payload.

**Fix.** Include the observation clock in the projection key (pass `yearIndex/day/tick`
from the dispatcher, which already passes `currentDay/currentYearIndex`), and either
recompute totals or rename them (`reportedTotal`) so the staleness is explicit.

## F8 (Low) — `toolViewFor` ignores explicit `readOnly: false`

**Evidence.** `tools/registry.ts#toolViewFor` (line 1019) computes
`readOnly: tool.readOnly === true || tool.name.startsWith('get_')`, so `get_advice` is
reported read-only in `ToolView`, contradicting `isReadOnlyTool`
(`tools/registry-types.ts:128-131`) used by the dispatcher and reflection gate.

**Impact.** Latent: the only in-repo consumer checks the length of `toolViews()`
(`tests/unit/zz-todo-v3-contracts.test.ts:155`), but any external consumer (e.g. a UI that
uses `readOnly` to allow reflection calls) would mis-gate the paid read.

**Fix.** Use `isReadOnlyTool(tool)` inside `toolViewFor`, and add a parity assertion between
`toolViews().readOnly` and `isReadOnlyTool` for every registered tool.

## F9 (Low) — `delayed` does not withhold current-day transcript

**Evidence.** `applyObservability`'s delayed branch clears only `activity.postings` and
`activity.events` (`observability.ts:221-225`), while the dispatcher adds today's transcript
to `activity.transcript` immediately before the transform
(`runner/dispatcher-transcript.ts:83-94`). `CURRENT_DAY_KEYS` in the sibling transform
includes `transcript` (`observability.ts:283-289`).

**Impact.** Under `delayed` the agent still sees the current day's tool transcript, which
the "delayed by one day" model says should be withheld; this is a small hidden-truth leak
(tool outcomes of the current day) rather than a state leak.

**Fix.** Add `transcript` to the delayed branch's cleared activity fields (or filter
entries by day), and align the docs' delayed description in
`lat.md/providers.md#Fidelity and perturbation`.
