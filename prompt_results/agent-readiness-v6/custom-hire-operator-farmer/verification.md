# Verification — 26 custom-hire operator

Method: manual source audit only (`read`/`grep`/`glob`; `lat_locate` not needed after direct reads). No bash, tests, lint, typecheck, `lat check`, scripts, or providers. Runtime **not re-probed**; claims are **source-verified**, **committed-artifact**, or **historical** (prompt notes F26-01/F26-02 re-derived).

## §1 coverage

Direct `lat.md/` listing verified (59 md files; `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` absent). Read: `enterprise-economics.md` §Ancillary income/§Upkeep, `machinery-labor.md` §§Acquisition/Contractor capacity/Shop (+ wear/fuel headings), `community-welfare.md` §§Community standing/Counterparty reputation, `finance.md` §§Ledger/Night settlement/Credit and debt, `finance-night.md`, `scheduler.md` §§Capacity/Scheduling loop/Carry-over, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, root `README.md` + `CHANGELOG.md`.

## Caller checks (grep over `src/farmbench`)

| Symbol | Finding |
|---|---|
| `publishedCustomJobOffers` / `quoteCustomJob` | Callers: tool wrapper (`market-channels.ts:1236`) + internal lookup. **No observation caller** — offers/deadlines absent from `buildObservation` (observe.ts grep: contractor score/band only) |
| `acceptCustomJob` / `customJobFieldEffect` | Caller: `accept_custom_job` wrapper only. Field lookup keys on `offer.clientId` (`neighbour:<id>`) — mismatch vs field/parcel ids traced in Stage 4 |
| `settleDueContractorBookings` | Definition `coop-system.ts:963`; **live Night caller** `labor-system.ts:847` (labor Night pass, inside `createLaborSystem`) — future bookings charge/execute/defer/forfeit, proven |
| `cancellationPenaltyFromCostCents` | Definition `contractor-capacity.ts:472`; caller `cancel_contractor_booking` (machinery.ts:1975) = 25% of locked cost |
| `bookContractor` / `contractorWeekQuote` | Callers: hire tool, custom-job field effect, contractor market view |
| `maintenanceScheduled` | Writer: `schedule_maintenance` tool; **Night reader** `machinery-system.ts#runScheduledMaintenance` (2596) — maintenance actually executes |
| `completeRepairJob` | Caller: `manage_shop complete` action; calls `repairMachine`, clears outOfService |
| `adjustReputation` (custom work) | Timely accept: `neighbour:<id>` key + contractor via `recordCustomWorkSale(0)`; late accept: contractor via `applyCustomWorkStandingHit` (+ double neighbour dock); record path: caller clientId only |
| `postCustomWorkStanding` / `recordCustomWorkSale` / `applyCustomWorkStandingHit` | All live via `customJobStanding` (custom-job-market.ts:110–134) |
| `customJobFieldEffect` operation mapping | `custom_harvest → combine_harvest` verified (F26-01 fixed) |
| Schema admission F26-02 | No TS map entries (grep no-files); generated JSON window-greps hit for `offerId`, `offer_id`, `hours`, `completed`, `daysLate` in the two tools' raw arrays; `fallbackArgKeysFor` merges COMMON keys as backstop |

## Arithmetic re-derived (source only)

- Neighbour offer gross: rate 4000–5500¢ × units 2–4 = 8,000–22,000¢, per-job phase-capped at 6,000/9,000/4,500¢ (morning/afternoon/evening). Season ceiling 4,000,000¢ per path.
- Late liability: `round(promised × (0.25 + 0.1×min(daysLate,10)))` + 25% if failed (accept path), capped at revenue.
- Owner hours: `round(units × hoursPerUnit + offFarmHours)`, budget 12h (harvest 2h/unit ⇒ max 6 units clean).
- Cancellation/forfeiture: 25% of locked cost (`CONTRACTOR_CANCELLATION_PCT`).

These prove bounds/reachability of arithmetic only — not dispatcher success in any specific run.

## Prior-ID disposition

- F26-01 (prompt: fixed) — **confirmed fixed** in current source.
- F26-02 (prompt: still open Low) — **mostly not reproduced**: fallback admission exists via generated JSON + COMMON merge; residual Low = no hand-written schema.
- F26-03…F26-07 are this audit's new findings from current source.

## Not verified (explicit)

Runtime dispatch/Night ordering for any specific seed; full handler semantics of `get_reputation`/`get_community`/`get_machinery_status` (existence + registration verified; bodies not exhaustively traced); lease monthly-payment Night posting internals beyond the tool's schedule construction.
