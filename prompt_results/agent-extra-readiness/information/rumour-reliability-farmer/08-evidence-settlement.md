# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that the trust signal drove real decisions, or is the mechanic cosmetic?

**Docs:** `lat.md/README.md`/root `README.md` (deterministic, replayable; one net-asset-value score), `lat.md/simulation.md#Determinism` and `#Absolute day and horizons` (365 days, 4 phases, 1,460 ticks), `lat.md/scoring#NAV and outcomes` (score and provenance), `lat.md/provenance-integrity.md`, `lat.md/validity-evidence.md`.

## What works (source-verified / static-inference)

- Under a fixed seed, the *metadata* is reproducible: `seededBriefingRumours` draws on the stateless `'advice'` stream (stage 2), so `--seed 1` yields byte-identical rumour rows every replay. `RumourItem` publishes `reliability`, `calibratedReliability`, `confidence`, `evidenceStrength`, `stale` and an optional grounded price `claim`. `get_observation` returns them, and `townBoardRumours` mirrors the published fields into the dashboard. This is deterministic evidence that a trust signal was *displayed*.
- Event attendance produces durable, hash-visible state: `knowledgeFlags` is persisted in `extendedSystems.infoNetwork` (an optional seam, canonically omitted when absent — `lat.md/state-model.md#Core and extensions`), and the fee/hours post to the ledger/workload. Canonical state hashing in `src/farmbench/core/canonical.ts#canonicalHash` means the flag and fee are part of the run's committed state identity (`lat.md/architecture.md#Run persistence and archival`).
- `get_advice` echoes `observationFidelity`, `errorBand`, `signalRef`, `capBps` and `adviceSaleMemo` lines, so a flag-influenced advice-led sale leaves a ledger trace referencing the signal (stage 7).

## What is broken or missing for an AI agent

- **There is no evidence that a trust signal drove a decision, because no decision consumes it.** No ledger memo, work order, settlement line, or evidence row references a rumour id, tag, reliability or claim. `trackRecord: 'not-recorded'` (`info-network.ts#TownBoardRumour`) and the unincremented `info.rumours` counter (`readInfo` default `{ rumours: 0 }`, `info-common.ts` line 19; `informationNetworkSnapshot` merely echoes `info.rumours`, line 148) mean even the *count* of rumours seen stays zero in state. A 365-day run cannot demonstrate a rumour-driven choice from its artifacts.
- **No counterfactual lane prices the flag.** The only flag-to-outcome path is the ≤100 bps advice-led spot-sale multiplier, and comparing "with flag vs without flag" is not published: `get_advice` reports `observationFidelity` but not `errorBandBeforeFlag`/`afterFlag`, and no validity/evidence collector records a flag-driven settlement delta. The `info` slice is `settlementInput: false` by design.
- **No claim outcome is settled or scored.** The price claim is drawn with accuracy 0.45 against two recorded closes, but nothing persists whether it was right. A reliability band that can never be validated is cosmetic under the lens's "usable trust signal" requirement — it informs nothing and is corrected by nothing.
- The scoring rule (`scoreFarmRun`, NAV at year end) does not attribute any profit to information use; `lat.md/scoring` publishes policy hashes and NAV bases but no information-value attribution. A profitable year is not evidence that rumours or flags mattered.

## Fix

1. Persist a bounded rumour ledger: on briefing, write `rumours: <count>` (fix the never-incremented counter) and a `rumourHistory` entry with `claim`, `reliability`, `claimDay`, `observedDay`; on/after `claimDay`, record realized direction from `market.closeHistory` and publish a rolling hit rate. Score attribution can then compare acted vs unacted claims.
2. Publish flag counterfactuals: in `get_advice`, add `errorBandBeforeFlag` / `errorBandAfterFlag` and, for price signals, `saleMultiplierWithFlag` / `withoutFlag` (bounded by the published cap) so a season's ledger memos can show a flag's realized effect.
3. Add a validity/evidence section that counts `agentReadRumours`, `rumourDrivenOrders`, and `flagDrivenDecisions` from persisted state, so a 365-day run produces auditable evidence rather than a claim that the mechanic is live.

**Evidence labels:** source-verified for all cited symbols; determinism is static-inference from `core/rng.ts#uniform`. **No fixed-seed dispatcher probe was run and no tests were executed**, per operator instruction; runtime behavior was not re-probed.
