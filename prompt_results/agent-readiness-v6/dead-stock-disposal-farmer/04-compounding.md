# Stage 4 — Compounding: Night fines, cap, complaints, outbreak, cash clamp and ruleset

**Stage verdict: Works, with documentation drift.** The compounding pass is live, balanced, once-keyed, capped and cash-clamped; the outbreak draw uses the isolated `disposal.avian` stream. The only defect at this stage is that the sole ruleset is unconditional while a stale doc/comment says the pass is realism-gated.

## Evidence matrix

| Claim | Label | Source |
|---|---|---|
| `DISPOSAL_COMPOUND_BASE_CENTS=1_500`, `GROWTH=1.5`, `CAP=30_000`, `OUTBREAK_PER_LATE_DAY=0.03`, `OUTBREAK_CAP=0.25`, `PATHOGEN='enteric'`, `DEADLINE_DAYS=2` | source-verified | `src/farmbench/engine/livestock-husbandry.ts:1515-1528` |
| `disposalCompoundCharge(daysLate)` = `min(cap, round(base×1.5^late))` and `min(0.25, 0.03×late)` | source-verified | `livestock-husbandry.ts#disposalCompoundCharge:1631-1648` |
| `advanceDisposalCompounding` posts `payOrAccrue` (`fines`/`cash`), records a neighbour complaint, seeds `enteric` disease via `uniform(seed,'disposal.avian',...)`, and stamps once-keyed movement/night keys | source-verified | `livestock-husbandry.ts#advanceDisposalCompounding:1658-1772` |
| `payOrAccrue` clamps cash at zero and books any shortfall to `accounts_payable`; a `onceKey` makes replay a no-op | source-verified | `src/farmbench/engine/ledger.ts#payOrAccrue:373-414` |
| `disposal.avian` is a declared RNG stream | source-verified | `src/farmbench/core/rng.ts:69` |
| `createFinanceSystem` calls `disposalCompoundingNight` unconditionally; the helper's comment says "realism-gated inside" but reads no ruleset | source-verified | `src/farmbench/engine/finance-system.ts:176`; `src/farmbench/engine/finance/lifecycle-night.ts:41-47` |
| `realism_v1` is the only ruleset; `enableDisposalCompounding` is only invariant-checked | source-verified | `run-config.ts:202,233`; `invariants-extra.ts:2738-2742` |

## Complete trace

- **Public tools.** None mutate compounding directly. Reads: `get_herd_status.disposalCompoundingPreview` (`foundation.ts:432,476`), `get_observation.sales.disposal` (`observe-views.ts:1589-1620`).
- **Registration/availability.** `disposalCompoundingNight` is not a tool; it is a Finance Night wrapper in `finance-system.ts#createFinanceSystem`.
- **Handler/engine mutation.** `advanceDisposalCompounding(state, clock, seed)` iterates herds; for each stale death set it: posts charge via `payOrAccrue`, calls `nearestSensitiveNeighbour`/`recordNeighbourComplaint`, rolls outbreak on `disposal.avian` when `current.disease === undefined`, records `DISPOSAL_COMPOUND` notice id `NOTICE-DISPOSAL-<herd>-<year>-<day>`, and persists `disposalCompoundedMovementIds` trimmed to 512.
- **Scheduler/Night caller.** `createFinanceSystem` (canonical slot 14, after scheduler slot 4) → `disposalCompoundingNight` (`finance-system.ts:176`) → `advanceDisposalCompounding`. `runTick` advances the clock first and validates invariants after all systems (`tick.ts:98-119`).
- **Persisted state/invariants.** `extendedSystems.disposalCompoundedMovementIds` (both movement-key and movement-key@night forms), `ledger` once keys, `notices`; checked by `assertStateInvariants` and `assertLedgerBalanced`.
- **Observation/alert.** Night `DISPOSAL_COMPOUND` notice has no `enablingTool` (agent sees a fine without a named next tool).
- **Ledger/NAV.** Debit `fines`, credit `cash` (or `accounts_payable` when short); `finance.cashCents = accountBalanceCents(ledger,'cash')`; NAV includes cash (`scoring.ts:839`).
- **Exact symbols.** `livestock-husbandry.ts:1515-1528,1631-1648,1658-1772`; `ledger.ts:373-414`; `rng.ts:69`; `finance-system.ts:176`; `lifecycle-night.ts:41-47`.

## Verdict on the disposal-compounding gate

There is **no** separate `standard` mode to test neutrality against, and `advanceDisposalCompounding` reads no ruleset. The polite claim "realism_v1 gate verified" is **not** source-verifiable; instead the compounding path is unconditional under the sole `realism_v1` ruleset (DS-03 not reproducible). The `enableDisposalCompounding` field is declared and invariant-checked but has no live reader — so doc prose that says "off uses the flat dispose path" (`lat.md/livestock-systems.md#Disposal compounding and pen recovery actions`) is untrue in this checkout. This is reported as doc drift (DS-08), not as a functional gate defect.
