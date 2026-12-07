# Causal-chain matrix

Run identity: seed 1, standard (realism_v1 where seams matter), full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730 days. No runtime probe; source-derived.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Healthy lot/herd/machine | Normal grade, no hold, serviceable | Ordinary wear/quality drift | Sibling lots share buyer and grading | Grade and history persist | Routine care | Status read | Market price | Balanced ledger; NAV | source-verified
Neglected action | Skip treatment / ignore wet lot / skip repair | Disease or moisture worsens; machine wears | Withdrawal-free spoilage; breakdown hazard | Cohorts, sibling lots, capacity | Conditions/stamps persist | Late treatment, drying, repair | Damage notice | Lower grade | Cost posts once | source-verified
Delayed action | Start a shop repair with parts absent | Cash debited; `outOfService`; `readyTick` | `repairPartsDelayDays`/downtime consume calendar time | Capacity slot lost | Job record persists | `complete_job` applies gain | Shop ready alert | Resale at pre-gain condition | Quote once at open | source-verified
Severe/repeated failure | Repeat contamination / repeat wet storage | Debit accumulates to cap; grade drops | Residual refusal at threshold | Every outlet refuses | Contamination map persists | Clean, re-sample, dispose | `RESIDUE_REFUSAL` with enabling tool | Refused or docked | Integer cents | source-verified
Cross-entity propagation | Clean machine A | A residue cleared | B's field debit remains | Sibling machine/field | `contaminationByMachine` persists | Clean B too | Residue notice | B's lot still discounted | Per-machine debit | source-verified
Year boundary | Carry hold, residue, wear, burst stamp across day 365 | New year index | Absolute-ordinal clocks continue | Next-season lots/machines | Grade/hold/repair history persists | Re-sample, repair | Hold notice | Post-recovery price | No silent clear | source-verified
Attempted recovery | Treat then sell during withdrawal | Treatment recorded | Withdrawal clock runs | Herd/lineage gate | `treatmentRecord` persists | Wait out withdrawal | Countdown | Sale blocked | No premium early | source-verified
Attempted bypass | Second claim / caller grade / lot split / donation / processing / forced sale | Caller grade ignored; lien guard | `isCustomWorkSettled`/`preventedPlantingPaidKey` block replay | All outlets | Markers persist | n/a | Refusal | No premium relabel | Exactly-once keys hold | source-verified
