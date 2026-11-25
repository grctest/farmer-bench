# Step 1 — Find mutations

Locate assignments into state objects, `push`/`splice`/`sort` on state arrays,
and direct writes to nested domain records. Analysis-only: no code changed.

## Result: no in-place `FarmState` mutation found

### Direct property writes into state

A grep for `state.<path> =` / `+=` across `src/` returns only two matches, both
type annotations rather than writes:

- `src/farmbench/engine/bees.ts:786` — `let hiveHazardNotices: typeof state.notices = [];`
- `src/farmbench/engine/bees.ts:1198` — `let winterLossNotices: typeof state.notices = [];`

A grep for `next|current|advanced|updated|result.<path> =` finds only local
accumulators in `src/farmbench/engine/ledger.ts:147,149,217,218,232,234`
(`result.debits += …`, `result.credits += …`), which are fresh reduce objects,
not state.

`Object.assign(` does not occur anywhere in `src/`.

### `delete` sites — all on fresh copies

| Site | Operand is a copy? |
|---|---|
| `src/farmbench/engine/land-enterprises.ts:251` | `const next = { ...field }` at `:250`, then `delete next.enterpriseUse` |
| `src/farmbench/engine/land-enterprises.ts:304` | fresh `next` copy in the mapped field list |
| `src/farmbench/engine/owner-exposure.ts:82` | `const extendedSystems = { ...state.extendedSystems }` at `:81` |
| `src/farmbench/engine/livestock-tick.ts:1103` | `const base = { ...finalHerd }` at `:1100-1102` |
| `src/farmbench/engine/poultry.ts:461-462` | `const nextBatch = { ...batch, … }` at `:457-460` |

### Array mutators — all on locals or fresh copies

Representative verified sites (not exhaustive):

- `src/farmbench/engine/waste-system.ts:281,296,352` — `applications` is
  `[...(next.programsState?.applications ?? [])]`, a fresh array.
- `src/farmbench/engine/livestock.ts:438-440` — `notices = [...state.notices]`
  before `notices.push(...)`.
- `src/farmbench/engine/livestock-husbandry.ts:193,207-595` — `notices` is a
  local `string[]`.
- `src/farmbench/engine/automation.ts:140` — `executions` is a local `[]`.
- `src/farmbench/engine/elevator.ts:524-542` — `offers` is a local array built
  in the buyer loop; `.sort(...)` at `:542` mutates only that local.
- `src/farmbench/engine/community.ts:334,399-409` — sorts operate on
  `[...(state.neighbours ?? [])]` copies.
- `src/farmbench/engine/worker-performance.ts:230` —
  `[...(state.taskAssignments ?? [])].sort(...)`.

### Indexed writes (`arr[i] = …`) — copies across the state-touching surface

Every sampled indexed write is preceded by a copy:

- `src/farmbench/engine/crop-operations.ts:260,390,985,1050` —
  `const fields = [...state.fields]` before `fields[fieldIndex] = { … }`
  (`:295,393,986,1066`); the `:530` variant uses `state.fields.map(...)`.
- `src/farmbench/engine/crop-completion.ts:676,769,1208,1385` — same copy pattern
  before `:720,772,1210,1233,1387`.
- `src/farmbench/engine/scheduler/zone-commit.ts:105` — `const fields =
  [...state.fields]` before `:110-166` writes. (The dead `stamp` local noted by
  the earlier audit is gone; `:106` is now the `switch`.)
- `src/farmbench/engine/memory.ts:541-551,582-619` — `sections`, `archive`, and
  `entries[section]` are all fresh copies before assignment/`delete`.
- `src/farmbench/engine/forage.ts:474-475,580-581` — `fields = [...current.fields]`.
- `src/farmbench/engine/land-enterprises.ts:246-257`,
  `src/farmbench/engine/owner-exposure.ts:79-83` — return new state with copies.

### Tool handlers (mutation originates here per `lat.md/simulation.md`)

`dispatcher.ts:1386` passes `session.run.state` straight to `tool.invoke(...)`;
handlers must therefore rebuild. Verified fresh-copy discipline:

- `src/farmbench/tools/registry/operations.ts:305-311,365-366` —
  `const rules = [...(state.automation?.rules ?? [])]` before `splice`/`push`.
- `src/farmbench/tools/registry/markets.ts:1127-1132` —
  `const livestock = [...state.livestock]` before `splice`/index write.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts:407-416` —
  `const livestock = [...state.livestock]`.
- `src/farmbench/tools/registry/programs.ts:621-656` — `nextApplications =
  [...applications]` before `push`/`filter`.
- `src/farmbench/tools/registry/insurance.ts:650-653` — `applications` comes
  from `.filter(...)`, then `push`.
- `src/farmbench/tools/registry/machinery-logistics.ts:678-699` — `next` is a
  fresh `[]`.
- `src/farmbench/tools/registry/machinery-configure.ts:365,379-388` —
  `let workOrders = state.workOrders` then `workOrders.map(...)` rebind.
- `src/farmbench/tools/registry/machinery.ts:1341,1348-1350` —
  `let machines = next.machinery.machines` then `machines.map(...)` rebind.

### Aliased-then-mutated references

`let X = state.<container>` aliases are common (e.g. `ledger`, `inventory`,
`fields`, `detailGenetics`), but each sampled one is either read-only or
rebound through a pure helper before any write:

- `src/farmbench/engine/livestock.ts:362,379-380,388,409,467-492` —
  `ledger`/`inventory` are rebound via `postBedding`/`.map`, `fields` via
  `.map`; `detailGenetics` is replaced by `advanceHerdDetail` results.
- `src/farmbench/engine/livestock-tick.ts:516-520,727-733,1190-1194` —
  `fields` rebound to `grazedFields` from
  `src/farmbench/engine/livestock-tick-helpers.ts:140-151` (`fields.map`), then
  stored back on a new result object.
- `src/farmbench/engine/owner-lifecycle.ts:185-201` — `notices` rebound via
  `[...notices, newNotice]`.
- `src/farmbench/engine/supply-shocks.ts:395` — `let ledger = next.ledger`,
  rebound via the night finance helpers.

### Tick-boundary context

`src/farmbench/engine/tick.ts:93` sets `systemContext.completedClock = state.clock`
(a shared reference). No system writes to it: a grep for
`completedClock.<field> =` / `context.completedClock =` returns no assignments
(only reads such as `src/farmbench/engine/scheduler/index.ts:1272`,
`src/farmbench/engine/livestock.ts:361`, `src/farmbench/engine/bees.ts:813`).

## Conclusion for step 1

The in-place-mutation class described by the prompt is absent from current
source. The remaining exposure is that the guarantee is conventional, not
enforced — see `findings-and-fixes.md` M-01, L-01, L-02, L-03.
