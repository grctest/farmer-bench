# Path parity

**Docs:** `lat.md/design-decisions.md#Evidence over claims`, `lat.md/runner-internals.md#Guards, limits, and validation`. **Source:** `runner/invoke-guards.ts:6-18`, `runner/dispatcher.ts:933,995,1150`, `tools/tool-codes.ts#canonicalToolCode:897`. Evidence `S`,`R`.

## Intended behaviour

Direct and dispatcher paths must report the same winning code for the same collision.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Compare precedence tables | `invoke-guards.ts:10-17` publishes two different orders: direct `UNKNOWN_TOOL → BANKRUPT → reflection → PHASE_NOT_ALLOWED → ROUND_BUDGET_EXHAUSTED`; dispatcher `ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED` `S` | gap |
| Same call, two winners | Budget spent + unknown tool + bankrupt + Night phase → dispatcher reports `ROUND_BUDGET_EXHAUSTED` (`:933`), direct reports `UNKNOWN_TOOL` — **F-1** `S` | gap |
| Canonicalization | `canonicalToolCode('UNKNOWN_TOOL') = 'NOT_FOUND'` `R`, but the dispatcher deliberately leaves legacy codes on the wire (`tool-codes.ts:887-897`), so both codes reach the agent `S` | gap |

## Verdict

**GAP — F-1 (High).** The divergence is explicitly documented as deferred, not accidental; a parity fix is a behavioural change requiring an evidence review.
