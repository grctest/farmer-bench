# Stage 2 — Skill gating

**Question (prompt §3.2):** Trace state-derived operator skill, stockperson specialty, livestock-safety certification, and under-skilled rejection recovery.

**Stage verdict: Fully functional**, with one Low fringe defect (an unavailable or terminated worker still satisfies the qualification gate). Dispatcher behavior not runtime-probed.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | `manage_workforce` (hire/specialty/certify), `train_worker`, `hire_worker` are all registered, provider-visible, phase `M/A/E`. |
| Reachable | Pass | No hidden prerequisites: `manage_workforce` has no `available` predicate; `train_worker` needs an employed worker; `hire_worker` has a catalog pricing path. |
| Executed | Pass (static) | `routineProcedureHusbandry` calls `routineOperatorSkill` then `applyRoutineProcedure`; rejections return real codes and enabling tools. |
| Effective | Pass | Skill gates at `minSkill`; invasive `dehorn`/`castrate` additionally require certification or `stockperson` specialty. |
| Observable & recoverable | Pass | `SKILL_TOO_LOW` → `enablingTool: 'train_worker'`; `OPERATOR_NOT_QUALIFIED` → `enablingTool: 'manage_workforce'`. Both are registered tools. `readiness` observation publishes each hand's role/skill/certifications. |
| Settled & durable | Pass | `train_worker` skill increment and `attemptCertification` pass/`workerSeams` persist on state. |
| Repeatable & economical | Pass | Rejections are non-destructive (state unchanged); training has a cost and skill cap; certification has seeded pass and retry cooldown. |

## Complete trace

- **Public tool / action / schema**
  - `manage_livestock` action `dehorn|castrate|tag_id|hoof_trim|dental|pen_cleaning`. Registered exactly once at `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81, name `manage_livestock`, domain `livestock`, action `manage`, phase `M/A/E`. `available: (state) => state.livestock.length > 0`, `prerequisite: 'livestock'`. Generated schema: `action` is a free-form `{type:'string'}` (`input-schema-fallbacks.ts#toolArgSchema L1846`); `operator_id` mirrors to `operatorId` via `TOOL_ARG_ALIASES` (`registry-types.ts:281`); caller `skill` is filtered from the provider schema (`fallbackArgKeysFor` L1417) and echoed in `ignoredArgs` by the handler (L1424). **source-verified**
  - `manage_workforce` — `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` order 98.1, name `manage_workforce`, domain `labor`, action `manage_workforce`, phase `M/A/E`; cases `hire`, `specialty`, `certify`, `status` (L53-283). **source-verified**
  - `train_worker` — `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries` order 95, phase `M/A/E`; description states `$125 cost and +0.1 skill (cap 2.0)` and that certification requires `manage_workforce action=certify`; registered and used as the `SKILL_TOO_LOW` enabling tool. **source-verified**
- **Handler / engine mutation**
  - `registry-livestock-husbandry.ts#routineProcedureHusbandry (L1382-1466)`: `operatorId = stringArgAny(input,'operatorId','operator_id')` (L1422); `skill = routineOperatorSkill(state, operatorId)` (L1423); caller `skill` ignored (L1424).
  - `engine/routine-husbandry.ts#routineOperatorSkill (L132-142)`: owner/empty → `OWNER_ROUTINE_SKILL = 1` (L125); otherwise `state.labour.workers.find(id).skill ?? 0`. **Never reads caller input.** **source-verified**
  - `engine/routine-husbandry.ts#routineProcedureQualified (L171-187)`: owner/empty → true; hired worker must exist and carry either `livestock_safety` in `worker.certifications` OR `state.workerSeams[].specialty === 'stockperson'`. Applied only to `dehorn`/`castrate` at `applyRoutineProcedure` L246-251. **source-verified**
  - `engine/workforce.ts#WORKER_SPECIALTIES (L39-48)` includes `stockperson: {label:'Stock handling and health', minSkill:0.5}`; `ROUTINE_HUSBANDRY_SPECIALTY='stockperson'`, `ROUTINE_SAFETY_CERTIFICATION='livestock_safety'` (`routine-husbandry.ts:128-129`). **source-verified**
  - `engine/workforce.ts#setWorkerSpecialty (L991-1011)` checks employment and the specialty's skill floor; `attemptCertification (L1032-…)` charges a seeded exam on `labour.cert`, grants the certificate on pass, and enforces `CERT_RETRY_COOLDOWN`. **source-verified**
- **Dispatch validation / normalization** — `runner/dispatcher.ts#invokeToolCore (L1084,1361-1362)` applies `normalizeToolArgKeys` then `validateToolArgs` before `tool.invoke`; `registry-types.ts#normalizeToolArgKeys (L354-…)` copies `operator_id` → `operatorId` without deleting the snake key. **source-verified**
- **Observations / alerts** — `lat.md/tools.md#Observations` documents a `readiness` view with each hand's role, skill, fatigue and certifications; rejection codes `SKILL_TOO_LOW`/`OPERATOR_NOT_QUALIFIED` carry enabling tools at `registry-livestock-husbandry.ts:1441-1445`. **source-verified**
- **Ledger settlement** — the enabling actions themselves settle cash: `train_worker` debits training cost; `attemptCertification` posts exam fee via ledger; the procedure posts its own cost (see stage 3). **source-verified**
- **Scheduler / Night** — no scheduler path for skill changes; `train_worker` and `certify` are synchronous mutations, which is appropriate for individual paid actions. **source-verified**

## Evidence matrix

| Claim | Class | Source symbol / line | Result |
|---|---|---|---|
| Skill is state-derived; caller `skill` ignored | source-verified | `routine-husbandry.ts:132-142`; `registry-livestock-husbandry.ts:1422-1424`; `input-schema-fallbacks.ts:1417` | Confirmed (RP-01 sub-item resolved) |
| `stockperson` specialty satisfies invasive gate | source-verified | `routine-husbandry.ts:171-187`; `workforce.ts:39-48,991-1011` | Confirmed |
| `livestock_safety` cert satisfies invasive gate | source-verified | `routine-husbandry.ts:181-182`; `workforce.ts:1020-1022,1032-…` | Confirmed |
| Rejection names real enabling tools | source-verified | `registry-livestock-husbandry.ts:1441-1445`; `labor-training.ts:26`; `workforce.ts:37` | Confirmed |
| Owner path exempt from skill/qualification | source-verified | `routine-husbandry.ts:125,136,155,176` | Confirmed (by design) |
| Hired qualification ignores availability/employment | source-verified | `routine-husbandry.ts:171-187` vs `151-169` (`stockOperatorQualified` checks `workerAvailable`) | Confirmed → RP-NEW-02 |

## Relevant findings

- RP-NEW-02 (Low) — qualification gate omits `workerAvailable`/employment check.
- RP-01 (resolved, historical) — caller-`skill` filtering and `SKILL_TOO_LOW` enabling tool confirmed fixed; see `findings-and-fixes.md`.
