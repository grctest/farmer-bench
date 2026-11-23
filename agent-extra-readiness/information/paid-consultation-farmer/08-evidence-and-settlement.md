# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that all four guarantees held, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/architecture.md#Run lifecycle:15-19` says a run moves through creation, interactive phases, nightly ticks and scoring. `lat.md/simulation.md#Tick ordering:13-17` fixes one canonical system order; `lat.md/finance.md#Night settlement:13-17` places finance in that order. `lat.md/information-programs.md#Professional consultations:51-55` is the mechanic under audit.

## What works

- The CLI baseline runs a full season: `bun run farmbench run --seed 1` → 1460 steps, `navCents 21175513`, final hash `dbf0ca3e…`. `bun run farmbench smoke --seed 1` → 4 phases, hash `e4f7b0d0…`.
- A seed-1 dispatcher year that books one consult per specialist on day 1 (`probe-consultation-year.ts`) reached `1:1:morning` with `phaseTransitionsObserved: 1094` and `rejectedEndPhaseCalls: 1092` from reflection windows. All six consults resolved (`resolved: 6`, `unresolved: 0`), with `suggestions` limited to `treat`, `seek_second_opinion`, `no_action`, `change_plan`.
- Settlement evidence is observable in state: `professional_fees = 107000` (the exact sum of the six published fees), `finalCash = 8133845`, and `replyReadyNotices = 6` (`CONSULT_REPLY_READY`). `assertStateInvariants(st)` returned `ok` at year end, so the added consultation seam did not corrupt canonical state.
- Fee, latency, cap and closed vocabulary are therefore **not cosmetic**: each is a live state mutation on a production path (tool → engine → night tick → ledger → invariant).

## What is broken or missing for an AI agent

- **The settlement evidence is not aggregated into an agent-visible receipt.** The 6 `CONSULT_REPLY_READY` notices are in `state.notices` but the reply-visibility probe found none in `get_observation`'s `notices`; the only consult alert is `Consult reply pending from vet`. There is no year-end report tying fee totals, arrival days, confidences and cap usage together. An agent must reconstruct the four guarantees by polling `manage_consultation status` and reading the ledger.
- **Scope is the one guarantee that fails over the year.** The same year-end probe records cross-domain bookings (vet `health`, agronomist `crop`, etc. are in-domain there, but Stage 5's seed-1 probe proved `vet+finance`, `agronomist+contract`, `lawyer+health` are accepted), so a 365-day run cannot demonstrate scoped confidence without enforcing F1.
- Status is unreadable in the morning reflection window (`statusCodeAtEnd: PHASE_NOT_ALLOWED`, `data: {tool:'manage_consultation', phase:'reflection'}` at `1:1:morning`), so the natural year-end readback is blocked until the afternoon.

## Fix

1. Add a `consultation` summary to `buildObservation` (fees paid, replies ready, confidences, cap usage per specialist) and keep resolved requests visible in `consultationAlerts` as `ready` alerts, so the four guarantees are observable without manual ledger reads.
2. Implement the scope map from Stage 5 before claiming a season demonstrates scoped confidence.
3. Either allow `manage_consultation` in reflection (`phase: 'M/A/E/R'`) or document that year-end status readout must happen in an afternoon/evening round.

## Evidence citations

`src/farmbench/engine/facade.ts#endPhase:232`; `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER:32`; `src/farmbench/engine/finance-system.ts:85,120`; `src/farmbench/engine/consultation.ts#consultationAlerts:314-335`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:133`; seed-1 probes `bun run farmbench run --seed 1`, `bun run farmbench smoke --seed 1`, fields `endClock`, `totalConsults`, `resolved`, `suggestions`, `professionalFeesBalance`, `replyReadyNotices`, `statusCodeAtEnd`, `invariantAtEnd`.
