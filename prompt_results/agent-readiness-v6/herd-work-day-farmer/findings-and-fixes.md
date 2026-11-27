# Findings and fixes — Herd-work-day farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift). Every finding below cites exact source and gives a fix plus positive and negative regression scenarios.

## HW-01 — [Medium] Booking creates only a muster record, not a scheduler work order

**Current status (source-verified):** scheduleHerdWorkDay (engine/herd-work.ts:141-209) posts cost and appends a session; the registry schedule case (tools/registry/herd-work.ts:130-152) never calls work-order or scheduler APIs. Unlike crop work, no queue/activation path exists for a booked session.

**Fix (exact file/symbol):** Either create a queued work order in tools/registry/herd-work.ts schedule case with an actionable activation path, or rename the action/text to "record session" so the agent does not expect scheduler execution.

- **Positive regression:** A scheduled trim appears as a queued work order with a discoverable activation tool and runs at the next tick.
- **Negative regression:** A scheduled but uncompleted session remains incomplete and emits a due-session alert without charging twice.

## HW-02 — [Medium] Operator qualification silently drops caller skill arguments

**Current status (source-verified):** tools/registry/herd-work.ts:106-109 builds ignoredOperatorArgs from input skill/operatorSkill but only includes them when a qualification failure occurs (:121-123); a successful mutating call accepts the call while a caller-supplied skill value is not used for qualification.

**Fix (exact file/symbol):** In tools/registry/herd-work.ts#invoke, always include ignoredArgs for skill/operatorSkill on mutating actions (not only on failure) so fabricated skill is never mistaken for a credential.

- **Positive regression:** A call with skill=99 returns OK with ignoredArgs containing skill and qualification computed from worker state.
- **Negative regression:** An unqualified operator returns OPERATOR_NOT_QUALIFIED with enablingTool manage_workforce.

## HW-03 — [Low] Drench withdrawal ticks are a hard-coded constant rather than a product rule

**Current status (source-verified):** runDrenchDecision sets withdrawalTicks = Math.round(14*4) = 56 for every product (engine/herd-work.ts:367), while TREATMENT_PRODUCT_RULES are consulted only for species compatibility (:333-338).

**Fix (exact file/symbol):** Source withdrawal ticks from the matched TREATMENT_PRODUCT_RULES product entry in engine/herd-work.ts#runDrenchDecision and expose a product-specific value in the result.

- **Positive regression:** A long-withdrawal product yields a longer gate than a short-withdrawal product at the sale gate.
- **Negative regression:** An unknown product is rejected before any treatment is recorded.

## HW-04 — [Low] feedHazardTrigger has no production caller outside a local helper

**Current status (source-verified):** engine/livestock-depth.ts:91 defines feedHazardTrigger and :129 calls it inside another helper; no tool or Night path calls it as an independent decision surface.

**Fix (exact file/symbol):** Wire engine/livestock-depth.ts#feedHazardTrigger into manage_livestock action=feed or document it as advisory-only.

- **Positive regression:** A hazardous feed amount passed to manage_livestock feed emits a hazard notice.
- **Negative regression:** A safe ration produces no hazard notice.

