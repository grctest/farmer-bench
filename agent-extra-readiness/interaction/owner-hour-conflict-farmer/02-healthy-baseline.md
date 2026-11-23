# Stage 2 — Healthy baseline

## Question

Under `--seed 1`, does recording off-farm work through `record_ancillary_income` post real cash rather than a displayed figure?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:7-11` says off-farm wages and custom work are priced by `offFarmWageCents` / `ancillaryIncomeCents`, capped per phase, and that a job posts real cash movement with `OK`, the capped amount returned in `data`. `lat.md/finance.md#Ledger:7-11` requires every money movement to be a balanced posting; `src/farmbench/engine/ancillary-income.ts:2-10` states an injured owner stops the off-farm wage.

## Observed `--seed 1` booking

Booked `{rateCents:1000, units:2, offFarmHours:5, wageCentsPerHour:1000}` on a fresh healthy run:

| Observable | Before | After | Source |
|---|---|---|---|
| `record_ancillary_income` code | — | `OK` | probe `healthyBaseline.result` |
| `grossCents` | — | 7000 (= 2×1000 custom + 5×1000 wage) | same |
| `recordedCents` / `netCents` | — | 6000 / 6000 (morning cap) | same |
| `finance.cashCents` | 10,000,000 | 10,006,000 | probe `healthyBaseline.before/after` |
| Ledger `cash` balance | 10,000,000 | 10,006,000 | same |
| Ledger `custom_work` account | 0 | 6000 | same |
| `extendedSystems.ancillary.incomeCents` | 0 | 6000 | same |
| Notices | 0 | 1 (`ANCILLARY_DOMINANCE`) | same |

## What works

- The healthy path settles real cash: `postLedgerEntry` at `src/farmbench/tools/registry/finance.ts:2003-2008` debits `cash` and credits `custom_work` (1984-1992), and cash is re-derived from the ledger at 2009-2015. The ledger/cash invariant therefore holds: `finance.cashCents === accountBalanceCents(ledger,'cash')` before and after.
- All six named engine helpers are live on this path: `ownerHourConflict` (1816), `offFarmWageCents` (1824), `ancillaryIncomeCents` (1829), `ancillaryDominanceGuard` (1838), `phaseAncillaryCapCents`/`cappedAncillaryIncomeCents` (1847/1850), `customWorkMarginCents` (1904) and `customWorkLateLiabilityCents` (1902).
- The phase cap is real: a 7000c gross is truncated to the 6000c morning `PHASE_CAP_CENTS` (`ancillary-income.ts:21-26`), and `dominanceTripped:true` is reported in `data` (stage 8).

## What is broken or missing for an AI agent

- **The paid off-farm component is not reachable from the provider schema.** `schema.hasWageCentsPerHour:false` in the `--seed 1` schema probe. `finance.ts:1802-1805` defaults the wage to 0 when the key is absent, so a native tool-caller sending the schema-visible `{rateCents:1000, units:2, offFarmHours:5}` gets `grossCents:2000`, `recordedCents:2000`, `cashCents:10,002,000` and **zero wage** — the full 5000c wage only appears when the undeclared `wageCentsPerHour` is supplied out-of-band. The helper `offFarmWageCents` is live in code but unreachable through the advertised tool contract for the agent the benchmark scores.
- **`units`/`rateCents` are caller-trusted** when no offer is posted (`finance.ts:1789-1799` falls back to `numberArg`), so the "published offer" pricing described in `lat.md/agent-readiness.md#V2 re-analysis current implemented state:13` only applies once `post_custom_offer` has populated `programsState.applications`; the audit's baseline used the fallback path exactly as the shipped tests do (`tests/unit/engine/waste-rumour-ancillary.test.ts:150-172`).
- The 6000c surplus is a single phase's cap; the probe does not by itself establish a year-level profit — `README.md:3-5` already states the reference year is unprofitable.

## Fix

1. Add `wageCentsPerHour` and `ownerHours` to `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` (near `offFarmHours` at line 126) or give `record_ancillary_income` a hand-written closed schema, then regenerate the API manifest.
2. In `finance.ts:1792-1799`, derive `rateCents`/`units` from state when offers exist and reject caller-supplied values otherwise, or document the fallback explicitly in the tool description.
3. Add a `--seed 1` regression asserting the provider schema exposes every argument the handler reads on its settlement path.

## Evidence citations

`src/farmbench/tools/registry/finance.ts:1789-1853,1900-2015`; `src/farmbench/engine/ancillary-income.ts:21-53,72-91`; `src/farmbench/tools/input-schema-fallbacks.ts:126`; `--seed 1` probes `healthyBaseline.{before,result,after}` and `schemaDrivenBooking`; `lat.md/enterprise-economics.md#Ancillary income:7-11`, `lat.md/finance.md#Ledger:7-11`.
