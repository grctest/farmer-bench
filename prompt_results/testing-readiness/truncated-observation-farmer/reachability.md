# Reachability of a buried critical item

**Docs:** `lat.md/tool-domains.md#Result codes`, `lat.md/runner-internals.md#Turn transcripts`. **Source:** `engine/observe-alerts.ts:578-595`, `tools/registry/leases.ts:1413,1463`, `tools/tool-codes.ts#requireToolResultCode`, `runner/observability.ts`. Evidence `S`.

## Intended behaviour

A critical item pushed past the budget must still be accompanied by the tool that remedies it.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Buried lease notice | `lease_notice` now names `give_lease_notice`; `lease_renewal` names `get_lease_status` (`observe-alerts.ts:580-595`), both registered (`leases.ts:1463,1413`) — **former TO-2 fixed** `S` | guarded |
| Truncated view | `runner/observability.ts` preserves the prompt window (day/phase/round, dropped counts, `truncated` flag) for replay (`prompt.ts:649-662`) `S` | guarded |
| Citation drift | Prompt cites `dispatcher.ts#availableToolsForState`, which is only an import (`dispatcher.ts:64`); definition is `tools/registry.ts#availableToolsForState:714` — **F-2 (Low)** | note |

## Verdict

**HELD** on reachability; **one Low finding F-2** on the stale citation.
