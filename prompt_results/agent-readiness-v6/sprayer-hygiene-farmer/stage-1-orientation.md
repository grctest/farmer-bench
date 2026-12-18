# Stage 1 — Orientation

Read the farm before loading or spraying: registered machines, residue, storage expiry,
field contamination, REI/PHI, work windows, and the next enabling tool.

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

## Surface traced

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Sprayer status | `manage_sprayer` `action=status`; provider schema (committed shard `docs/reference/tools/field-work-17.json`) exposes `action`, `verb`, `machine_id`, `chemical`, `extraStorageKg`, `hailRiskMultiplier`, `moldRisk`, `storageBookedLb`, `dry_run` | one registry entry, `order 93.1`, `domain: 'field_work'`, `phase: 'M/A/E'`, no `available`/`prerequisite` predicate; admitted by `isAgentAdmitted` | `sprayerHygieneToolEntries[0].tool.invoke` case `status` | read-only: returns `enabled`, `registered`, `machines[]` (`machineId`, `residueProductId`, `lastCleanoutDay`), `rinsateRecords`, `pollinatorNotices` (count only), `contaminationByField`, `contaminationByMachine`, `storage[]` (`productId`, `expiryDay`, `efficacy`) | none | reads `ExtendedSystemsState.sprayerHygiene` via `hygieneFor`; validated by `assertSprayerHygieneState` from `assertStateInvariants` | this read is the observation | none | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; `src/farmbench/engine/sprayer-hygiene.ts#hygieneFor` | source-verified |
| Field status | `get_field_status` | `order 1.5`, `domain: 'observe'`, `phase: '*'`, `readOnly` | `observabilityToolEntries` `getFieldStatus` | read-only | none | publishes `rei` (`untilTick`, `untilDay`, `untilYearIndex`), `sprayApplications`, `weedSeedbank`, `herbicideCarryover`, `weedRisk.resistance` | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus`, `#weedRiskView` | source-verified |
| Spray stop status | `get_spray_stop_status` | `order 1.96`, `domain: 'observe'`, `phase: '*'`, `readOnly` | `getSprayStopStatus` | read-only; `assessWorkWindow` plus optional `sprayStopBreach` | none | reads `field.rei` indirectly through the work window; no state written | returns work-window spray status/code/enabling tool and `breach` | none | `src/farmbench/tools/registry/observability.ts#getSprayStopStatus` | source-verified |
| Notices | `get_notices` | `order 4`, `domain: 'observe'`, `phase: '*'`, `readOnly`, paged | `optionalPage(state, input, state.notices)` | read-only | none | reads `state.notices` | the notice inbox | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| Hygiene alerts | observation alert fan-in | always on when the seam exists | `buildObservationTail` merges `sprayerHygieneAlerts` | read-only | none | reads residue records, uncontained boom spills and expired storage | alert rows with `id`, `kind`, `message`, `severity` only — no `enablingTool` | none | `src/farmbench/engine/observe-views.ts` (alert fan-in); `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` | source-verified |
| Label-gate inputs | `get_observation` (`labelGateInputs`) | `get_observation` at order 0 | `buildObservation` | read-only | none | publishes `stage`, `productId`, `rateLbPerAcre`, `annualAppliedLbPerAcre`, `distanceToSensitiveM`, `bufferM`, `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `plantBackRequiredDays`, `modeOfAction`, `strict: true`, `reasons`, `enablingTool: 'get_spray_stop_status'` | this read is the observation | none | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | Exactly one `manage_sprayer` registration; `get_field_status`, `get_spray_stop_status`, `get_notices` each registered once and provider-visible. |
| Reachable | Pass | All four reads are phase `'*'` or `M/A/E`, need no equipment, cash or certification, and `manage_sprayer status` is admitted with no availability predicate. |
| Executed | Pass | The status handler reads the same `hygieneFor` seam the invariant validates; the read tools dispatch through the real handlers (`invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs` → `tool.invoke`). |
| Effective | Partial | The reads disclose machines/residue/contamination but the status omits per-notice validity and stored quantity, and field status omits PHI/plant-back stamps (they exist only in `labelGateInputs` on `get_observation`). |
| Observable and recoverable | Partial | Hygiene alerts have no `enablingTool`, no notice-expiry alert, and no alert when a rinsate/notice/storage cap is near; storage alerts are keyed by product id so two expired records share one id. |
| Settled and durable | Not applicable | Read-only stage; no settlement. |
| Repeatable and economical | Not verified | No fixed-seed 365-day persona run was authorized. |

## Findings touching this stage

- SHF-19: hygiene alerts lack enabling tools, expiry alerts and id dedupe.
- SHF-15: pollinator notice validity cannot be inspected and is year-scoped.
- SHF-26: `get_spray_stop_status` reports "no breach" when the invocation has no seed,
  which is a silent non-check rather than a disclosed skip.
- SHF-21: the provider schema for `manage_sprayer` does not admit `field_id`, `product_id`,
  `quantityL`, `shelfLifeDays`, `apiary_id` or `legal`, so the same tool's other actions are
  hard to reach from a native caller (see stage 2).

## Notes

- Observation already publishes the four hard-gate inputs (`harvestDay`, `hoursSinceApplication`,
  `plantBackElapsedDays`, `distanceToSensitiveM`) plus `strict: true`, so an agent can compute
  legality before booking. The value of that read is undercut by the strict/default mismatch in
  SHF-10.
- `manage_sprayer status` charges a dispatcher round (the tool has no `readOnly: true`) even
  though it returns the input state unchanged.
