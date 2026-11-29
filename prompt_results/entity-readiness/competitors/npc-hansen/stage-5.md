# Stage 5: Reachability, disclosure and refusal

Verify the agent can discover the entity and gets a specific, non-destructive refusal when capacity is full.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`get_competitors` is defined at `advanced-systems.ts#competitorsTool:2003-2070` (order 112, domain `competitors`, action `get_status`, phase `*`, readOnly true) and registered in `advancedSystemsToolEntries:2084`. It always returns `OK`. The `SLOT_FULL` refusal with `npcBookedBu`, `nextAvailableDay` and a `schedule_delivery`-style enabling hint lives in `logistics.ts:643-655,1233-1262`. `noticeEnablingTool` (`observe-alerts.ts`) carries actionable tool names in alerts.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `advancedSystemsToolEntries:2084` | Exactly one get_competitors entry | source-verified |
| Reachable | `availableToolsForState:715-734` | Phase `*` read is available in all phases | source-verified |
| Executed | `competitorsTool.invoke:2013-2068` | Read-only; never mutates state | source-verified |
| Effective | `logistics.ts:643-655` | Write path refuses full slots | source-verified |
| Observable | `SLOT_FULL` data + notices | Specific code and next day disclosed | source-verified |
| Settled | readOnly invocation | No state change on read | source-verified |
| Repeatable | source-only | No dispatcher probe authorised | not re-probed |

## Stage verdict

**Partially functional.** Discovery and refusal both exist, but in different tools (naming drift).
