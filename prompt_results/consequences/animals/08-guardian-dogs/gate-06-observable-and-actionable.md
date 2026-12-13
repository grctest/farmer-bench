# Gate 6 — Observable and actionable

**Verdict: pass with the single-code and liability-readout caveats (source-verified).**

| Cause | Surface | Enabling tool | Source |
|---|---|---|---|
| Due walk / yard chores | `speciesChoreAlerts` and `speciesChoreProjection` | `perform_species_chore choreId=...` or `register_species_detail` | `species-husbandry.ts#speciesChoreAlerts` (:657) |
| Bad yard / missing assignment | yard-siting alert | `repair_yard`, `water_yard`, then `manage_predation action=assign_guardian` | `species-husbandry.ts` (:704-731) |
| Care neglect | `get_herd_status` → `careStatus.reasons` | `manage_livestock action=feed` | `care.ts#careStatus` |
| Predation risk / protection effect | `predationRiskView` (band, controls, guardian efficacy, avoided risk) | `manage_predation` | `predation.ts#predationRiskView` |
| Kill / injury | `PREDATION_EVENT`, kill/injury alerts | install control / treat | `predation.ts#predationAlerts` |
| Dead stock | `DEAD_STOCK_OVERDUE` with deadline hours | `manage_predation action=dispose` | `predation.ts#deadStockDisposalGate` |
| Bite liability | `get_owner_status` → `guardianDisposition`, `guardianBiteProbability`, `guardianLiabilityCents` | avoid handling, rest owner, reassign? | `wellbeing-system.ts` (:428-450) |
| Assignment refusal | `GUARDIAN_NOT_LIVE`, `GUARDIAN_UNHEALTHY`, `GUARDIAN_WALK_STALE`, `RECORD_CAP_EXCEEDED`, `NOT_A_GUARDIAN_DOG` | walk / water / repair / assign | `predation.ts#assignGuardian` (:322-340) |
| Welfare | `herdWelfare` band in status | care, density, facilities | `livestock-welfare.ts#herdWelfare` |

Caveats: (1) `assign_guardian` collapses bad-yard, stale-water and stale-walk into `GUARDIAN_WALK_STALE`, and the yard alert does not mention the 2-day water freshness window (GD-06). (2) The projected `guardianLiabilityCents` is a flat figure when probability > 0.01, while the Night poster fires from an incident record, so the readout is not a promise of a posting (GD-02). (3) No alert names the missing `manage_predation action=register` step on the dog (GD-04).

Evidence class: source-verified; no runtime probe.
