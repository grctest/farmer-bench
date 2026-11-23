# Stage 6 — Default-run probe

The persona's core suspicion is that the default `--seed 1` run silently settles direct and skips delivery entirely. A fixed-seed dispatcher probe was executed and confirms this: with `configId=standard` and no `state.elevator`, `deliveryEnforcementEnabled` is false, and `sell_spot` posts cash with no buyer, no delivered lot id and no queue metadata. The `scheduleHaul: true` argument used by the shipped scripted driver is a no-op in this path because it is only read inside the enforcement branch.

## What works

- Plain run parameters are deterministic and observable: probe A returned `configId=standard`, `enforceDefault=false`, `elevator=undefined` from `createRun({ seed: '1' })`. [[lat.md/simulation#Determinism]]
- Default `sell_spot` settles real cash against a real lot: probe B returned `OK` with cash +4,987 cents from a 10 bu corn lot at a 500 c/bu quote (`revenue=5000`, `friction=13`), and no `buyer`/`deliveredLotId` keys. This is genuine state mutation, not a notice.
- Enabling the gate per call is immediate and reversible: probe D `enforceDelivery:true` on the undelivered lot → `DELIVERY_REQUIRED`, cash delta 0; probe E after marking the lot delivered → `OK` with delivery metadata. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **Default run never evaluates the enforcement branch.** `deliveryEnforcementEnabled` (`market-system.ts:54-81`) returns false because `configId='standard'` (`scenario.ts:435`), `state.elevator` is undefined (no production writer), and no extended flag is seeded (Stage 2). The `if (enforceDelivery && ...)` guards in `sell_spot` (`registry/markets.ts:270,484,617`) are skipped.
- **`scheduleHaul` is silently ignored when enforcement is off.** It is only read inside the `if (enforceDelivery && preflightLot !== undefined && !delivered)` block (`:270-288`). The committed reference driver passes `scheduleHaul: true` (`src/farmbench/runner/scripted.ts:604-609`) but still settles direct — the argument gives a false impression of a hauled, delivered sale.
- **A caller can explicitly defeat a mandate.** `override === false` returns false unconditionally (`market-system.ts:59`); an agent can pass `enforceDelivery:false` to force direct settlement even if a run-level flag is later added.
- **The two-run experiment cannot be run as designed.** The persona wants "one default run and one with delivery enforcement enabled." There is no CLI/config switch for the second run — only a per-call argument the prompt and observation never mention (Stages 1–2).

## How to fix

- Expose a run-level `--delivery-enforcement` flag and seed a stored state field; update the scripted driver to set it so the reference year actually exercises delivery. Remove or escalate-only the `enforceDelivery:false` override.
- Either honour `scheduleHaul` unconditionally (schedule before any spot sale) or reject it with a clear `NO_DELIVERY_ENFORCEMENT` code when enforcement is off, so it is never a silent no-op.
- Add a `deliveryEnforcement` field to `buildObservation` and to `PROFIT_OPPORTUNITIES` so an agent can tell which of its two runs is enforcement-enabled.

## Evidence

Seed-1 dispatcher probe (verbatim outcomes): `A configId=standard enforceDefault=false elevator=undefined`; `B default-sell code=OK delta=4987 dataHasBuyer=false dataHasDelivered=false`; `D enforced-undelivered code=DELIVERY_REQUIRED ... cashDelta=0`; `E enforced-delivered code=OK buyer=spot_elevator delivered=L-P3`. Source: `market-system.ts:54-81`; `scenario.ts:435`; `registry/markets.ts:218-288,484,617`; `scripted.ts:604-609`. Runtime caveat: Info F-07 (intermittent EIO) — probe executed successfully here, numbers recorded as observed.
