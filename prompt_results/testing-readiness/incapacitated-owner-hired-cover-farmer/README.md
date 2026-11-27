# Incapacitated owner with hired cover — analysis-only readiness audit

## Scope

Single lens: the owner as a **labor-capability resource**. This audit asks whether hazardous exposure rolls into a real injury, whether owner-only tools actually lock, whether the hired-cover path (including the urgency premium) is reachable and settles, whether delegated work continues while the owner is down, and whether recovery unlocks tools deterministically.

Out of scope (per the prompt's section 5): household draw, family narrative, post-death succession, and the retirement storyline. Owner-lifecycle `ill`/`retired` states are mentioned only as non-terminal operational states that gate labor.

## Seed and method

- Fixed seed `1` only; no live model provider was called.
- Grounding: every non-test `lat.md/*.md` doc plus the root `README.md`; focus docs `community-welfare.md`, `machinery-labor.md`, `scheduler.md`, `tools.md`, `tool-catalog.md`.
- Cross-relevance: `agent-readiness-v2/README.md`, the `solo-diy-farmer` and `large-crew-multi-foreman-farmer` scenarios, `agent-readiness/findings-and-fixes.md`, `agent-readiness/implementation-status.md`.
- Reality check: every source symbol named in the prompt's section 4 was opened and traced to a line/symbol.
- Runtime evidence: provider-free dispatcher probes under `/tmp/opencode/incapacitated-owner-hired-cover-farmer/` (`probe1.ts` … `probe5.ts`), run with `/workspace/.tools/bun`. Injuries were produced by a real Night roll after injecting `OwnerExposureEvent`s (normal field-work tools do not record exposure — see stage 1), then driven via `createRun({seed:'1'})` → `createSession` → `invokeTool` → `end_phase`/`end_day`.

A transient concurrent edit in `registry-livestock-sales.ts` (duplicate `const housing`) blocked the first probe run; after waiting and retrying the file was corrected and all probes ran cleanly.

## Verdict table per stage

| # | Stage | Verdict | One-line basis (measured) |
|---|-------|---------|---------------------------|
| 1 | Exposure to injury | **Partial (guarded roll, unguarded recording)** | Real Night roll produced `severity 2`, `kind crush`, `cause harvest_field`, `recoveryDaysRemaining 21`, `blockedCapabilities ['heavy_machinery']`; exposure consumed. But only two tool call sites record exposure; a probe had to inject events manually. |
| 2 | Tool blocking | **Partial** | `harvest_field` blocked with `OWNER_CAPABILITY_BLOCKED`; alternatives branch on crew (0 → `get_owner_status`/`end_day`; >0 → `assign_task`/`delegate_work_order`/`hire_worker`). Only the single causing capability is blocked; severity-3 chemical injury leaves `harvest_field` callable. |
| 3 | Observation | **Guarded (with gaps)** | `get_owner_status` and `get_observation` publish blocked capabilities, alternatives, `coverageHint`, and `readiness.crew` after hire. Owner view exists only when an injury/lifecycle seam is present; `laborFactor` is binary. |
| 4 | Cover path | **Guarded** | `hire_worker` premium `0` when fit, `5000` when unavailable, visible in `data` and charged to ledger/cash; `assign_report` and `delegate_work_order` to a foreman both returned `OK` while the owner was down. |
| 5 | Task continuity | **Partial** | `assign_task`, `verify_task`, non-terminal `reinstruct_task`, and Night fail-closed all worked. But an owner `paused_operator` order was cancelled as stale after 22 days with no injury exemption. |
| 6 | Recovery | **Unguarded (critical)** | Immobility ends on schedule, but `recoveryDaysRemaining` stalls at `RECOVERY − IMMOBILE` (sev 2 → 7, sev 3 → 15), `blockedCapabilities` is never cleared, and `harvest_field` was still blocked after 55 days. Infinite block; contradicts the design intent. |

## Summary

The core mechanics that the prompt asks about are **present and mostly functional**: the injury roll publishes all promised fields, the dispatcher owner gate fires with usable alternatives, the urgency premium is real and observable, foreman delegation works while the owner is unavailable, and critical unreviewed work fails closed at Night. The chain breaks in two places:

1. **Recovery never completes** — the convalescent counter stops decrementing the moment `unavailable` flips false, so blocked capabilities persist for the rest of the run. This is the most severe defect: it converts a bounded injury into an indefinite owner-tool lockout.
2. **Task continuity is not protected** — the 21-day stale-pause cancel ignores owner unavailability, destroying queued owner work precisely during the longest injuries.

Secondary gaps: field and livestock work never records hazardous exposure, a multi-exposure injury blocks only one capability, and the observation's owner view is conditional and uses a binary labor factor. Most of these are already recorded in `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md`; the stuck convalescence counter is **new** relative to that audit.

Details, exact citations, and severity-ranked proposed fixes (prose only — no code was changed) follow in the stage documents and `findings-and-fixes.md`.
