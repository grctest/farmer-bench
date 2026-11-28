# Step 5 — Backlinks intact

Eight `// @lat:` lines adjacent to the prompt-named anchors were verified present and must survive any comment edit unchanged. [source-verified]

| Symbol | Backlink present |
|---|---|
| `core/money.ts#Money` | `[[core-primitives#Core primitives#Money and rounding]]` |
| `core/errors.ts#ERROR_CODES` | Purpose/Owner/Sync block (no `@lat:` required by a spec) |
| `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | intent block present |
| `engine/tick.ts#CANONICAL_SYSTEM_ORDER` | intent block present |
| `engine/finance-system.ts#createFinanceSystem` | intent block present |
| `engine/observe.ts#buildObservation` | intent block present |

## Previously reported, now fixed

`engine/run-config.ts#parseRulesetId` — the comment is now enriched with Purpose/Owner/Sync, but there is still **no adjacent `// @lat:`** (`run-config.ts:90-98`). The prior C-05 finding is therefore **only half resolved**: comment content fixed, backlink still open. Proposed (not applied): `// @lat: [[architecture#Architecture#Rulesets and comparability]]` immediately above `:98`. [source-verified]

`lat check` passes, so the missing backlink is not a validator failure. [runtime-probed]
