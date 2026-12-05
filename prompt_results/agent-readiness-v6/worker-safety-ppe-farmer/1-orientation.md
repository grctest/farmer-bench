# Stage 1 — Orientation

Gate verdict: **Partially functional** (source-verified).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_safety_status` | order 56, observe, phase `*` | inline in observeToolEntries | none (read) | n/a | reads `state.safety.incidents`, labourCompliance.wellbeing | this tool; recentNotices filter | none | tools/registry/observe.ts:1449 `observeToolEntries` | source-verified | Observable w/ defects |
| `get_labour_compliance_status` | order 98, compliance, `*` | inline | none | advances via Night (stage 6) | filings, ppe, obligations | this tool incl. liabilityPreviews | previews only | tools/registry/compliance.ts:899 | source-verified | Pass |
| `get_wellbeing_status` | order 58, observe, `*` | `ownerStatusPayload` | none | Night wellbeing (stage 4) | wellbeing, ownerInjury, ownerLifecycle | this tool | none | tools/registry/observe.ts:1501 | source-verified | Pass |
| `get_bin_safety_status` | order 59.96, storage, `*` | inline, weatherForRunDay | none | n/a | per-lot moisture/temp/humidity | lots[] w/ enablingTool | none | tools/registry/infrastructure.ts:449 | source-verified | Partial |
| `get_observation` | order 0 | `buildObservation` | none | n/a | notices/alerts | primary surface | none | engine/observe.ts#buildObservation | source-verified | Pass |

## Trace

- Registry: `TOOL_REGISTRY` (tools/registry.ts:584) dedupes by name at
  construction (line 643–649 throws on duplicates); `providerVisibleTools`
  (771) = non-placeholder; `availableToolsForState` (745) filters phase +
  `available`/`prerequisite` + livestock-only set. None of the four reads is
  livestock-gated, so an empty farm can orient. **Exposed/Reachable pass.**
- Dispatcher: `invokeToolCore` (runner/dispatcher.ts:1051) validates schema
  (1362–1373), then `tool.invoke` (1601); non-OK handler state is still
  committed (1743 `session.run = nextRun`) except invariant rejection
  (1673–1690) — reads are unaffected either way. **Executed pass (reads).**
- `get_safety_status` (observe.ts:1455) publishes `hazards` (incident count),
  required certs, per-worker certs filtered to `SAFETY_CERTIFICATIONS`,
  heatFactor, strainExposure per worker, and `enablingTool: 'buy_ppe'`.
  Defects:
  - `ppeStock` reads `state.safety.ppeStock` (1456–1459); the only writer of
    `state.safety` found is `recordSafetyIncident`
    (engine/safety.ts:215 `safety: { incidents }`), which drops/never sets
    `ppeStock`. Source-verified: the field is always 0 on this path, while the
    real allocation is available via `ppeStatus(state).factor` (1460) and
    `get_labour_compliance_status`. A PPE-stocked farm reads `ppeStock: 0`.
  - Heat uses `dailyWeather(seed, clock.day).tMaxC` (1461–1464), ignoring
    `state.climate` and `yearIndex`, whereas the Night worker roll uses
    `weatherForStateRead({seed, climate, yearIndex, day})`
    (engine/labor-system.ts:1106) and the bin read uses `weatherForRunDay`
    with climate/year (infrastructure.ts:464). Orientation heat can disagree
    with settlement heat. Medium.
  - No filing deadlines here (delegated to labour compliance status — fine),
    no fatigue/injury capability blocks beyond wellbeing tool (acceptable split).
- `get_labour_compliance_status` (compliance.ts:907) returns requirements,
  filings, raw ppe lines, `ppeAllocation` (eligible/allocated per line),
  `ppeHazardFactor`, and per-filing liability previews — the best orientation
  surface in this stage. **Pass.**
- `get_bin_safety_status` (infrastructure.ts:455): unknown `lotId` yields an
  empty `lots` array with code OK (no UNKNOWN_LOT), and the row omits the
  oxygen/harness/observer gates entirely (`binSafetyStatus`,
  engine/bin-entry.ts:220 returns only dust/fire fields). An agent cannot
  pre-check confined-space readiness from orientation. Medium (see findings).
- `get_wellbeing_status` delegates to `ownerStatusPayload`
  (engine/wellbeing-system.ts) — fatigue/stress/sleep/health/availability;
  capability blocks surface via dispatcher `OWNER_CAPABILITY_BLOCKED` with
  `expectedRecoveryDay` (dispatcher.ts:1229–1263). **Observable pass.**

## Gate summary

Exposed ✓ · Reachable ✓ · Executed (reads) ✓ · Effective — (read-only) ·
Observable — partial (ppeStock 0, heat authority mismatch, bin gates hidden) ·
Settled n/a · Repeatable ✓.
