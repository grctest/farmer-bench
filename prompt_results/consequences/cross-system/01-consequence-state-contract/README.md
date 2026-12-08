# Consequence audit 01 — consequence state contract

## Scope
Audits whether a farm failure is carried as persisted, stamped, replay-stable state
(not a transient flag, notice or advisory projection) across the shared state seams
owned by `src/farmbench/engine/state/`, `persistence/`, `ledger.ts`, `scoring.ts` and the
observation/refusal gates. Individual enterprises are coupling paths only.

## Run identity
| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `standard` |
| Opening scenario | Standard cross-system opening |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (730 for carry-over); `realism_v1` only where zone/grid seams matter |

## Evidence classes
- **source-verified** — read directly in current `src/farmbench` source for this audit.
- **committed-artifact** — asserted by non-test `lat.md/` documentation.
- **historical** — prior `prompt_results/` text only; never used to establish current status.
- **runtime-probed** — none. Runtime was not re-probed (no fixed-seed public-dispatcher probe
  was authorized), so every behavioural claim is source-derived or a documented gap.

## Overall verdict
**Partially functional (technical support), Fully functional on settlement durability (economic basis).**
The contract surfaces (cause identity, severity, progression, spread, persistence, recovery,
valuation/refusal, settlement, observability, integrity) each resolve to a real persisted field with a
live writer and reader. Two medium gaps remain in idempotency/omission bookkeeping (see
`findings-and-fixes.md`), and four implementation-map documents named by the evidence contract are
absent from `lat.md/`.

## Enhancement pass
Verdict unchanged: Partially functional (technical support) / Fully functional (economic basis).
Counts: 4 confirmed / 1 corrected / 0 invalidated / 1 new. F4 was corrected to its current line
(`care.ts:712-719`) and widened to partial stamp pairs; NEW-01 records that a caller-supplied
distance can override persisted zone distance (latent: no live caller). See
`findings-and-fixes.md`.

## Technical-support result
- Persisted truth exists for every contract surface: `HerdState`, `FieldState`, `InventoryLotState`,
  `HealthEpisodeState`, `NoticeState` (`src/farmbench/engine/state/*`).
- Invariant hub `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`)
  validates shape, bounds, uniqueness and ledger/cash parity on every tick and persisted read.
- Snapshot hashing `writeSnapshotImpl`/`parseSnapshotRow` and canonical hashing bind state to bytes.
- Gaps: bounded care ring weakens exactly-once; ledger-less herds are outside the neglect penalty.

## Economic result
- `computeNav` / `forcedLiquidationNav` / `scoreFarmRun` use one fold with dual basis
  (`src/farmbench/engine/scoring.ts`), so a damaged asset is marked down in both holding and
  forced bases. `postLedgerEntry` is balanced and once-keyed (`src/farmbench/engine/ledger.ts`).

## Coverage caveats
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
  and `lat.md/navigation.md` do **not** exist in this checkout, despite being named as the current
  implementation map. Claims routed through them are treated as historical/unverified.
- No prior cross-system audit exists under `prompt_results/consequences/cross-system/01-...`, so the
  "Resolved since prior audit" section is empty by fact, not omission.
- Full behavioral replay (seeds 2/3, 730-day, `realism_v1`) was not executed; those rows are
  source-derived assertions, not runtime-probed.
