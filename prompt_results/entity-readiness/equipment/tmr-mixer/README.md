# TMR mixer wagon (`tmr_mixer`) — FarmBench individual-entity audit

Standalone audit prompt: `plan-prompt/equipment-11-tmr-mixer.md`.
Scope: the single specialist asset `tmr_mixer` ("TMR mixer wagon") and only the systems it directly depends on (feed inventories, a dairy herd, an operator, diesel, a buyer). No cross-entity or whole-farm conclusions.

## Bottom line

| Result | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the wagon is a valid catalog/acquisition/repair/auction/lay-up asset, but no shipped tool or work-order completion binds it to ration mixing. |
| Economic result | **Not verifiable** (source-only) — there is no wagon-specific revenue channel; the milk uplift is reachable without owning or leasing the wagon, and no fixed-seed dispatcher probe was run. |

Findings: **Critical 1 / High 4 / Medium 4 / Low 1** (10 total). See `findings-and-fixes.md`.

## Evidence contract

- Seed framed for the persona: `1` (**declared, not probed**); ruleset: `standard`; opening: `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23`); horizon: 365 days / 1460 ticks (`src/farmbench/core/calendar.ts:12`, `src/farmbench/season/manager.ts:8`). No runtime claim is made from this framing.
- Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This audit contains only **source-verified** claims (plus explicit references to committed artifacts where noted). **No dispatcher probe, no `bun test`, no full check chain, no live provider** was run; runtime is **not re-probed**.
- Source-first ordering was followed: all non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md` were read, then current `src/` was traced; prior audits/plans/deferred folders were not used to establish status.
- An unwired helper, constant, state field or notice is reported as such and is not counted as a working loop.

## Stage documents

Each stage carries an evidence matrix and the full trace (public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact `file:line` symbols, evidence class).

1. `stage-1-identity-catalog-acquisition.md` — catalog ID, price/lead, purchase & lease activation.
2. `stage-2-work-enabled-compatibility.md` — `construct` reachability, schema, configure gate, duplicate registration.
3. `stage-3-yard-conditions.md` — mud/frozen/forced multipliers, pad & feed condition observability.
4. `stage-4-settings-ration-calibration.md` — ration components, grain share, calibration seam.
5. `stage-5-operation-capacity-buffers-refuel.md` — 5 L/h draw, diesel quote, 5 L reserve, feed buffers, attach/travel.
6. `stage-6-wear-service-breakdown.md` — wear, service, hazard, work-rate, grounding.
7. `stage-7-repair-parts.md` — quotes, downtime, parts delay, express/yard, once-only payment.
8. `stage-8-winter-layup-cold-start.md` — lay-up cost, freeze risk, exposure cap, recovery.
9. `stage-9-dairy-integration.md` — ration → milk/SCC/health → tank → saleable milk.
10. `stage-10-resale-auction-nav.md` — resale, auction, commission/transport, scoring, lease removal.
11. `stage-11-failure-modes-recovery.md` — rejection codes, non-destructive retries, enabling tools.
12. `stage-12-profit-invariants-repeatability.md` — reconciliation, second year, invariant/hold.

## Supporting documents

- `findings-and-fixes.md` — ranked findings with exact fix symbols and positive/negative regressions.
- `verification.md` — what was verified, by what symbols, and what explicitly was not probed.
