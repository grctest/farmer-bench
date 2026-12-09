# Findings and fixes — weather spray-stop breaches

Ranked Critical → High → Medium → Low. Every finding is source-verified unless labelled otherwise. No finding is invented from the prompt notes alone; each cites current code.

## FB53-M1 — Post-spray rain washoff is computed but never applied

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/crop-interventions.ts:304` (`sprayRainWashoffFactor`)
- Why: The helper reads field weather, draws hours-after-spray on the `weather` stream and returns a bounded wash-off share when rain falls inside the rainfast window. A repository-wide search finds only its definition and no caller, so post-spray rain cannot revoke efficacy or force rework. The pre-spray `rainfastMet` gate (`src/farmbench/engine/application-constraints.ts:295`) is real, but the persona's "accounts for rainfast intervals" after application is not.
- Exact fix: In the spray completion path (`applySprayWorkOrder`, `src/farmbench/engine/crop-operations.ts`, near `:1163`), call `sprayRainWashoffFactor({ seed, fieldId: order.fieldId, day: completedClock.day, rainfastHours: label.rainfastHours })` and multiply the applied efficacy / residual by `(1 - washoff)`. Emit a once-keyed `SPRAY_RAIN_WASHOFF` notice and, when washoff exceeds a threshold, queue a rework work order. If the intent is to retire it, delete the export instead.
- Regression scenario (positive): complete a spray, then advance to a day with `precipMm > 0` inside the rainfast window → efficacy is reduced, a notice is emitted, and a rework order is proposed.
- Regression scenario (negative): complete a spray, then advance a dry day → efficacy and notices are unchanged, and the state hash matches today's behaviour.
- Re-verified: `sprayRainWashoffFactor` still has no caller outside its definition (`crop-interventions.ts:304`; also absent from the public barrels) and `rainfastMet` is consulted pre-spray only at `application-constraints.ts:540` and `:1499` (source-verified).

## FB53-L1 — `applySprayTicketDriftTerm` has no live caller

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/spray-ticket-terms.ts:188` (`applySprayTicketDriftTerm`)
- Why: The settlement path calls `sprayTicketDriftMultiplier` directly (`src/farmbench/engine/crop-operations.ts:1163`). The wrapper that validates the base probability and returns the bounded probability has no call site, so its range validation is never exercised in a run.
- Exact fix: Either route `crop-operations.ts` through `applySprayTicketDriftTerm` (using `.probability`) or delete the export and keep the multiplier.
- Regression scenario (positive): a base probability of 0.8 with a complete read-back ticket yields `probability = 0.4`.
- Regression scenario (negative): a base probability of `1.5` throws `RangeError` rather than silently clamping.
- Re-verified: `applySprayTicketDriftTerm` (`spray-ticket-terms.ts:188`) still has no call site; `crop-operations.ts:1163` still calls `sprayTicketDriftMultiplier` directly, and neither symbol is in the public barrels (source-verified).

## FB53-L2 — Stop-rule preview and settlement use different clock days

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/observability.ts:2801` vs `src/farmbench/engine/crop-operations.ts:1173`
- Why: `get_spray_stop_status` compares against `state.clock.day`, while the settled breach compares against `completedClock.day`. Across a phase or day boundary the preview can say "no breach" while settlement records one, or the reverse.
- Exact fix: Have the preview accept the target/completion day (or use the same clock the scheduler will settle on) so both read the same weather day.
- Regression scenario (positive): a ticket cutoff exceeded on the completion day is reported as breached by the preview.
- Regression scenario (negative): a ticket cutoff not exceeded on either day is reported clean by both.
- Re-verified: preview still reads `state.clock.day` (`observability.ts:2801`) while settlement reads `completedClock.day` (`crop-operations.ts:1173`) (source-verified).

## FB53-L3 — Mid-job pause requires opt-in strict ticket policy

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/index.ts:635`; `src/farmbench/tools/registry-work-orders.ts:2138`
- Why: `strictStopRuleBreach` returns no breach unless `order.strictTicketPolicy === true`, and that flag is only stamped when the order is created with `ticketPolicy: 'strict'`. With the default advisory policy, a supplied `stopRule` is only priced after completion, so the agent cannot "halt before a breach" without knowing to opt in.
- Exact fix: Document the strict policy in the spray tool description and/or default a ticket that carries a `stopRule` to strict pause, keeping the priced-at-completion path as the fallback.
- Regression scenario (positive): a spray with a stop rule created under strict policy pauses on the day the cutoff is exceeded.
- Regression scenario (negative): a spray with no stop rule is never paused by this path.
- Re-verified: `strictStopRuleBreach` still early-returns unless `order.strictTicketPolicy === true` (`scheduler/index.ts:627-635`); the flag is stamped only by `withStrictTicketPolicy` (`registry-work-orders.ts:145-164`) when `ticketPolicy === 'strict'` (`:2138`) (source-verified).

## New findings (enhancement pass)

## NEW-01 - Two more T10 spray-ticket helpers are exported but never called

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/spray-ticket-terms.ts:222` (`sprayTicketReworkHours`); `src/farmbench/engine/spray-ticket-terms.ts:352` (`sprayTicketsForAudit`)
- Why: A repository-wide search finds only their definitions, and neither is exported through `src/farmbench/public/*` or listed in `api-manifest.json`. `sprayTicketReworkHours` is the seeded rework cost for vague tickets (up to `SPRAY_TICKET_REWORK_HOURS_CAP` hours), so vague tickets never pay the rework the module documents; `sprayTicketsForAudit` is the only builder of the inspection-packet ticket rows, so the audit packet is never assembled from live orders. Same root cause as FB53-L1 (T10 helpers written but unwired), but distinct capabilities.
- Exact fix: Either wire `sprayTicketReworkHours` into the spray completion cost (add the hours to the order's rework/labour charge on a vague ticket) and `sprayTicketsForAudit` into the inspection packet builder, or delete both exports so the module's public surface matches its live behaviour.
- Regression scenario (positive): booking a vague-ticket spray (no map ref, no read-back) then completing it charges the seeded rework hours, and an inspection packet for that day contains one row per completed spray.
- Regression scenario (negative): a complete read-back ticket charges zero rework and the packet row reports `complete: true`; the state hash for an all-specific-ticket run is unchanged.

## Enhancement pass summary

- FB53-M1: confirmed (`sprayRainWashoffFactor` still uncalled; `rainfastMet` used only pre-spray at `:540`, `:1499`).
- FB53-L1: confirmed (`applySprayTicketDriftTerm` still uncalled).
- FB53-L2: confirmed (preview `state.clock.day` vs settlement `completedClock.day`).
- FB53-L3: confirmed (pause requires `strictTicketPolicy`).
- NEW-01: added (dead `sprayTicketReworkHours` / `sprayTicketsForAudit`).
- No fix collides with another report: the washoff and drift-term changes are local to `crop-interventions.ts` / `crop-operations.ts`; NEW-01 touches only `spray-ticket-terms.ts` and its (absent) consumers.
- Runtime not re-probed (no dispatcher probe authorized); evidence is source-verified only.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB53-M1 | Medium | OPEN | `sprayRainWashoffFactor` still has no caller outside its definition (`src/farmbench/engine/crop-interventions.ts:304`); no register fix covers it - wire it into `applySprayWorkOrder` or delete the export. |
| FB53-L1 | Low | OPEN | `applySprayTicketDriftTerm` (`src/farmbench/engine/spray-ticket-terms.ts:188`) still has no call site; `src/farmbench/engine/crop-operations.ts:1163` calls `sprayTicketDriftMultiplier` directly - route through the wrapper or delete it. |
| FB53-L2 | Low | OPEN | Preview still reads `state.clock.day` (`src/farmbench/tools/registry/observability.ts:2801`) while settlement reads `completedClock.day` (`src/farmbench/engine/crop-operations.ts:1173`); align the preview clock with the settlement clock. |
| FB53-L3 | Low | BY-DESIGN `src/farmbench/engine/scheduler/index.ts:632-637` | Mid-job pause is deliberately gated on `strictTicketPolicy`, stamped only by `withStrictTicketPolicy` (`src/farmbench/tools/registry-work-orders.ts:145-164`) when `ticketPolicy: 'strict'` (`:2138`); advisory is the intended default and prices at completion. |
| NEW-01 | Low | OPEN | `sprayTicketReworkHours` (`src/farmbench/engine/spray-ticket-terms.ts:222`) and `sprayTicketsForAudit` (`:352`) still have no caller and no public-barrel export; distinct capabilities from FB53-L1 - wire them or delete them. |
<!-- closure-pass:end -->
