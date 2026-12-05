# Verification — worker safety PPE (46)

Method: manual source trace only (read/grep/lat_locate). No shell, tests,
lint, scripts, or providers run. Runtime **not re-probed**; no finding below
claims a dispatcher path succeeds at runtime — defects are source-proven
(dead writers, divergent handlers, missing validation), which source-only
audit can establish.

## Trace chain verified

TOOL_REGISTRY (tools/registry.ts:584, duplicate-name throw :641–650) →
providerVisibleTools (:771) / exportToolSchemas (:837, closed schemas) →
availableToolsForState (:745; livestock-only set contains none of this
persona's tools; rest_worker/rest_until_fit use `available` predicates) →
validateToolArgs + normalizeToolArgKeys in invokeToolCore
(runner/dispatcher.ts:1362–1373) → tool.invoke (:1601) → handlers →
engine → Night (createLaborSystem/runNightDomainPasses,
labor-system.ts:818–856, 922–951, 1423–1426) → observation
(get_safety_status et al.) → ledger (postLedgerEntry) / scoring
(herd valueCents sum, scoring.ts:592) → invariants (assertStateInvariants,
invariants.ts:118 incl. assertBinEntryState :205).

## Symbol existence (named in prompt §4 — all found unless noted)

- registry.ts#TOOL_REGISTRY/providerVisibleTools/availableToolsForState/
  exportToolSchemas ✓; dispatcher.ts#invokeToolCore ✓ (prompt name
  `invokeTool` is the exported wrapper family; core traced at :1051).
- workforce.ts#attemptCertification ✓ :964; safety.ts#evaluateWorkSafety ✓ :71;
  labour-compliance.ts#buyPPE ✓ :466, #ppeHazardFactor ✓ :173,
  #fileLabourFiling ✓ :247, #advanceLabourComplianceNight ✓ :355.
- safety-system.ts#safetyIncidentRate ✓ :7, #heatInjuryFactor ✓ :73,
  #ergonomicInjuryRate ✓ :24; labor-system.ts#rollInjury ✓ :235 (file-local),
  #advanceOwnerWellbeingTick ✓ :437 (file-local wrapper exists).
- bin-entry.ts#performBinEntry ✓ :160, #recordBinEntry ✓ :270,
  #assertBinEntryState ✓ :361; storage.ts enterBin ✓ :711;
  operations.ts bin_entry ✓ :616.
- labour-management.ts#workersCompPremiumCents ✓ :792,
  #workersCompClaimCents ✓ :804.
- productivity-opportunities lever (WSP-7 historical): **not verified** —
  grep overshot; left open.

## Caller checks (grep, source-verified)

- ppeHazardFactor consumers: labor-system :411, machinery-system :438,
  dispatcher :245, activation :508, compliance status :915.
- advanceLabourComplianceNight caller: labor-system :853 only (Night) ✓.
- consumeOwnerExposure caller: labor-system :612 ✓.
- binEntrySafety writers: **none found** (WSP-A).
- safety.ppeStock writers: **none found** (WSP-D).

## Docs read

Prompt §1 lat list (selective offsets): environmental-systems.md (Worker
safety :41–47), compliance-trade.md (Employment compliance and PPE :73–79),
livestock-systems.md (health/genetics context), machinery-labor via prompt
focus (traced in code), tool-catalog.md, tool-plumbing.md, README.md,
CHANGELOG.md (Unreleased, lines 1–48). `lat locate` returned no matches for
the queried headings; direct reads used instead.
Note: lat.md/agent-readiness.md, remediation-state.md, and
code-quality-improvements.md named in prompt §1 do not exist directly under
lat.md/ in this checkout (glob: no agent-readiness*.md) — recorded, not invented.

## Not verified

- Runtime behaviour of any path (not re-probed by instruction).
- finance-night payroll penalty posting authority (comment-claimed).
- fatigue recovery rate in labour.ts Night (description-only).
- WSP-7 opportunity-catalog lever (above).
