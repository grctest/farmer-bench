# The subscription-timeliness farmer — audit

Prompt: `prompts/extra-prompts/information/04-subscription-timeliness-farmer.md`
Audited: 2026-12-28 against the current `src/` and `lat.md/` tree, fixed seed `1`.

Lens: paid information subscriptions should buy **real reading fidelity, timeliness and visit-cost relief** — not just improved metadata — and the paid-for change must reach a delivered reading and a decision. This audit checks that narrow systems contract end to end through the public tool surface.

## Verdict

**Ready — all seven original findings are implemented and verified (2026-12-31).**

The original audit verdict (2026-12-28) was "Works with defects." Every
flagged defect below was subsequently fixed at the root cause and re-verified
at seed `1`; see the "Implementation status" section at the end of
[findings-and-fixes.md](findings-and-fixes.md) for the per-finding fix, file and
test/probe evidence.

The core mechanics are live and observable at fixed seed `1` through `createRun` + `createSession` + `invokeTool`:

- `subscribe` is registered and callable in every phase, debits cash (`10,000,000 → 9,976,000c` for `market_news`) and charges setup owner-hours.
- `subscriptionNoiseMultiplier` and its source-scoped wrappers are wired into real readings: scouting noise multiplier `1 → 0.65`, precision `0.45 → 0.643`, and the subscribed scouting read is closer to truth on every scouted key; weather forecast bands narrow (`tMaxC` p10–p90 `10.4–14.8 → 11.5–13.7`).
- `advisedLagDays` really moves delivery: `market_analyst` price read moves from `lagDays 1`, `dueAt day 2`, to `lagDays 0`, `dueAt day 1`, and the signal is delivered the same night.
- `advisedVisitCostCents` really settles: an uncovered `crop_consultant` visit debits `15,000c` through `professional_fees`/`cash` ledger entries; the covered visit charges `0c` with `subscriptionWaiver: true`.
- The delivered price signal is consumed by `sell_spot` through `adviceSaleDecision → adviceSalePriceMultiplier` (seed 1: engine quote `462c/bu → 467c/bu`, a real `+1%` capped adjustment).

The original audit defects (all now fixed and verified):

1. **F-01 (High)** — `get_advice` weather topics are rejected by `assertAdviceState` (`INVARIANT_VIOLATION: weather advice request is invalid`), so `weather_premium`'s covered source (`paid_weather_service`) can never deliver an advice reading. The subscription's fidelity and timeliness are unreachable through `get_advice`.
2. **F-02 (Medium)** — A fresh seed-1 `get_observation` has no `info` slice and no subscription catalogue (`catalogues` lists sensors only; `opportunities` has no `subscribe` row), so `buildObservation` does not surface available subscriptions until some info state write creates `extendedSystems.infoNetwork`.
3. **F-03 (Medium)** — `get_advice`'s `sources` list reports `coveredBySubscription: true` for sources that are simply free (`neighbour_coffee`, `extension_bulletin`, `farm_lender`, `equipment_dealer`) even with zero active subscriptions.
4. **F-04 (Medium)** — Retained advice reads retroactively recompute `chargedCostCents` and `deliveredLagDays` from the *current* subscription set: after a `50,000c`/lag-1 visit, buying `market_news` rewrites the stored read to `chargedCostCents: 0`, `deliveredLagDays: 0`.
5. **F-05 (Medium)** — `advisory_desk` (60,000c) covers only `farm_lender` and `equipment_dealer`, both already `0c` per visit and `lagReductionDays: 0`; its advertised fee waiver has no cash value and there is no timeliness change (only noise `0.55×`).
6. **F-06 (Low)** — `get_info_network` and `get_subscriptions` catalogues omit `enablingTool: 'subscribe'`; only `get_value_of_information.pricing.subscriptions` and the `buildObservation` info slice carry it.
7. **F-07 (Low)** — Lag reduction is real for only two of four offers (`market_news → market_analyst`, `agronomy_service → crop_consultant`); `weather_premium` and `advisory_desk` declare `lagReductionDays: 0`.

After the fixes, `get_advice` weather topics return `OK` and pass the state
invariants, fresh observations carry the `info` slice and the subscription
catalogue with `enablingTool: 'subscribe'` on every surface, `coveredBySubscription`
reflects real paid coverage, retained reads keep their original charge and lag,
`advisory_desk` shortens the covered lender lag, and the documented lag
reduction is offer-scoped (the weather source already lags 0 days).

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes. A full 365-day dispatcher probe was **not** run: the committed `realism/bench/bench.json` records `2,407,857 ms` for one 1,460-tick year in this environment. The evidence is a seed-1 multi-day dispatcher probe (days 1–5) plus the day-365 expiry-boundary probe.

## Evidence classes

- `doc-verified` — `lat.md` section/anchor read against the current docs tree.
- `source-verified` — current source path read with its live caller chain named.
- `runtime-probed` — executed through `createRun` + `createSession` + `invokeTool` with seed `1`; script and captured output are under `probes/`.

## Report contents

- [01-orientation.md](01-orientation.md) — does observation/info read surface subscriptions and `subscribe`?
- [02-tool-exposure.md](02-tool-exposure.md) — is `subscribe` registered, routed and callable at seed 1?
- [03-fidelity-effect.md](03-fidelity-effect.md) — does `subscriptionNoiseMultiplier` tighten real readings?
- [04-timeliness.md](04-timeliness.md) — do `advisedLagDays`/`advisedVisitCostCents` buy real lag/fee relief?
- [05-reading-delivery.md](05-reading-delivery.md) — does the delivered reading change value?
- [06-cost-settlement.md](06-cost-settlement.md) — is the visit cost a real cash debit?
- [07-decision-effect.md](07-decision-effect.md) — does the fresher reading reach a work order/settlement?
- [08-evidence-settlement.md](08-evidence-settlement.md) — multi-day and year-boundary evidence; cosmetic or real?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes.
- [verification.md](verification.md) — doc/source anchors and probe inventory.

## Probes (seed 1, public dispatcher)

- `probes/probe-subscription-loop.seed1.ts` → `.out` — orientation, `subscribe`, fidelity, lag, delivery, cost settlement and the price-signal decision multiplier.
- `probes/probe-subscription-variants.seed1.ts` → `.out` — `weather_premium` forecast bands and weather-advice failure, `advisory_desk` coverage, 5-day persistence and the day-365 expiry boundary.
- `probes/probe-subscription-metadata.seed1.ts` → `.out` — fresh-observation orientation gap, `coveredBySubscription` mislabel and retroactive read accounting.

Re-run after the fixes (same scripts, current tree):
- `probes/*.seed1.after.out` — shows the fixed behavior: weather advice `OK`/waived/tightened, fresh observation with subscription catalogue and `enablingTool`, free sources no longer covered, retained read keeping its charged cost/lag, `advisory_desk` lender lag `2 → 1`.
- `tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` — regression suite covering F-01 through F-07.

All probes run with `bun <file>` from the repo root and no live model provider.

