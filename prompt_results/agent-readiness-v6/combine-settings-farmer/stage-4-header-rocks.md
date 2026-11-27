# Stage 4: Header and rocks

Verify catalog crop scope, power, switch time, mismatch refusal versus priced mismatch, rock-trap state, damage ledger and downtime.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`configure_machine` (machinery-configure.ts M/A/E), `harvest_field headerId`; `headerMismatchOutcome` (harvest.ts:347 → machine-capability.ts:710), `rockIngestionOutcome` (harvest.ts:410 → crop-completion.ts:1897).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | machinery-configure.ts#configureMachineToolEntry; field-work.ts harvest | source-verified | Pass |
| Executed | machine-capability.ts:700-725 | source-verified | Pass — mismatch rejected unless acknowledged |
| Effective | crop-completion.ts:1897-1912 rock downtime | source-verified | Pass |
| Caller override | registry-work-order-harvest.ts:219-252 mismatchOverride | source-verified | Pass — priced |
| Observable | mismatchLossPct in rejection | source-verified | Pass |
| Settled/durable | machine downtime/ledger | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `configure_machine` (M/A/E), `harvest_field` with `headerId` (`*`)
- **Registration and availability predicate:** Catalog machines and active machinery domain.
- **Handler / dispatcher validation & normalization:** Incompatible header is refused unless `mismatchOverride:true`, then `headerMismatch:true` is stored (registry-work-order-harvest.ts:239-252).
- **Engine mutation:** Rock trap reduces downtime; stone load drives `rockIngestionOutcome`.
- **Scheduler / Night caller:** `applyHarvestDowntime` updates machine state; Night fleet pass applies wear.
- **Persisted state and invariants:** IDs and machine conditions validated.
- **Observation / alert / recovery:** `IMPLEMENT_INCOMPATIBLE` with mismatch detail and enabling tool.
- **Ledger / NAV settlement:** Mismatch loss and rock downtime reach cash/bushels.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V32-03 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
