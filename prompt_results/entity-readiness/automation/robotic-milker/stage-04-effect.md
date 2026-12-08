# Stage 4 - Effect on persisted state

**Verdict: Fully functional - stamp-only seam, honestly reported** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Handler | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` case `robotic_milker` -> `autoMilking` | source-verified |
| Mutation | sets `missedMilkings: 0`, `lastMilkDay`, `lastMilkYear` on scoped dairy herds (`autoMilking`) | source-verified |
| Consequence | each missed milking cuts next-day yield 15% (`missedMilkingFactor`, `src/farmbench/engine/dairy-operations.ts`) and is consumed by `productUnitsPerHead` | source-verified |
| No milk minted | `autoMilking` creates no milk lot; the note says so and points at collect | source-verified |
| Collect gate | `collectLivestock` requires parlor-or-robot, withdrawal, SCC and tank gates for milk (`src/farmbench/tools/livestock/registry-livestock.ts`) | source-verified |

## Findings

None new. The stamp is indirect but real: it prevents a yield penalty rather than producing milk. Claiming the automation creates milk would be the finding; current source explicitly does not.

Enhancement pass: "scoped dairy herds" means scoped by `asset.linkedId` only - the rule's `herdId` is not propagated to the effect (`automation.ts:194-199`, `automation-effects.ts:262-272`), so an unlinked milker stamps every dairy herd (NEW-01). The stamp also resets the `lastMilkDay` proxy used by bulk-tank spoilage settlement (NEW-02). See [findings-and-fixes.md](findings-and-fixes.md).
