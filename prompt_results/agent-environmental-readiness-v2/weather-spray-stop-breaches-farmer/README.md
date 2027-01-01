# Prompt: The weather-spray-stop-breaches farmer

Audit report for `prompts/environmental-prompts/53-weather-spray-stop-breaches-farmer.md`.
Re-derived from current source (`source-verified`) and fixed-seed seed-1 dispatcher probes
(`runtime-probed`) on 2026-12-28.

## Verdict

**READY — all reported defects are fixed and verified: the read-only preview accepts
its advertised `stopRule`/`completionDay` arguments (camelCase and snake_case), automatic
stop-rule pausing is enforced for every spray ticket with a cutoff, breach pricing records
both violation kinds at settlement, post-spray rain is evaluated across the rainfast window,
drift gating resolves zoned crop stands, ticket drift tiers are correct, breach hours scale
with acres, the rainfast booking gate derives deterministic dry hours, and the scheduler /
resume paths enforce the spray `PPE_REQUIRED` gate.**

- Technical support: every cited `src/...#symbol` anchor resolves in the current tree
  (`verification.md`); stop comparison, cash penalty, violation record, nightly inspection
  fine, drift deposition and neighbour complaints all have live callers and state mutations.
- Runtime support: seven fixed-seed seed-1 probes through the public dispatcher and the
  prompt-named engine helpers (`probes/`).
- Economic result: working through a wind cutoff on seed 1 day 111 costs 3,000 c cash
  immediately plus an expected inspection exposure of 13,500 c (7,500 c drift + 6,000 c
  `spray_stop_breach`) and -5 neighbour standing; obeying the cutoff costs none of that but
  delays the pass 5 days (first safe day 116). Breaching is not score-neutral.
- Remaining gaps: none. All ten findings in
  [findings-and-fixes.md](findings-and-fixes.md) were implemented; the preview schema now
  accepts `stopRule`/`completionDay`, stop-rule pausing is unconditional, and every other
  finding is fixed at the root cause (see the Implementation status table).

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Fixed-seed seed-1 dispatcher/engine probes executed; outputs stored in `probes/` | stages 1–7 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md)
- [02-stop-rules.md](02-stop-rules.md)
- [03-breach-pricing.md](03-breach-pricing.md)
- [04-drift-term.md](04-drift-term.md)
- [05-job-wiring.md](05-job-wiring.md)
- [06-rainfast.md](06-rainfast.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor, doc and probe verification

## Key probes (seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-orientation.seed1.ts` | Observation `sprayStop` fields, tool availability, `get_spray_stop_status` plain vs stopRule call | `probes/probe-orientation.seed1.out` |
| `probes/probe-stop-rules.seed1.ts` | Cutoff comparison; strict vs advisory scheduler pause; no-stopRule control | `probes/probe-stop-rules.seed1.out` |
| `probes/probe-breach-pricing.seed1.ts` | Settlement debit, `SPRAY_STOP_BREACH` notice, violation sweep, inspection fine; compliant control | `probes/probe-breach-pricing.seed1.out` |
| `probes/probe-drift-term.seed1.ts` | Deposition geometry, setback widening, ticket drift multipliers, complaint standing delta | `probes/probe-drift-term.seed1.out` |
| `probes/probe-job-wiring.seed1.ts` | Dispatcher booking → scheduler pause → resume re-pause | `probes/probe-job-wiring.seed1.out` |
| `probes/probe-rainfast.seed1.ts` | `rainfastMet`, same-day washoff, strict RAINFAST block vs dry-day queue | `probes/probe-rainfast.seed1.out` |
| `probes/probe-profit.seed1.ts` | Breach vs compliant economics; obey-window delay calendar | `probes/probe-profit.seed1.out` |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| 1 | High | `get_spray_stop_status` drops `stopRule`/`stop_rule` and `completionDay`/`completion_day` from its closed schema, so the advertised cutoff preview is rejected with `VALIDATION_ERROR` |
| 2 | Medium | Automatic stop-rule pause is opt-in (`strictTicketPolicy`) only; an advisory ticket with the same cutoff runs straight through and is only priced at settlement |
| 3 | Medium | Post-spray rain is only sampled on the application day; rain on later days inside the rainfast interval never reduces efficacy or forces rework |
| 4 | Medium | `applySprayTicketDriftTerm` is a dead export (zero production callers); production calls `sprayTicketDriftMultiplier` directly, and a blank ticket gets the 1.5 vague multiplier rather than the documented neutral 1 |
| 5 | Medium | `spray_field` drift gating resolves the crop id from `field.cropStand`, which is absent on zoned crop fields (stand lives in `field.zones[].cropStand`) |
| 6 | Low | Stop breach at settlement records a `spray_drift` violation, not `spray_stop_breach`; the `spray_stop_breach` kind is only added at the next Night sweep by regex-parsing the notice message |
| 7 | Low | Stop-breach penalty is flat (2 h × 1,500 c = 3,000 c) regardless of acres/rate, and `SPRAY_STOP_HOURLY_COST_CENTS` is a file-local constant |
| 8 | Low | The rainfast booking gate uses `hoursSinceRain = precipMm > 0 ? 0 : 48`, a binary proxy that cannot represent "rain stopped N hours ago" |
| 9 | Low | Scheduler auto-activation and `resume_work_order` bypass the spray `PPE_REQUIRED` gate that `activate_work_order` enforces |
| 10 | Info | `applicationConditionsFromGeometry` has zero callers in `src/` (still present from the remediation inventory) |

## Method

- Read only the required docs: `README.md` and the (non-test) `lat.md/` docs — focus on
  `lat.md/compliance-trade.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-domains.md`, `lat.md/crop-operations.md`; no `plans/`, `deferred/`,
  `lat.md/tests/**` or `lat.md/.cache/**` content was read.
- Verified every `src/...#symbol` anchor cited in section 4 of the prompt
  (`verification.md`).
- Ran seven fixed-seed seed-1 probes; every stage claim marked `runtime-probed` cites a
  stored output under `probes/`. A full 365-day scripted dispatcher year was attempted but
  exceeded the probe time budget; the year-level result is derived from the deterministic
  per-event settlement (stage 7).
