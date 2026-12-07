# Stages 13–14: failure modes/recovery, profit/invariants/repeatability

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 13 failure modes | Stage 14 repeatability |
|---|---|---|
| Public tool/action | guarded tools | tick/year |
| Registration & availability | same | `runTick` |
| Handler | verdict/refusal paths | invariants |
| Engine mutation | non-destructive | durable hours/condition |
| Scheduler/Night | recovery | year boundary |
| Persisted state | unchanged on refusal | machine row, cut memory |
| Observation/alert | code + enabling tool | status |
| Ledger/NAV | no posting on refusal | `postLedgerEntry` once |
| Exact symbol | `machineCapabilityVerdict`; `repairQuoteCents` | `assertStateInvariants` |
| Evidence class | source-verified | source-verified / arithmetic |

## Stage 13 — Failure modes and recovery

| Failure | Code / evidence | Recovery |
|---|---|---|
| 7-day lead not cleared | `MACHINE_NOT_DELIVERED` (`machine-capability.ts:164`) | wait / `buy_machine` |
| Out-of-scope crop | `headerCoversCrop` false (`machinery.ts:967`) | use a scoped cutter |
| Combine/mower substitute | `flowerHarvestHeaderAllowed` gate (`machine-capability.ts:870`) | bind the flower cutter |
| Mud/frost | grounding verdict (`machine-capability.ts:122`) | wait |
| Rain on bloom | bloom-window gate (`crop-zones.ts:711`) | wait for the next window |
| Full cooler | storage capacity refusal | sell/move bunches |
| Missing/unqualified crew | `operatorQualifiedForOperation` (`scheduler/index.ts:278`) | hire/train |
| Dry tank | reserve stall (`machinery-system.ts:423-429`) | refuel |
| Overdue service / breakdown | `MACHINE_OUT_OF_SERVICE` | repair |
| Cold start | `coldStartFailureRisk` | lay-up/winter diesel |
| Rejected quote/sale | quote/reserve refusals | rebook/relist |

All refusals return the input state, so no path mints cash, duplicates the
asset or half-applies a cut.

## Stage 14 — Profit, invariants and repeatability

Reconciliation: purchase/lease + diesel (tractor) + attach/travel + per-cut
crew hours/wages (12 h/acre, 48000¢/acre, `scheduler/capacity.ts:180-186`) +
service + parts + lay-up versus grade-protected bunch sales. `assertStateInvariants`
must hold across every refusal and retry.

Because provenance is `estimate/low` and no seed was run, cutter profitability
and second-season repeatability are **not verifiable** (Medium FC-04).

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 13 Failure modes | Fully functional | specific, non-destructive refusals with next tools |
| 14 Profit/repeatability | Not verifiable | source arithmetic only; no run |
