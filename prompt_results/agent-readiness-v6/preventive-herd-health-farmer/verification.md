# Verification — preventive herd health (48)

Method: manual source trace (read/grep). No shell/tests/providers. Runtime
**not re-probed**. Note: one stage file was first written to a mistyped
folder (`prompt_results/agent-result-v6/...`); it was rewritten at the
correct path and the stray copy replaced with a pointer (no delete tool
was permitted). Canonical deliverables are all under
`prompt_results/agent-readiness-v6/preventive-herd-health-farmer/`.

## Trace chain verified

TOOL_REGISTRY → availableToolsForState (livestock prerequisite +
available predicates, herd-health.ts:30/60/144) → dispatcher validate/
normalize/invokeToolCore (dispatcher.ts:1362,1601; commit-on-nonOK :1743)
→ herd-health tool → runHealthDiagnostic → vaccinateHerd/recordTreatment/
recordCareTask → Night disease (livestock-tick.ts:1091) + fridge
(labor-system.ts:844 via runNightDomainPasses, owner-only :932, hired
:1425) → observation (get_herd_status fridge, herdHealthAlerts in
buildObservation) → ledger veterinary/cash → scoring herd value →
invariants (assertStateInvariants).

## Symbol existence (prompt §4)

All found: herd-health.ts#herdHealthToolEntries:20;
programme.ts#scheduleHealthProgramme:108, #dueHealthTasks:449,
#runHealthDiagnostic:211, #HEALTH_TASKS:24, #taskIsDue:423,
#healthProgrammeCoverage:488, #herdHealthAlerts:469;
livestock-disease.ts#vaccinateHerd:361, #vaccinationCoverageFor:97,
#programmeCoveragePct:167, #advanceHerdDisease:188;
vaccine-efficacy.ts#vaccineEfficacy:6; herd-work.ts#advanceHerdWorkNight:586,
#herdWorkFor:106, #herdWorkAlerts:602; routine-husbandry.ts#routineOperatorSkill:125;
care.ts#recordCareTask:517, #careStatus:402, #herdIsNeglected:456;
call-vet.ts#callVetLivestock:22; sale-gate.ts#livestockSaleGate (consumed
in tick/depth paths, codes :67–81); livestock-health.ts#healthCoverageRiskFactor:246.

## Caller checks

- advanceHerdWorkNight ← labor-system.ts:844 only ✓ (Night, both labour paths)
- advanceHerdDisease ← livestock-tick.ts:1091 only; **no** coveragePct/
  vaccineEfficacy override passed → per-herd fallback + stored efficacy ✓
- healthProgrammeCoverage ← herd-health.ts:160 only (display) ✓ PHH-E
- vaccineEfficacy ← programme.ts:333, animal-care.ts:547, herd-work status :233 ✓
- recordCareTask in call-vet.ts ← **none** (PHH-C) ✓
- derivedFec ← registry/herd-work.ts:179 (FEC consumer) ✓

## Docs read

Prompt §1 selective: livestock-systems.md (Preventive herd health :133–141,
Disease :19–49, Herd-work :193+), livestock.md (detail context),
compliance-trade.md (food-safety sale gates context), tool-catalog.md:23 /
tool-plumbing.md livestock sections, README.md, CHANGELOG.md (Unreleased;
line31 vet-fee ledger fix noted). lat locate: no matches; direct reads.
lat.md/agent-readiness.md etc. absent under lat.md/ in this checkout.

## Not verified

- Runtime outcomes; powerAvailable internals (name-verified);
  recordTreatment dedupe semantics; pregnancy_check husbandry action body
  (name-verified only); finance posting of payroll-style penalties (n/a here).
- Historical PHH-4/PHH-6: current source shows skill derived from state
  (PHH-4 mechanism present) and TASK_NOT_DUE exists (PHH-6 mechanism
  present) — but both are bypassable as findings PHH-A/F describe; the
  historical IDs are not reused as current verdicts.
