# Stage 3 — Dominance guard

## Question

Does `ancillaryDominanceGuard` actually stop ancillary income from dominating a season at a live boundary, as documented?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:11` states the dominance guard "stops ancillary income from dominating the score" and that the cap is enforced cumulatively within a phase. `src/farmbench/engine/ancillary-income.ts:2-9` is even stronger: ancillary income "can never dominate the benchmark." A source that repeatedly hits its cap is supposed to stop being a dominant strategy.

## Live caller chain

`src/farmbench/tools/registry/finance.ts:5` imports the helper; `#recordAncillaryIncome:1838` calls `ancillaryDominanceGuard(grossCents, phase)`. The guard itself is `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard:174-179`:

```ts
return grossCents >= phaseAncillaryCapCents(phase);
```

Its boolean is stored in `dominanceTripped` and used at `finance.ts:1849` (`dominanceBlocked = dominanceTripped && remainingCap === 0`), at `:1851-1853` to zero the recorded amount, and at `:2016-2033` to emit a high-severity notice. So the helper **is live**, but it only compares one call's gross to one phase's cap; it receives no season total.

## What works

- The boundary fires at the live call site. Probe B1: gross `10000` with morning cap `6000` set `dominanceTripped: true`; after the first call used the full `6000`, the next call had `remainingCap === 0`, `dominanceBlocked: true`, and `recordedCents: 0`.
- The guard is not advisory-only: `dominanceBlocked` changes the ledger posting (cost-settlement probe I1: blocked call posts only costs, `netCents: -2000`, no `custom_work` credit).
- The dominance notice is live and names the ceiling (`NOTICE-ANCILLARY-DOMINANCE-…`, `finance.ts:2016-2033`), observed 1099+ times in the season probes.

## What is broken or missing for an AI agent

- **The guard has no season boundary.** `state.extendedSystems.ancillary.incomeCents` is the season accumulator (`src/farmbench/engine/state/types.ts:219-225`) and is written at `finance.ts:2034-2045`, but the guard never reads it; `prior.incomeCents` is read only to report `seasonIncomeCents` (`finance.ts:1854`). Caps reset whenever `capPhase`, `capDay`, or `capYearIndex` changes (`finance.ts:1840-1846`), so the same offer can be farmed every phase of every day.
- **Full-season evidence.** Probe H1 (`ancillary-season-probe-v2.ts`): 1464 ticks, 366 successful calls in *each* of morning/afternoon/evening, zero failed codes, `seasonIncomeCents: 7137000` ($71,370), cash +$63,268.76, NAV +$60,218.92 from an opening NAV of $211,660 (~28%). `docs/reference/scripted-year-baseline.json` seed 1 shows the full scripted farm earns only $4,359.67 profit — the ancillary-only loop earns roughly 14–16× more, with no planting or harvesting.
- **Notice semantics are inverted relative to intent.** The "high-severity" notice fires on the first capped call *of every phase* (`dominanceTripped && !dominanceBlocked && alreadyRecorded === 0`), not when a season-level dominance threshold is crossed; the season probe produced 1464 ancillary notices (≈4/day). It is advisory noise, not a season guard.
- **Night cap is a dead seam.** `PHASE_CAP_CENTS.night = 3000` (`ancillary-income.ts:21-26`) is unreachable: the tool is phase `M/A/E` (`finance.ts:1720`) and the handler coerces `night` to `evening` at `:1835-1837`. The season probe never observed an agent-visible night phase across 1464 ticks (night is executed inside `end_phase`, then Reflection opens).

## Fix

1. Extend the guard to a season boundary: `ancillaryDominanceGuard(grossCents, phase, seasonIncomeCents, seasonCapCents)` and pass `prior?.incomeCents ?? 0` plus a documented annual cap (e.g., a fixed fraction of opening NAV) at `finance.ts:1838`. Scale or block `recordedCents` when the cumulative cap is exhausted, not only when `remainingCap === 0`.
2. Persist `seasonIncomeCents` and `seasonCapCents` in the `ancillary` seam and surface both in `buildObservation` so the agent sees the real headroom.
3. Emit the high-severity dominance notice only when the *season* ceiling is reached, and deduplicate the routine `ANCILLARY_INCOME` notice.
4. Either make the night cap reachable (a night-callable preview/settlement seam) or delete `night` from `AncillaryPhase`/`PHASE_CAP_CENTS` and document three caps.

## Evidence citations

`src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard:174-179`, `#PHASE_CAP_CENTS:21-26`; `src/farmbench/tools/registry/finance.ts:1835-1853`, `:2016-2045`; `src/farmbench/engine/state/types.ts:219-225`; probes `B1`, `H1`, `A0`, `L1`; `docs/reference/scripted-year-baseline.json` seed 1.
