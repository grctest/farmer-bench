# Stage 4 — Enterprise addition

**Question (prompt §3.4):** drive a concrete purchase (`buy_livestock`,
`manage_bees action=establish`, `buy_machine`) — does `activeDomains` grow from
real state presence rather than from a config flag?

## What the design says

- `lat.md/state-model#State model#Active domains` — "Optional enterprises
  activate from state presence, not from configuration flags."
- `lat.md/tool-domains#Tool domains#Registry groups` —
  `availableToolsForState` applies `available(state)` and `prerequisite`
  domain gates; livestock-only mutation names are hidden until `hasDomain(state,
  'livestock')`.
- `lat.md/tool-plumbing#Tool plumbing#Bees and apiary` — `establish` is
  catalog-gated by `max_colonies` and `hive_value_cents`, books a debit
  `apiary`/credit `cash` ledger pair and allocates a deterministic colony id.
- `lat.md/tool-plumbing#Tool plumbing#Livestock sales and processing` —
  `buyLivestock` applies per-species `HERD_CAPACITY_CAPS` and books feed/water
  reserves.

## Live mutation chains (source-verified)

### `buy_livestock` → `livestock`

- Registration: `src/farmbench/tools/livestock/livestock.ts:103-150`,
  `name: 'buy_livestock'`, phase `M/A/E`, no `available`/`prerequisite` gate;
  closed `inputSchema` (`species`, `head`, `housing`, …) and
  `invoke: buyLivestock`.
- `src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock` (3476+)
  delegates non-dairy species to `buyLivestockFromSales`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
  (1812+) validates catalog species, caps, cash, reserves and then returns
  `state: { ...state, livestock, ledger, finance: { cashCents: accountBalanceCents(...) } }`
  at lines 2353-2373 (the `livestock` local is built at 2249-2262 and appended).
- Effect on `activeDomains`: `state.livestock.length > 0` → `'livestock'`.
  From the canonical opening this is **already true** (scenario.ts:223-237,
  789), so the purchase adds a herd but does not grow the domain set.

### `manage_bees action=establish` → `apiary` + `bees`

- Registration: `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`
  (42-54), `name: 'manage_bees'`, phase `M/A/E`, ungated.
- Router: `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`
  — `establish` branch at lines 273-354; checks
  `context.catalog.apiary.colony`, `max_colonies`, cash vs `hive_value_cents`,
  allocates a colony id, posts a balanced `apiary`/`cash` ledger pair, and
  returns `apiary: [...state.apiary, apiary]` (line 341).
- Effect on `activeDomains`: `state.apiary.length > 0` adds both `'apiary'` and
  `'bees'`. This is the clean growth path from a standard opening.

### `buy_machine` → `machinery`

- Registration: `src/farmbench/tools/registry/machinery.ts:828-836`,
  `name: 'buy_machine'`, phase `M/A/E`, ungated; handler at 837+ validates
  catalog equipment, tier, options, financing, lead time and posts a ledger
  entry, then calls `buyMachine(posted, machine, costCents, { cashAlreadyPosted: true })`
  (line 1268).
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (48-75) returns
  `machinery: { machines: [...state.machinery.machines, machine] }`.
- Effect on `activeDomains`: `state.machinery.machines.length > 0` →
  `'machinery'`; again already true from the starting fleet (scenario.ts:587,
  784). Note machines with lead time are appended immediately but not
  "delivered" (`machineDelivered`), which affects work execution, not the
  domain derivation.

## Settlement reality

Each handler returns a replacement `FarmState`; `dispatcher.ts#invokeToolCore`
validates it (`assertStateInvariants` + `assertNoCatalogReferences`, lines
1618-1640) and commits it (1641). No config flag is set anywhere. Capability
validation is **not** re-run here (see stage 3) — but as shown there that gate
is non-failing anyway.

## Verdict

- **Works:** all three purchases are real state mutations with ledger/cash
  settlement; derived domains grow exactly when the proving state appears.
- **Nuance (not a defect in the handlers):** from the canonical opening only
  bees/apiary (and MMP/aquaculture) actually *grow* `domains`; livestock and
  machinery are active from day 0. A baseline-vs-after system-set comparison
  should therefore use `manage_bees establish` (or a filed MMP / pond build).
- **No new finding** at this stage beyond the shared F1/F3 (no capability gate at
  commit) and F6 (no persisted activation record) in `findings-and-fixes.md`.
