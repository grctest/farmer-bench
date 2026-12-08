# Field worker findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were established in this
source-only pass. Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365.

Summary: **Critical 0 · High 0 · Medium 0 · Low 4** (unchanged by the enhancement pass).

---

## FLD-01 (Low) The "14-day ramp" is conditional and can be 16 days

- **Evidence class:** source-verified.
- **Exact source:** `onboardingRampDays` (`engine/labour-ramp.ts:54-64`) returns 0 once
  `worker.skill >= 0.8`, and adds `ONBOARDING_RAMP_PEAK_EXTRA_DAYS = 2` during
  planting/harvest/calving. The default hire skill is 1 (`tools/registry/labor.ts:416`).
- **Re-verified:** `src/farmbench/engine/labour-ramp.ts:54-64` (`:58` skill cutoff, `:60-63` peak
  extra days), `:5`/`:20`/`:23` constants; default `requestedSkill = 1` at
  `src/farmbench/tools/registry/labor.ts:416` (source-verified).
- **Why it matters:** the documented flat "14-day ramp" is really "up to 16 days, and none at all
  for a skilled hire". An agent budgeting a fixed 14 days will be wrong in peak phases and will
  over-budget for default-skill hires.
- **Exact fix:** either document the conditional 14–16 window and the `skill >= 0.8` cutoff, or
  make the ramp depend on elapsed hire days alone (remove the skill cutoff) if the intent is a
  fixed onboarding period.
- **Regression scenarios:**
  - *Positive:* a skill-0.5 hire during planting shows 16 ramp days remaining on day 0.
  - *Negative:* a skill-1.0 hire shows 0 ramp days and 1.0× hours factor.

## FLD-02 (Low) `hireWorker`/`hireMarketCandidate` are not the hire action

- **Evidence class:** source-verified.
- **Exact source:** `hireWorker` is a pure append (`labour-management.ts:22-27`);
  `hireMarketCandidate` is a seeded candidate generator (`:717-770`). The default-role and
  validation logic live in the `hire_worker` tool handler (`tools/registry/labor.ts:319-727`).
- **Re-verified:** `src/farmbench/engine/labour-management.ts:22-27`, `:717-770`;
  `src/farmbench/tools/registry/labor.ts:319-727` (handler ends at `:727`; role default `:340`,
  skill range `:423-429`, wage bands `:432-484`) (source-verified).
- **Why it matters:** the design text says to verify default-role creation "in
  `hireWorker`/`hireMarketCandidate`"; those symbols cannot establish it, so an agent following
  the citation would miss the real gate.
- **Exact fix:** cite the `hire_worker` handler as the authority for role defaulting and wage/skill
  validation, and describe `hireWorker` as an append helper.
- **Regression scenarios:**
  - *Positive:* a `hire_worker` call with no role creates an `operator` with a validated wage.
  - *Negative:* `hireWorker` called directly with an out-of-band wage does not validate (documents
    where validation actually lives).

## FLD-03 (Low -> Low, scope corrected) Specialty "requirements" are hard gates only for `stockperson`

- **Evidence class:** source-verified.
- **Exact source:** `SPECIALTY_TASK_REQUIREMENTS` (`task-assignments.ts:453-465`) maps e.g.
  `harvest_support: 'machine_operator'`, but `planChore` only hard-rejects when the requirement is
  `stockperson` (`:852-870`); other entries are consumed by `specialtySkillFactor` for grading
  (`:471-480`).
- **Correction:** "only `stockperson`" is incomplete. `spray` is also hard-gated on its specialty:
  `TASK_KIND_SPECS.spray.requiredCertifications = ['sprayer_applicator', 'wps_handler']`
  (`src/farmbench/engine/task-assignments.ts:114-120`) and the certification branch rejects when
  `assignedSpecialty !== requiredSpecialty` (`:873-892`). The grade-only entries are the
  remaining mapped kinds (`harvest_support`, `ditch_mowing`, `milking`, `flower_cut`) via
  `specialtySkillFactor` (`:471-480`).
- **Why it matters:** the name suggests all mapped specialties are required; in fact a field worker can take harvest support without the machine_operator specialty (only a grade penalty), while spray requires both the specialty and the certs.
- **Exact fix:** document explicitly that `stockperson` is always a hard gate and `spray` is hard
  gated together with its certifications, while the other mapped specialties grade only; or
  enforce the mapped specialty for the others too if that is the intent.
- **Regression scenarios:**
  - *Positive:* a non-stockperson is refused a `night_check` chore; a non-spray_hand without certs is refused a spray chore.
  - *Negative:* a non-machine_operator is allowed `harvest_support` but graded lower.

## FLD-04 (Low) Night helpers cited as source symbols are module-private

- **Evidence class:** source-verified.
- **Exact source:** `rollInjury` (`engine/labor-system.ts:211-276`), `rollWorkerIllness`
  (`:282-310`), `runNightDomainPasses` (`:487-525`) are not exported.
- **Re-verified:** `src/farmbench/engine/labor-system.ts:212`, `:283`, `:487` - all plain
  `function` declarations with no `export` keyword (source-verified).
- **Why it matters:** stale citations to private symbols mislead tooling and agents.
- **Exact fix:** export them if they are a public seam, otherwise update the citations.
- **Regression scenarios:**
  - *Positive:* each cited symbol resolves after the fix.
  - *Negative:* a missing symbol is still reported.

---

## New findings (enhancement pass)

None. All field-worker stage claims were re-checked around their cited symbols and no additional
material defect was established.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| FLD-01 | Confirmed (source-verified) |
| FLD-02 | Confirmed (source-verified) |
| FLD-03 | Corrected (scope: `spray` is also hard-gated with its certs; severity unchanged) |
| FLD-04 | Confirmed (source-verified) |

Counts: confirmed 3 · corrected 1 · invalidated 0 · new 0. No severity changed. Runtime not
re-probed.
