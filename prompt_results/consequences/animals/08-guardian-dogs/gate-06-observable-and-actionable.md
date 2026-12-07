# Gate 6 - Observable and actionable

Status/alerts must disclose cause, severity, affected ids, deadline and enabling tool in time.

| Trace item | Evidence |
|---|---|
| Yard siting | `speciesChoreAlerts` emits `species:<id>:yard_siting` with the missing flags and `enablingTool` `perform_species_chore choreId=repair_yard` or `manage_predation action=assign_guardian` (species-husbandry.ts:704-731). |
| Due / missed chores | Due and twice-overdue `walk_guardian_dogs` alerts with `choreId`, `dueDay`, `enablingTool` (733-762); Night `SPECIES_CHORE_MISSED` notices (979-1003). |
| Predation | `predationAlerts` surfaces bedding/pests/hygiene, undisposed carcasses with hours remaining, and recent kill/injury with enabling tools (predation.ts:849-949). `predationRiskView` exposes nightly risk, guardian efficacy and carcasses (452-477). |
| Bite liability | `get_owner_status` publishes `guardianDisposition`, `guardianBiteProbability` and `guardianLiabilityCents` (wellbeing-system.ts:425-450). **Mismatch:** the readout projects liability from `probability > 0.01`, while the Night poster fires only on a fire/spill incident + fresh walk (species-husbandry.ts:1405-1435). |

## Verdict: Partially functional
Yard, walk and predation observations are actionable with enabling tools and deadlines. The
bite-liability readout and the poster disagree (finding G2).
