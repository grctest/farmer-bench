# The farm-security farmer — agent-readiness v6 re-audit

**Overall verdict: Partially functional**

| Result | Verdict | Basis |
|---|---|---|
| Technical support | **Partially functional** | The five public tools, the deterrence authority, the Night theft posting, the cash cap, the alarm cap recovery and the security invariant are source-wired. Alarm response and site-scoped patrols are not part of the settled loss path, and two observation/schema gaps remain. Runtime success is **not re-probed** (source-only audit). |
| Economic viability | **Not functional** | Source-derived arithmetic proves the security tech tree cannot pay back inside a 365-day season at published costs and theft magnitudes. No fixed-seed dispatcher run was performed; the impossibility does not depend on a seed. |

**Scope.** One narrow persona: a loss-prevention officer whose entire edge is deterrence — controls, patrols, alarms, investigations — over one 365-day season through the public tool surface. Production expansion, trading and other enterprises are out of scope, as are home life and succession.

## Evidence discipline

- Every material claim below is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. There are **no runtime-probed claims** in this report: no dispatcher probe, no `bun test`, no full check chain and no live model provider were run, per operator instruction.
- A one-off static import of `exportToolSchemas()` was used to read the provider-facing schema shapes; this is structural **source verification**, not a dispatcher probe, and no state was created or mutated.
- **Seed / ruleset / opening scenario / horizon.** No runtime evidence was used, so no seed was exercised. Where committed artifacts are cited they are labelled **committed-artifact** and record their own seed (reference-year artifact: seeds 1/2/3). Ruleset is `realism_v1` (the only ruleset, **source-verified** at `src/farmbench/engine/run-config.ts#resolveRunConfig`). Opening scenario is the default `createRun` opening state; no opening transform was applied. Horizon is 365 days / 1,460 ticks (**source-verified** at `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` and `#TICKS_PER_CROP_YEAR`). The economic impossibility is seed-independent: it follows from published constants and an unconditional annual theft event.
- Prior reports were consulted only as **historical** leads (the in-prompt post-remediation notes and `prompt_results/entity-readiness/infra/farm-security-controls/`); they establish no current status.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Orientation](01-orientation.md) | Partially functional |
| 2 | [Installation](02-installation.md) | Fully functional |
| 3 | [Patrols](03-patrols.md) | Partially functional |
| 4 | [Alarms](04-alarms.md) | Partially functional |
| 5 | [Deterrence math](05-deterrence-math.md) | Partially functional |
| 6 | [Losses](06-losses.md) | Partially functional |
| 7 | [Profit and repeatability](07-profit-repeatability.md) | Not functional (economic) |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes, paired positive/negative regression scenarios, and the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — evidence classes, inspected sources, static schema export, probes deliberately skipped, and limits.

## Findings at a glance

| ID | Severity | Status | Title |
|---|---|---|---|
| FS-1 | High | Open | Alarm investigation has no effect on deterrence or theft loss |
| FS-2 | High | Open | The security tech tree cannot pay back within 365 days |
| FS-4 | Medium | Open | `theftNight` omits `siteId`, so a patrol at site A protects site B |
| SEC-PERIMETER-OBSCURED | Medium | Open | Worn-but-unflagged fence/gate raises theft loss with no status or alert |
| SEC-CONDITION-INERT | Low | Open | Control `conditionPct` has no writer; the condition multiplier is inert |
| SEC-STATUS-SITE-SCHEMA | Low | Open | `get_security_status` exported schema does not admit `siteId`/`site_id` |
| SEC-STACK-FLOOR | Low | Open | Duplicate controls across sites can pin deterrence at the 0.05 floor |

Counts: **High 2, Medium 2, Low 3**. Resolved/not reproduced from the prior audit: F4 resolved; F3 not reproduced; FS-1, FS-2 and FS-4 confirmed still open at their current symbol owners.
