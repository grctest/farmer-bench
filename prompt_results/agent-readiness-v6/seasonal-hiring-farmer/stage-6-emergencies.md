# Stage 6: emergencies (seasonal-hiring, v6 re-run)

**Verdict:** Not functional for automatic Night cover. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `set_labour_reserve`, `resolve_night_emergency` | `tools/registry/labor.ts:1522,1609` | M/A/E action; `onCallHead`/`bondCents` | source-verified |
| Effective | `setLabourReserve`, `resolveNightEmergency`, `reserveDrawCostCents` | `engine/labour-management.ts:204,273,229` | bond accounting, wage/hours | source-verified |
| Reachable (gap) | Night trigger | `runNightDomainPasses` (`engine/labor-system.ts`) has **no call** to the resolver; full scan finds only the definition (`labour-management.ts:273`) and the tool import (`labor.ts:1609`) | no auto outcome | source-verified |
| Recoverable | owner-unavailable alternatives | `assign_task`, `delegate_work_order`, `rest_until_fit`, `URGENCY_HIRE_PREMIUM_CENTS` (`labor.ts:95`) | urgency premium, `isOwnerUnavailable` in dispatcher/observation | source-verified |

## Trace

The published `resolve_night_emergency` action exposes the emergency kinds, hours, wage and loss outcomes and draws from a bounded reserve bond with covered/uncovered settlement. But `runNightDomainPasses` never invokes `resolveNightEmergency`: an agent that does not pre-commit the call before `end_phase` never receives the outcome. The owner-unavailable alternatives are registered and observable with an urgency premium (`labor.ts:566`), and `scheduler/index.ts:1900-2027` handles owner-unavailable pause/carry-over, but neither path calls the resolver. H-01 (High) remains open.

Finding link: [H-01](../findings-and-fixes.md#h-01--resolvenightemergency-has-no-night-caller-it-is-a-caller-invoked-public-tool-path).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labour-compliance.ts`. Historical stage analysis above is retained; no runtime probe was run.
