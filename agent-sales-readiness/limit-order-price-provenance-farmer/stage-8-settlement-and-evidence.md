# Stage 8 — Settlement and evidence

The final check asks whether a fixed-seed 365-day year shows any limit/stop fill landing in cash, receivables, NAV or buyer standing, or whether both price surfaces are cosmetic. The committed seed-1 artifact shows an ordinary spot-sale year that loses money, contains no limit-order tool call, and has no fill field anywhere. The one attempted seed-1 probe aborted before producing a score, so there is no runtime evidence of a fill — and the source proves there cannot be one.

## What works

- The reference-year artifact is a real, committed 365-day result: `docs/reference/scripted-year-baseline.json:1-45` records `driver: scripted_farm_year`, `days:365`, `years:1`, seeds 1/2/3 with `outcome:'completed'`, opening NAV 26,586,000 and terminal NAVs 20,951,406 / 21,485,675 / 21,657,222. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- The driver genuinely sells grain and the cash is reflected in NAV: `src/farmbench/runner/scripted.ts:587-603` invokes `sell_spot` for saleable lots, and the ledger/NAV settlement path is live (Stage 7). The artifact also records `harvestedCropLots:1` for each seed.
- A provider-visible tool artifact exists and matches source: `docs/reference/tools/markets-12.json` shows `place_limit_order` with its honest "fills are NOT simulated" description and `priceCents`/`expiresDay` inputs. The 1460-tick four-phase clock is documented at [[lat.md/simulation#Simulation core#Phase clock]] and enforced in `src/farmbench/engine/clock.ts#PHASE_WINDOWS`.

## What is broken or missing for an AI agent

- **F-10 — no fill appears in any fixed-seed evidence.** `src/farmbench/runner/scripted.ts` contains no `place_limit_order` call (grep: none) and sells only via `sell_spot` (`:591`). The reference artifact has no `fill`/`limitOrder` field and its three seeds are all `profitable:false` (profitCents −5,634,594 / −5,100,325 / −4,928,778). No order-driven driver or scenario exists, so the persona's strategy cannot be replayed or scored at all. [[lat.md/validity-evidence#Baselines]]
- **F-10/F-03 — even a perfect order cannot move the score from its price source.** Because no fill path exists (Stage 3) and provenance never reaches the quote (Stages 4–5), the two documented surfaces are cosmetic: they can produce a resting notice and a price number, but not cash, receivable, NAV or buyer standing.
- **F-12 — the seed-1 probe was not reproducible.** One `bun run farmbench run --driver scripted_farm_year --seed 1` attempt did **not** hit the brief's expected `EIO reading .../rng.ts`; `bun` started the driver and then aborted with `Canonical JSON does not allow values of type undefined` (exit 1) before a score, NAV or fill could be observed. This is recorded honestly rather than as a fabricated successful probe; no live model provider was used. [[lat.md/validity#Validity#Publication gates]]
- `check-reference-year.ts` verifies NAV/profit/lot counts against a fresh dispatcher run but enforces no profitability floor (`[[lat.md/validity-evidence]]`), so the unprofitable baseline does not block publication and gives the agent no success criterion for an order-driven strategy.

## How to fix

- After F-01–F-07 land, add an order-driven lifecycle driver/scenario that places limit and stop orders on a fixed seed, lets the nightly close cross them, and publishes its score band alongside the scripted baseline; assert a non-zero fill count and a cash/receivable delta.
- Extend `scripts/check-reference-year.ts` (or a new check) to assert a profitability floor once economics are calibrated, and include a `fills`/`fillCents` reconciliation in the reference artifact so a cosmetic order path cannot pass.
- Investigate the seed-1 canonicalization abort (`src/farmbench/core/canonical.ts:89-92`) as a separate runtime gate: a driver that cannot finish denies the probe evidence this audit needed. Re-run the seeded probe once the environment is stable and replace this source-verified verdict with a probe-confirmed one.

## Evidence

Committed artifacts: `docs/reference/scripted-year-baseline.json:1-45`; `docs/reference/tools/markets-12.json`; `src/farmbench/runner/scripted.ts:587-603`. Source: `engine/observe.ts:667,1208-1338`; `engine/markets.ts:376-502`; `engine/clock.ts#PHASE_WINDOWS`; `core/canonical.ts:89-92`; `scripts/check-reference-year.ts`. Probe attempt (exact observed output): `$ bun src/farmbench/cli.ts run --driver scripted_farm_year --seed "1"` → `{"...":"run started","tool":"scripted_farm_year"}` then `Canonical JSON does not allow values of type undefined`, `error: script "farmbench" exited with code 1`.
