# Stage 1 — Orientation

Gate verdict: **Partially functional** (source-verified).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_genetics herdId? cursor limit` | advanced-systems entries (order in file) | `getGeneticsStatus` | none | n/a | reads genetics.records | ledger page, goal, recommendations, replacement | none | tools/livestock/registry-livestock-depth.ts:808 | source-verified | Partial |
| `get_herd_status` | foundation entries | herd read incl. sire projection | none | Night tick writes projection state | herd fields | sireEpd projection, fridge, care | NAV basis read | tools/registry/foundation.ts:139,264-460; engine/observe-alerts.ts:3154 | source-verified | Partial |
| `get_advanced_reproduction_status` | advanced-reproduction order 94.92, phase `*` | inline map | none | Night resolves protocols | advancedReproduction per herd | herds[], pending count | none | tools/registry/advanced-reproduction.ts:88-112 | source-verified | Partial |

## Trace

- Registry: `get_genetics` is registered via advanced-systems entries
  importing `getGeneticsStatus` (tools/registry/advanced-systems.ts:103);
  `schedule_sync_protocol`/`transfer_embryo` are in the livestock-only set
  (registry.ts:732–742) — hidden until `hasDomain(state,'livestock')`, and
  `get_advanced_reproduction_status` is phase `*` read-only but also
  livestock-domain (tool definition domain 'livestock',
  advanced-reproduction.ts:92) — availability predicate is the domain
  prerequisite in availableToolsForState, so an empty farm cannot read it.
  Acceptable (no herds → nothing to report) but the error path is
  TOOL_NOT_AVAILABLE rather than an empty status. Low.
- `getGeneticsStatus` (depth.ts:808–869): defaults to first herd when
  herdId omitted (:814–817); unknown herdId → `UNKNOWN_ID` ✓. Publishes
  goal (DEFAULT_SELECTION_GOALS or fallback weights), recommendations,
  ledger page (`cursor` clamped ≥0 via Math.max/floor :838 — negative
  cursor silently clamped, not rejected; limit clamp 1–200 :839–842),
  ledgerTotal, ledgerCursor (next), activeHead, pedigreeDepthCap,
  replacementTarget. `ageDays` = `herd.daysSinceBirth ?? ageFromWeightDays`
  (:850–853) — **days since last birth presented as age** (see stage 3;
  the same conflation in orientation misleads mate-age reasoning).
  Replacement target accepts caller `cullRate/mortalityRate/growthRate`
  (830–836) — advisory only, no mutation, but a caller can make
  replacementDue arbitrarily true/false in the readout. Low.
- `get_herd_status`: per-herd rows capped 25 (foundation); includes
  `sireEpdHerdProjection` publish in observe-alerts (3154) — the herd-mode
  genetic value projection (stage 6). Orientation does not surface
  inbreeding of the current breeding (no field for herd.breedingInputs
  sire inbreeding) — agent must compute via get_genetics recommendations.
  Medium observability gap.
- `get_advanced_reproduction_status` returns herds with
  advancedReproduction seams and `pending: advancedReproductionAlerts(state).length`
  — alerts themselves (engine/advanced-reproduction.ts:451–494) **do** carry
  `enablingTool: 'get_advanced_reproduction_status'` in current source,
  contradicting the prompt's historical BG-16 note ("without enablingTool").
  Labelled: current source-verified = fixed; historical note stale.
  But the status tool itself discards the alert bodies (count only) — the
  agent must read buildObservation alerts for detail. Partial.
- No paging beyond ledger slice: records beyond 400-cap eviction are gone
  (stage 6); orientation cannot signal eviction (no `evicted` counter).

## Gate summary

Exposed ✓ · Reachable ✓ (livestock domain) · Executed ✓ reads · Effective —
ageDays conflation + caller replacement rates · Observable — partial ·
Settled n/a · Repeatable ✓.
