# 04 — Drench decisions (`manage_herd_work action=drench`)

**Post-remediation status (2026-12-31): Fully functional.** HWD-01, HWD-02 and
HWD-04 are implemented and verified.

**Pre-remediation snapshot (2026-12-29): Partially functional.** The drench path is registered, reachable
and executes a real, state-derived decision: derived FEC from persisted
`parasiteProgramme` or a completed `fec` health task, `drenchEfficacy`, a
compounding resistance accumulator, `recordTreatment` withdrawal ticks, product
species/precision gates and one-time session completion. Caller `fecEpg` /
`daysSinceFec` are ignored and echoed as `ignoredArgs`. Two things block the
loop: the early-completion guard is an unregistered code (HWD-01), and on the
canonical opening farm a drench is both **unlicensed for the opening layer
flock** and **economically inert** because there is no paddock parasite load
(HWD-04).

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| Public tool / action | `manage_herd_work action=drench`, phase `M/A/E` → `tools/registry/herd-work.ts` | `source-verified` |
| Schema | `sessionId`/`session_id` + `product`/`product_id` required (conditional clause); `fecEpg` and `daysSinceFec` are declared but **not trusted** | `source-verified` |
| Derived FEC fallback | `derivedFec(state, sessionId)` in the tool: prefers `herd.parasiteProgramme.{fecEpg,lastFecYearIndex,lastFecDay}`; otherwise the most recent **completed** `fec` task in `herd.healthProgramme.tasks` → `fecEpg = round(result*1500)`, `daysSinceFec` from that date; else `null` | `source-verified` |
| Caller overrides | `fecEpg`/`daysSinceFec` supplied by the caller are collected into `ignoredArgs` and echoed on success **and** on failure; `derived === null` → `PRECONDITION_FAILED` with `enablingTool: 'run_herd_diagnostic'` | `source-verified` |
| Handler → engine | `runDrenchDecision(state, sessionId, product, derived.fecEpg, derived.daysSinceFec, clock, seed)` (`engine/herd-work.ts#runDrenchDecision`) | `source-verified` |
| Refusal order | `NOT_FOUND` → `WRONG_SPECIES` (wrong kind) → `ALREADY_CONTAINED` → gate (`NOT_YET_DUE` unregistered, HWD-01 / `CAPACITY_EXCEEDED`) → `UNKNOWN_HERD` → empty product/unlisted product `VALIDATION_ERROR` → `PRODUCT_SPECIES_MISMATCH` → `assessTreatmentPrecision` (`TREATMENT_OK` / `VET_SCRIPT_REQUIRED`) | `source-verified` |
| Product catalogue | `TREATMENT_PRODUCT_RULES` (`engine/livestock-husbandry.ts`): `wormer` is licensed for `sheep`, `beef_cow_calf`, `dairy_cow`, `swine` — **not** `layer`, so the opening `H-001` layer flock is refused `PRODUCT_SPECIES_MISMATCH` (HWD-04) | `source-verified` |
| Efficacy authority | `drenchEfficacy({ daysSinceFec, fecEpg, product, lastDrenchProduct, refugiaShare: 0.1 })` — in `engine/livestock-husbandry.ts`, **not** `application-constraints.ts`: targeted (≤ `FEC_VALID_DAYS` and FEC ≥ 200) + rotated → 0.95; repeated product → 0.6; blind → 0.6 with `refugia` → 0.6 else 0.45 | `source-verified` |
| Resistance accumulator | per-herd `drenchResistance` clamped 0..1: `+0.05` on `resistanceRisk`, `-0.02` on efficacy ≥ 0.9, `+0.01` otherwise; plus `+0.02` on a seeded `roll < 0.1` (`uniform(seed,'health.treatment',clock.day,'drench:<id>',0)`) | `source-verified` |
| Clean-out effect | targeted (efficacy ≥ 0.9): `healthPct = min(100, healthPct + round(efficacy*2))` **and** `parasiteProgramme.fecEpg = 0`; blind repeat only accrues resistance | `source-verified` |
| Withdrawal | `recordTreatment(herd.id, product, clock.ticks, rule.defaultWithdrawalTicks, undefined, sessionId)`; the treatment id is `TRT-<herd>-<tick>-<sessionId>` (unique per session) | `source-verified` |
| Sale gate | `withdrawalTicksRemaining = max(0, startedTick + withdrawal - currentTick)` inside `livestockSaleGate` (`engine/livestock-sale-gate.ts`), called by every live-head outlet: `cull_livestock`, `manage_livestock sell`, `sell_product`, auction, processor delivery, `send_to_processing` | `source-verified` |
| State mutation | session complete + `completedPhaseKey`; treatment appended to `herd.treatments`; health raised; FEC cleared when targeted; resistance/last product updated; ledger posts debit `labor` / credit `cash` for the 2,000 c session cost; direct chore counted | `source-verified` |
| Payload | `product`, `rotated`, `efficacy`, `resistanceRisk`, `resistance`, `note`, `withdrawalTicks`, `healthGain`, `burdenCleared`, `complianceCode`, `residueTestedProducts`, `costCents` (overtime only — HWD-02) | `source-verified` |
| One-time | `session.complete` guard returns `ALREADY_CONTAINED` with unchanged state | `source-verified` |
| Downstream economic effect | drench has no direct production effect; `parasiteLoadForHerd` (the only settlement caller of FEC burden) reads a **paddock's** persisted `parasiteLoad` and returns a zero load when `state.paddocks` is empty or the paddock has no persisted load — which is the opening scenario (HWD-04) | `source-verified` |
| Where the FEC came from | `manage_livestock action=fec_test` writes `parasiteProgramme.fecEpg`; `run_herd_diagnostic kind=fec` writes a 0..1 result on the health task | `source-verified` |

## Fabricated-FEC audit

The intended decision cannot be bypassed by a caller label:

- `fecEpg`/`daysSinceFec` sent to `manage_herd_work action=drench` are **never
  read** by the handler; they are echoed in `ignoredArgs` (success and failure).
- A drench with no persisted FEC source fails `PRECONDITION_FAILED` with
  `enablingTool: 'run_herd_diagnostic'`.
- A caller can still *choose* a blind drench (no fresh FEC) — the engine just
  scores it at 0.45–0.6 efficacy and charges resistance, which is the intended
  exposure.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Exactly one registry entry | Yes | `source-verified` |
| Reachable on opening farm (M/A/E) | Yes as a tool; a wormer is refused on the opening layer flock (HWD-04) | `source-verified` |
| Derived FEC from persisted state | Yes (`parasiteProgramme` then `healthProgramme.fec`) | `source-verified` |
| Caller FEC/weight ignored & echoed | Yes | `source-verified` |
| No-FEC call redirected | Yes via `PRECONDITION_FAILED` + `enablingTool` | `source-verified` |
| `drenchEfficacy` owner | `livestock-husbandry.ts` (correct) | `source-verified` |
| Compounding resistance | Yes, clamped 0..1 | `source-verified` |
| `recordTreatment` + withdrawal ticks | Yes | `source-verified` |
| Withdrawal blocks every live-head outlet | Yes — seven `livestockSaleGate` call sites | `source-verified` |
| Product / species / vet-script gates | Yes | `source-verified` |
| Clean-out realised | Yes — health + FEC clear + deworm care task | `source-verified` |
| Economic expression on the opening farm | **No** (HWD-04) | `source-verified` |
| Early completion fails cleanly | **No** — `NOT_YET_DUE` → `HARNESS_ERROR` (HWD-01) | `source-verified` |
| Runtime path exercised | Not probed | — |

## Findings

HWD-01 (High), HWD-02 (Medium), HWD-04 (Medium).
