# Stage 1 - Orientation

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - source-only, runtime **not re-probed** (no dispatcher probe
authorized).

## Scope

The persona must be able to discover, before investing: the agritourism offerings and their
season/headcount/price terms, existing energy sites and digesters, the herd-size gate, the
non-crop policy prerequisite, the capital needed, and the decommissioning liabilities carried
into NAV.

## Tool surface

| Tool | Domain / phase | Schema source | Registration | Availability predicate |
| --- | --- | --- | --- | --- |
| `get_enterprise_status` | markets / `*` | generated (read narrowing) | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` order 136 | none (`available`/`prerequisite` absent) |
| `get_non_crop_insurance` | insurance / `*` | generated (read narrowing) | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` order 32 | none |
| `get_upcoming_obligations` | finance / `*` | generated | `src/farmbench/tools/registry/finance.ts#financeToolEntries` order 26.5 | none |
| `get_nav_breakdown` | observe / `*` | generated | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` order 6.6 | none |
| `get_power_status` | operations / `*` | hand-written via `schemaWithExtraArgs` | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` order 80 | none |
| `get_profit_levers` | finance / `*` | generated | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` order 151.5 | none |

## Trace

### `get_enterprise_status`

- **Public action / schema:** read-only by name; handler reads no argument. Provider schema is
  generated and narrowed to read arguments; handler ignores arguments.
- **Registration / availability:** one entry, `markets`, phase `*`, no predicate - visible in
  every phase and state.
- **Handler:** inline in `diversityToolEntries`; returns the persisted `diversified` collection,
  apiary counts/contracts, `ENERGY_ECONOMICS` with `paybackYears` and `navDeltaCentsPerAcre`,
  per-site condition/capacity/floor share/settlement day, digester status (herd gate, flat
  revenue, decommission, digestate lots, enabling tool), `standalonePowerSurplus` (advisory),
  total decommission liability, and the full `AGRITOURISM_OFFERINGS` table.
- **Engine mutation:** none (read).
- **Scheduler/Night caller:** none.
- **Persisted state / invariants:** reads `extendedSystems.diversified`, `structures`,
  `livestock`, `inventory`, `extendedSystems.power`; no writes.
- **Observation / alert:** also feeds the observation tail count
  `{events, energySites, digesters}` in `src/farmbench/engine/observe.ts#buildObservation`
  (present only when the seam exists).
- **Ledger / NAV settlement:** none.
- **Evidence class:** source-verified.

### `get_non_crop_insurance`

- **Public action / schema:** handler reads `policyId`, optional `lossDay`, `lossCents`,
  `incidentId`, `eventId`. The provider schema generated for this read does **not** contain
  `policyId`/`policy_id`: `src/farmbench/tools/registry.ts#readToolArgKeys` keeps only
  identity/filter/paging words that appear in the description, and the description never says
  "policy". `policyId` therefore resolves to `''` and the handler returns `UNKNOWN_POLICY`.
- **Registration / availability:** one entry, `insurance`, phase `*`, no predicate.
- **Handler:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` order 32;
  resolves the persisted policy, derives the loss from an incident/event/asset, computes notice
  met, coinsurance, deductible, already-settled and payout.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state / invariants:** reads `programsState.applications` (encoded policies),
  `programsState.funds`, `extendedSystems.incidents`, `events`, `structures`, `machinery`.
- **Observation / alert:** none.
- **Ledger / NAV settlement:** none; a quote only.
- **Evidence class:** source-verified (schema omission), committed-artifact
  (`docs/reference/tools/*.json` shows the same absence for the generated shard).

### `get_upcoming_obligations`

- **Public action / schema:** `horizonDays` optional; handler projects `upcomingObligationItems`.
- **Registration / availability:** `finance`, phase `*`.
- **Handler:** `src/farmbench/tools/registry/finance.ts#financeToolEntries` order 26.5.
- **Engine mutation:** none.
- **Scheduler/Night caller:** the same `upcomingObligationItems` feeds `Observation.cashFlow`
  every round and `farmPlanVariance`.
- **Persisted state / invariants:** reads scheduled items, term loans, obligations, wages,
  program markers.
- **Observation / alert:** high-severity finance alert when payables exceed cash.
- **Ledger / NAV settlement:** none.
- **Gap:** `accounts_payable` is not one of its sources, although
  `src/farmbench/engine/scoring.ts#outstandingObligationsCents` charges it to NAV. Energy and
  digester decommission payables and custom-work late payables therefore never appear on the
  payable wall (finding F18-17 covers the missing deadline; this is the same blind spot).
- **Evidence class:** source-verified.

### `get_nav_breakdown`

- **Public action / schema:** optional `section`, `cursor`, `offset`, `limit` (limit <= 25).
- **Registration / availability:** `observe`, phase `*`.
- **Handler:** `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`;
  computes `computeDetailedNav`, `forcedLiquidationBreakdown`, and publishes both basis sections
  with components, memo-only lines and reconciliation.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state / invariants:** reads all NAV seams.
- **Observation / alert:** none.
- **Ledger / NAV settlement:** read of `src/farmbench/engine/scoring.ts#computeDetailedNav` and
  `#forcedLiquidationBreakdown`; energy structures appear in `structures`, decommission payable
  in `obligations`, and the land-enterprise payment in the memo-only `landEnterpriseReceivable`
  line that is excluded from `total`.
- **Evidence class:** source-verified.

### `get_power_status`

- **Public action / schema:** optional `generatedKwh`; the hand-written schema also declares the
  whole common fallback vocabulary through `schemaWithExtraArgs` (Low finding F18-21). The
  handler reads only `generatedKwh`.
- **Registration / availability:** `operations`, phase `*`.
- **Handler:** `src/farmbench/tools/registry/operations.ts#operationsToolEntries` order 80.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none (the Night power advance is
  `src/farmbench/engine/automation.ts#runNightAutomations` -> `advancePowerNight`).
- **Persisted state / invariants:** reads `extendedSystems.power`
  (`src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` bounds it).
- **Observation / alert:** power outage/fuel alerts come from the observation tail, not this
  tool.
- **Ledger / NAV settlement:** publishes the engine export quote
  (`src/farmbench/engine/power-system.ts#powerExportQuoteCents`); no posting.
- **Misleading field:** `settlementDueDay: ENERGY_SETTLEMENT_DAYS` (365) is published for the
  export, but `settlePowerExport` has no day gate and settles any day (see stage 3). The
  `enablingTool` points at the alias `settle_power_export`.
- **Evidence class:** source-verified.

### `get_profit_levers`

- **Public action / schema:** optional `focus`; read-only.
- **Registration / availability:** `finance`, phase `*`.
- **Handler:** `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state / invariants:** reads `visibleValidatedProfitOpportunities` and
  `fullOpportunityReport`.
- **Observation / alert:** the observation reserves one of its 8 opportunity slots for a
  persona-critical sell-side lever (`src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES`).
- **Ledger / NAV settlement:** none.
- **Evidence class:** source-verified.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
| --- | --- | --- | --- | --- |
| 1 | All six orientation tools are registered exactly once and are provider-visible | source-verified | registry entries above; no `placeholder: true` | pass |
| 2 | All six are phase `*`, so no phase lock hides them | source-verified | `phase: '*'` on each entry | pass |
| 3 | `get_enterprise_status` publishes offering season/head/price, site status, herd gate, decommission liability and digestate lots | source-verified | `diversification.ts#get_enterprise_status` | pass |
| 4 | `get_non_crop_insurance` can name a policy from a native call | source-verified | `registry.ts#readToolArgKeys`; `TOOL_ARG_KEYS_BY_NAME` has `policyId` but the description does not | **fail** (F18-03) |
| 5 | `enroll_non_crop_policy` can be given a sum insured from a native call | source-verified | `registry.ts#mutationToolArgKeys`; description lacks "sum insured" | **fail** (F18-02, stage 2) |
| 6 | Decommission payables are on the payable wall | source-verified | `obligations-night.ts#upcomingObligationItems` has no `accounts_payable` source; `scoring.ts#outstandingObligationsCents` charges it | **fail** (F18-17) |
| 7 | Both NAV bases are readable and reconcile | source-verified | `observability.ts` `get_nav_breakdown` -> `reconcileNavBreakdown` | pass |
| 8 | Power status publishes grid/generator/export quote from state | source-verified | `operations.ts`; `power-system.ts#powerExportQuoteCents` | pass |
| 9 | Profit levers include agritourism, energy, digester and custom work with enabling tools | source-verified | `profit-opportunities.ts#PROFIT_OPPORTUNITIES` | pass |
| 10 | Opening state satisfies the digester herd gate | source-verified | opening herd head is 60 (`scenario.ts`), gate is 100 (`DIGESTER_MIN_HEAD`) | no - buy 40 head first |

## Stage verdict

**Partially functional.** The discovery surface exists and is phase-unrestricted, and the
status reads are state-derived. Two native-schema omissions (F18-02/F18-03) block the insurance
prerequisite reads/actions, the decommission payable is missing from the obligations wall
(F18-17), and the digester status names the wrong next tool once the herd gate is met (F18-20).
