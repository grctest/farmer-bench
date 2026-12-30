# Stage 1 — Feedstock gate

## Scope

`buildDigester` refuses a herd below `DIGESTER_MIN_HEAD` and builds at most one digester
with a unique id and capital posted once.

## Public surface and registration

| Item | Value | Source |
|---|---|---|
| Tool | `build_digester` | `tools/registry/diversification.ts:359-383` |
| Domain / phase | `markets` / `M/A/E` | `diversification.ts:363-365` |
| Provider-visible | yes (no placeholder, `isAgentAdmitted`) | `tools/registry.ts:1000-1007` |
| Input schema | `{ action }` (fallback-generated, no required args) | `input-schema-fallbacks.json` |
| Availability predicate | none (`available`/`prerequisite` unset); reachable when the `markets` domain is active | `registry.ts:1092-1129` |

## Handler and engine trace

- Handler: `diversification.ts:366-381` calls `buildDigester(state, state.clock)` and
  returns the engine code and data.
- Engine: `diversified-enterprises.ts#buildDigester` (`:1331-1464`).
- Feedstock gate: `head = sum(state.livestock[].head)`; if `head < DIGESTER_MIN_HEAD`
  (`100`, `:289`) → `SCALE_NOT_MET` with `requiredHead/currentHead/navDeltaCents` and
  `enablingTool: 'buy_livestock'` (`:1335-1346`). Opening scenario has 60 head, so the
  agent must buy herd first.
- Power gate: `powerAvailable(state)` → `PRECONDITION_FAILED` with
  `reason: 'power_unavailable'` and `buy_automation`/`refuel_generator` (`:1347-1358`).
  Default scenario has no power seam, so `powerAvailable` returns true
  (`power-system.ts:268-277`).
- Single live digester: `current.digesters.length > 0` → `ALREADY_BUILT` (`:1360-1362`).
- Funds gate: `state.finance.cashCents < 2,000,000` → `INSUFFICIENT_FUNDS` with
  `requiredCents/cashCents/annualRevenueCents` (`:1364-1373`). Opening cash is 10,000,000c.
- Id: `nextDiversifiedAssetId('DIGESTER', clock.yearIndex, current.digesters)`
  (`:1379`), giving `DIGESTER-<year>-1` while the live collection is empty.
- Capital is posted once behind two once keys bound to the lifecycle stamp
  (`digester-capital:<id>:<year>-<day>:<capital>` and
  `decommission-book:<same>`, `:1386-1425`).

## Persisted state, ledger and NAV

- `ledger`: equipment debit / cash credit `2,000,000`; losses debit / accounts_payable
  credit `200,000` (`10%` decommission) — `:1398-1425`.
- `structures[]`: new `{ id: digester.id, name: 'Anaerobic digester', capacity: head,
  capacityUnit: 'head', condition: 100, resaleValueCents: 1,200,000 }` (`:1430-1442`).
- `extendedSystems.diversified.digesters = [digester]` (`:1445-1448`).
- `finance.cashCents` is recomputed from the ledger (`:1429`).
- NAV: `computeNav` reads the structure resale (`1,200,000`) in the structures bucket
  (`scoring.ts:884-897`), cash from state, and the payable in obligations
  (`scoring.ts:1676`). Build alone is NAV −1,000,000. The returned
  `navDeltaCents` is `0` (`digesterNavDeltaCents`, `:1297-1306`), which is a known
  readout defect (F8).

## Observation

- `get_enterprise_status` (`diversification.ts:460-620`) publishes `digesterStatus` with
  `installed`, `digesterId`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`,
  `flatRevenue`, `annualRevenueCents`, `decommissionLiabilityCents`, `condition`,
  `settlementDueDay: 365`, `lastSettledYearIndex`, `digestateLots`, and `enablingTool`.
- `enablingTool` is `buy_livestock` whenever no digester exists, including when the herd
  gate is already met (F5).
- `observe-views.ts:2633-2678` surfaces the digester in the `energyExport` slice with
  `annualRevenueCents`, `settledThisYear`, and `enablingTool: settle_biogas_revenue`.

## Invariants and durability

- `assertDiversifiedState` (`state/invariants-extra.ts:355-390`) bounds digester count
  (`MAX_ENERGY_SITES`), unique live ids, installed year/day `1..365`, non-negative
  capital/revenue, and `lastSettledYearIndex >= installedYearIndex`.
- No invariant covers inventory lot id uniqueness, which matters for the retire+rebuild
  duplicate described in F1.

## Stage evidence matrix

| Gate | Expected | Observed in source | Evidence |
|---|---|---|---|
| Exposed | one registry entry, `markets`, `M/A/E` | yes | source-verified |
| Reachable | herd ≥ 100, cash ≥ 2M, no live digester | yes; opening needs `buy_livestock` first | source-verified |
| Executed | handler validates and mutates | yes; synchronous, no work order (no fail-closed) | source-verified |
| Effective | capital + liability posted once, structure/NAV created | yes for a single install | source-verified |
| Observable | status names next tool | `enablingTool` wrong when gate met (F5) | source-verified |
| Settled/durable | once-key survives replays | yes for same install; retire+rebuild bypasses (F1) | source-verified |
| Repeatable | second year | build is a one-time asset | source-verified |

## Stage outcome

**Fully functional** for the single-install path (`source-verified`); the
retire+rebuild once-key hole is tracked under stage 2 / F1. Runtime probe not performed.

