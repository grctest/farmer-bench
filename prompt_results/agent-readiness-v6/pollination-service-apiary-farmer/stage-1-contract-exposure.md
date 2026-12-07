# Stage 1 - Contract exposure

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | one `manage_bees` entry, `tools/livestock/apiary.ts:42-54` | source-verified |
| Reachable | Pass | actions routed by `invokeApiaryTool` (`apiary.ts:13-27`) | source-verified |
| Executed | Pass | `manageApiaryContracts` handles `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` (`registry-apiary-contracts.ts:229-318`) | source-verified |
| Effective | Pass | offers carry offer id, field/crop, positive-integer hives, max hives, fee, window (`registry-apiary-contracts.ts:186-217`) | source-verified |
| Observable/recoverable | Pass | `STALE_OFFER`, `POLLINATION_WINDOW_ELAPSED`, `DUPLICATE_YEAR`, `OVER_CAPACITY`, `NO_LIVING_COLONIES` codes | source-verified |
| Settled/durable | Pass | contracts persisted in `state.apiaryContracts` | source-verified |
| Repeatable | Pass | new offers each year | source-verified |

## Trace

- **Tool/schema:** `manage_bees` with `action` in `offers|accept_contract|cancel_contract|inspect_contracts`, plus `offerId`, `fieldId`, `cropId`, `hiveCount`.
- **Registration/availability:** `apiaryToolEntries` (`apiary.ts:42`).
- **Handler:** `invokeApiaryTool` -> `manageApiaryContracts`.
- **Engine mutation:** accept creates a contract and seams; cancel removes them; offers are computed from state.
- **Scheduler/Night:** settlement at bloom handled by the apiary settlement pass (`bees.ts:1564-1740`).
- **Persisted state/invariants:** `apiaryContracts`, `apiarySeams`; `assertApiaryContracts` (`invariants-livestock.ts:523`).
- **Observation/alert:** `inspect_contracts` returns current contracts; `get_upcoming_obligations` shows settlement deadlines.
- **Ledger/NAV:** deposit posted at accept (see stage 3).
- **Source symbols:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`, `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool`.
- **Evidence class:** source-verified.

Fully functional: all four actions are present and routed, including `cancel_contract` (prior F100-02 resolved).
