# Solo do-it-yourself farmer (no employees) — agent-readiness re-audit (current source)

**Overall verdict: Partially functional. Technical support: strong for owner-only operation, phase clock and capacity. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

Re-run re-derived the loop from current `src/` and `lat.md/` by direct reads. Recorded persona parameters: **seed 1–3 (reference only), ruleset `standard`, opening scenario scripted crop-and-layer, horizon 365 days**; no no-hire driver exists, so no persona profitability is claimed. The persona deliberately ignores `hire_worker`/`assign_task`/delegation.

## Stage index (section 3 of the prompt)

| Stage | File | Verdict | Top finding |
|---|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Fully functional (technical) | SOLO-05 |
| 2. Acquisition | `stage-2-acquisition.md` | Fully functional (technical) | SOLO-01 |
| 3. Work execution | `stage-3-work-execution.md` | Fully functional (technical) | SOLO-01 |
| 4. Daily life loop | `stage-4-daily-life-loop.md` | Fully functional (technical) | SOLO-03 (resolved) |
| 5. Rest and resume | `stage-5-rest-and-resume.md` | Fully functional (technical) | SOLO-01 |
| 6. Production and sale | `stage-6-production-and-sale.md` | Fully functional (technical) | SOLO-01 |
| 7. Profit | `stage-7-profit.md` | Not verifiable | SOLO-01 |

## Finding summary

**2 open findings — SOLO-01 High; SOLO-05 Low** Full fixes and regression scenarios in `findings-and-fixes.md`.

## Now-fixed / no-longer-reproducing items

**SOLO-03 resolved:** the owner capability map now fails closed on stale tool names. `owner-exposure.ts#assertCapabilityToolsRegistered` (`:149`) validates every `OWNER_CAPABILITY_TOOLS` key against `installedRegisteredToolNames()` and throws `TypeError` on an unknown/renamed hazardous tool; it is called from the `resolveOwnerExposure` choke. This closes the silent un-attribution gap. [source-verified]

**SOLO-02 resolved (prior wave, re-confirmed):** `wellbeing-system.ts#ownerStatusPayload:434` publishes `recoveryDaysRemaining`, `condition`, `blockedCapabilities`, `severity`, `cause`, `capacityMultiplier`; `ownerRecoveryGuidance:495` publishes expected recovery day and no-hire alternatives. [source-verified]

**SOLO-04 resolved (prior wave, re-confirmed):** `scheduler/index.ts:1900-1929` suppresses stale-paused auto-cancel when `ownerPaused && ownerUnavailable`; genuinely stale orders still cancel with `STALE_PAUSED_ORDER`. [source-verified]

## Evidence limits

No runtime probe, no `bun test`, no full check chain. The shipped scripted year is a dated artifact, not proof of a profitable no-hire persona.

## Renewal (current source, 2026-11-30)

**Core gaps:** 2 open findings — SOLO-01 High; SOLO-05 Low. SOLO-02/03/04 resolved; no fixed-seed no-hire margin.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
