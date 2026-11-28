# Findings and fixes — Herd-work-day farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every finding cites exact source and gives a fix plus positive and negative regression scenarios. Status is re-derived from current source; `RESOLVED` items were recently fixed and are no longer open.

## HW-01 — [Medium] [OPEN] Booking creates a muster record, not a scheduler work order

**Current status (source-verified):** scheduleHerdWorkDay (engine/herd-work.ts:141) posts cost and appends a session; the registry schedule case (tools/registry/herd-work.ts:130-152) never calls a work-order or scheduler API, so there is no queue/activation path. source-verified.

**Fix (exact file/symbol):** Either create a queued work order in tools/registry/herd-work.ts schedule with an actionable activation path, or rename the action/text to 'record session' so the agent does not expect scheduler execution.

- **Positive regression:** A scheduled trim appears as a queued work order with a discoverable activation tool and runs at the next tick.
- **Negative regression:** A scheduled but uncompleted session stays incomplete and emits a due-session alert without charging twice.

## HW-02 — [Medium] [OPEN] Operator qualification echoes caller skill only on rejection

**Current status (source-verified):** tools/registry/herd-work.ts:106-125 builds ignoredOperatorArgs from input skill/operatorSkill but includes them only in the OPERATOR_NOT_QUALIFIED return; a successful mutating call accepts a caller-supplied skill value that was never used for qualification. source-verified.

**Fix (exact file/symbol):** In tools/registry/herd-work.ts#invoke always include ignoredArgs for skill/operatorSkill on mutating actions, not only on failure.

- **Positive regression:** A call with skill=99 returns OK with ignoredArgs containing skill and qualification computed from worker state.
- **Negative regression:** An unqualified operator returns OPERATOR_NOT_QUALIFIED with enablingTool manage_workforce.

## HW-03 — [Low] [OPEN] Drench withdrawal ticks are a hard-coded constant

**Current status (source-verified):** runDrenchDecision sets withdrawalTicks = Math.round(14*4) = 56 for every product (engine/herd-work.ts:367) while TREATMENT_PRODUCT_RULES are consulted only for species compatibility (:333-338). source-verified.

**Fix (exact file/symbol):** Source withdrawal ticks from the matched TREATMENT_PRODUCT_RULES entry in engine/herd-work.ts#runDrenchDecision and expose a product-specific value in the result.

- **Positive regression:** A long-withdrawal product yields a longer sale gate than a short-withdrawal product.
- **Negative regression:** An unknown product is rejected before any treatment is recorded.

## Resolved since the prior v6 audit (source-verified)

These findings are recorded for continuity but are **not** open defects; each was verified fixed in current source and must not be carried forward.

### HW-04 — [Low] [RESOLVED] Feed-hazard trigger now has a production caller

**Evidence:** Historical finding claimed feedHazardTrigger had no production caller outside a local helper. Current source calls it from feedHazardLotNotice (engine/livestock-depth.ts:116,129), which is invoked by advanceHerdForTick (engine/livestock-tick.ts:1107) and uses uniqueNoticeId. source-verified.

**Resolution:** No fix needed; keep the Night hazard path.

### HW-05 — [Low] [RESOLVED] Weight baseline, cold-chain and efficacy wiring are live

**Evidence:** Historical concerns about invented weights and dead fridge/efficacy paths. Current source uses species-specific DEFAULT_CULL_WEIGHT_KG (engine/livestock-breeding.ts:108; herd-work.ts:236), re-exports vaccineEfficacy (herd-work.ts:29) and calls advanceHerdWorkNight from createLaborSystem (engine/labor-system.ts:700). source-verified.

**Resolution:** No fix needed.
