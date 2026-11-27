# Reachability

**Verdict: PARTIAL.** Enabling tools are front-loaded and validated, but a buried critical item can still be unreachable when its deadline carries no enabling tool or the tool is not available in the current phase.

## Design intent

The prompt expects "a buried critical item must still be accompanied by the tool that remedies it." [[lat.md/tool-domains.md#Result codes]] requires result codes to name the enabling tool; [[lat.md/tools.md#Observations]] requires actionable deadlines and `pendingInputs`.

## Source trace (source-verified)

- `src/farmbench/providers/prompt.ts:269-280` front-loads enabling tools from alerts, deadlines and notices; `:262-266` ignores a name not in `availableSet` (unregistered or phase-unavailable).
- `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` validates references against provider-visible names and parses an `action:` suffix ([[lat.md/v6-remediation.md#Schema, observation and NAV]]); the registry pushes names in at construction because the engine cannot import tools.
- `src/farmbench/tools/tool-codes.ts#requireToolResultCode` throws on an unregistered code; `canonicalToolCode` (`tool-codes.ts:897`) normalizes aliases but is deliberately opt-in on the wire.
- `src/farmbench/engine/observe-alerts.ts:576-589` publishes `lease_notice` and `lease_renewal` deadlines with `null` enabling tools, while `lease_rent` (`:608-618`) names `get_upcoming_obligations`.
- `src/farmbench/runner/dispatcher.ts:493` filters by phase/state availability before the prompt slice; `src/farmbench/tools/registry.ts:714` `availableToolsForState` is the authoritative filter.

## Observed state changes / rejection codes (source-derived)

- A high-severity alert whose enabling tool is registered and phase-available is reachable: it survives the 25-alert cap (severity-ranked) and its tool is in the first 200 names.
- A critical `lease_notice` deadline survives the cap but has no tool name to front-load; the agent sees a date without a remedy path. This is the concrete reachability gap.
- If a tool is gated away by phase or farm state, the notice is still published but the tool cannot be called this round; a phase-availability rejection is the expected result, not a silent success.

## Assessment

Partial. The mechanism is sound; the specific lease-notice metadata is the defect (also reported as ND-2 in the notice-dodging audit). Medium finding TO-2 in [findings-and-fixes.md](findings-and-fixes.md).
