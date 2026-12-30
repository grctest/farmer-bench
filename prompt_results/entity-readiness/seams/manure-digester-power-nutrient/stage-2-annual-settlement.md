# Stage 2 — Annual settlement

## Scope

`settleBiogasRevenue` pays the published flat annual amount once per year, mints a
uniquely id'd digestate lot from recorded head count, and refuses a second settlement in
the same year.

## Public surface and registration

| Item | Value | Source |
|---|---|---|
| Tool | `settle_biogas_revenue` | `tools/registry/diversification.ts:386-417` |
| Domain / phase | `markets` / `M/A/E` | `diversification.ts:388-390` |
| Input schema | `{ action }` | `input-schema-fallbacks.json` |
| Caller-authority fields | none declared; caller `amountCents` is accepted by the domain
  validation schema and silently ignored (no `ignoredArgs` echo — F9) | `registry.ts:261-291`,
  `runner/tool-validation.ts:134-160` |

## Handler and engine trace

- Handler: `diversification.ts:391-416` calls `settleBiogasRevenue(state, state.clock)`.
- Engine: `diversified-enterprises.ts#settleBiogasRevenue` (`:1467-1634`).
- Preconditions before any posting:
  - no digester → `PRECONDITION_FAILED`, `enablingTool: 'build_digester'` (`:1470-1478`);
  - herd `< 100` → `SCALE_NOT_MET`, `enablingTool: 'buy_livestock'` (`:1482-1490`);
  - `!powerAvailable(state)` → `PRECONDITION_FAILED` (`:1493-1502`);
  - `digester.lastSettledYearIndex === clock.yearIndex` or ledger once-key present →
    `ALREADY_SETTLED` (`:1506-1511`).
- Once key: `biogas-settlement:<lifecycleKey>:<yearIndex>`, where lifecycle key is
  `<id>:<installedYear>-<installedDay>:<capital>` (`:520-522, 545-549`).
- Amount: flat `digester.annualRevenueCents = DIGESTER_ANNUAL_REVENUE_CENTS` (1,000,000).
  The comment/constant record the declared product decision
  `BIOGAS_REVENUE_IS_FLAT = true` (`:326-330`).
- Digestate: `digestateKg = max(1, head × 10)` from current head count;
  `valueCents = kg × 2`; `handlingCostCents = kg × 1` (`:1513-1515`).
- Lot id: `DIGESTATE-${digester.id}-${clock.yearIndex}` (`:1580`).

## Ledger and state

| Posting | Debit | Credit | Once key |
|---|---|---|---|
| Biogas contract settlement | cash 1,000,000 | other_income 1,000,000 | `biogas-settlement:...` |
| Digestate booked to inventory | inventory `value` | other_income `value` | — |
| Digestate production basis | fertilizer `value` | cash `value` | — |
| Digestate handling | fertilizer `cost` | cash `cost` | — |

- Persists `inventory = [...inventory, { id: digestateLotId, productId: 'digestate',
  quantity: digestateKg, unit: 'kg', valueCents: digestateValueCents }]` (`:1597-1604`).
- Persists `digesters: [{ ...digester, lastSettledYearIndex: clock.yearIndex }]`
  (`:1612-1615`).
- `finance.cashCents` recomputed from the ledger (`:1609-1612`).
- Returned `revenueCents` from the engine is `annualRevenueCents - digestateCostCents`
  (`:1583`), but the tool **overrides** it with the gross `DIGESTER_ANNUAL_REVENUE_CENTS`
  (`diversification.ts:400-406`) — see F4/F8.

## Defect — retire + rebuild double settlement (F1, High)

`nextDiversifiedAssetId` scans only the live `current.digesters` (`:558-570`), so after
`retire_enterprise` empties the list, rebuilding on any later day recreates id
`DIGESTER-<year>-1`. `diversifiedLifecycleKey` includes the install day, so the second
settlement once key differs and does not match the first; `lastSettledYearIndex` is fresh.
Result: a second flat 1,000,000c payment in the same crop year, plus a second lot with the
same id `DIGESTATE-DIGESTER-<year>-1-<year>` (inventory id uniqueness is not invariant-checked).

## Observation

- `get_enterprise_status.digesterStatus` publishes `lastSettledYearIndex` and digestate
  lots (`diversification.ts:580-600`), but its `enablingTool` never becomes
  `apply_digestate` (F5).
- `observe-views.ts:2650-2678` marks `settledThisYear` and always sets
  `enablingTool: 'settle_biogas_revenue'`; the digestate lot is omitted from the slice.
- No Night/scheduler caller exists: settlement is agent-triggered only.

## Stage evidence matrix

| Gate | Expected | Observed | Evidence |
|---|---|---|---|
| Exposed | one entry, `markets`, `M/A/E` | yes | source-verified |
| Reachable | digester, herd ≥ 100, power, cash not required | yes | source-verified |
| Executed | handler → engine → ledger/inventory | yes | source-verified |
| Effective | flat payment, digestate from head count | yes | source-verified |
| Once-per-year | second call same digester-year refused | yes unless retire+rebuild (F1) | source-verified |
| Observable | status discloses settled state | partial; wrong enabling tool / no lot in slice | source-verified |
| Durable | once keys survive replay | once key + stamp; rebuild changes both keys | source-verified |

## Stage outcome

**Partially functional** (`source-verified`): the settlement path itself is alive and
correct for a single digester, but a retire+rebuild sequence can settle twice in one year
and duplicate a lot id (F1). No runtime probe was performed.

