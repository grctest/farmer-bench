# Stage 2 — Skill gating

Verdict: **Partially functional**. Skill is state-derived (caller `skill`
ignored), floors per procedure exist, and rejection names real enabling tools;
but omitting `operatorId` grants owner skill 1.0 + qualification for free, so
the workforce path is optional, and qualification is only enforced for
`dehorn`/`castrate`.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock` routine actions (operatorId?) | order 81 `M/A/E` | `routineProcedureHusbandry` → `applyRoutineProcedure` | skill/qualification gates before any posting | n/a (sync) | workers, seams, certifications | rejection `enablingTool` | none on rejection | `tools/livestock/registry-livestock-husbandry.ts:1393-1419`; `engine/routine-husbandry.ts:125-180,233-244` | Partial |
| `train_worker` | labor-training | skill +0.1, 12500?c-class cost (tool desc) | worker.skill up (cap 2.0) | no | `labour.workers[].skill` | tool result | fee posted by handler | `tools/registry/labor-training.ts:26-31` | Pass |
| `manage_workforce` actions specialty/certify | workforceToolEntries | `setWorkerSpecialty`, `attemptCertification` | seam specialty; seeded exam (`livestock_safety` in `CERT_EXAM_IDS`), cooldown 7d, ≤12 attempts | no | `workerSeams`, `worker.certifications` | result codes | exam fee 6000c on attempt | `tools/registry/workforce.ts:37,216,265`; `engine/workforce.ts:938-1009,1111-1116` | Pass |
| Owner/empty operator | engine rule | `routineOperatorSkill`/`routineProcedureQualified` return owner authority | — | — | — | — | owner labour unpriced here | `engine/routine-husbandry.ts:117-135,165-180` | Partial — RP-G2 |

## Trace

- Floors (`ROUTINE_PROCEDURES`, routine-husbandry:39-102): dehorn 0.6,
  castrate 0.5, tag_id 0.3, hoof_trim 0.6, dental 0.7, pen_cleaning 0.3.
  Handler derives skill via `routineOperatorSkill(state, operatorId)`
  (husbandry:1394) and echoes caller `skill` in `ignoredArgs` (1395) — caller
  inflation impossible (prompt-note fix confirmed). `fallbackArgKeysFor`
  filters `skill` for manage_livestock (`input-schema-fallbacks.ts:982`).
- Qualification (`routineProcedureQualified:165-180`): only `dehorn` and
  `castrate` require `livestock_safety` certification **or** `stockperson`
  specialty seam; `hoof_trim`/`dental`/`tag_id` need skill only — a hired
  hand with skill 0.7 and neither credential can perform dental work.
  `setWorkerSpecialty` requires skill ≥ specialty floor 0.5
  (`workforce.ts:949-951`); exam pass grants cert with seeded roll + retry
  cooldown (964-1009). Enabling paths are real ✓.
- Rejection recovery (husbandry:1412-1416): `OPERATOR_NOT_QUALIFIED` →
  `manage_workforce`; `SKILL_TOO_LOW` → `train_worker` (both registered
  tools, grep-verified). Prompt-note fix confirmed.
- **Owner bypass (RP-G2, Medium):** `operatorId` empty or `ORG_OWNER_ID`
  returns skill 1 and qualified=true (125-135, 169) with no wage (contrast
  `husbandry_task` chore binding). The rational agent never hires for
  procedures; workforce spend is dead weight for this persona. Owner-injury
  dispatcher gate bounds the worst case (lat `tools.md` dispatcher order),
  but a healthy owner is universally qualified.
- Named-worker availability: `routineOperatorSkill` reads skill even for
  absent/resting workers (find → skill, no `workerAvailable` check in the
  routine path; contrast `stockOperatorQualified:144-162` used by chores).
  A named off-shift worker’s skill still passes the floor. Medium-Low.

## Gates

Reachable: Partial (owner door always open). Executed ✓ (gates pre-posting).
Effective ✓ floors. Observable: Partial (no operator-readiness surface, stage 1).
Recoverable ✓ (`train_worker` / `manage_workforce` named, registered, live).
