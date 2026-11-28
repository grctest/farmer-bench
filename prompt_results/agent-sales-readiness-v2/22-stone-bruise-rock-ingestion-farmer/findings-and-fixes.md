# Findings and fixes — 22-stone-bruise-rock-ingestion-farmer

Severity-ranked findings for the lens: Stone load docks root-crop value and rock without a trap bills repair and downtime.

Every cited symbol was opened in the current tree during this re-run and its live-caller chain traced, except where the evidence label says otherwise.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Verdict

**PARTIAL** — Both helpers are genuinely wired into harvest and hit cash/downtime, but the trap lever still has no public writer, the realized dockage is not echoed on the lot/receipt (only a forward risk is published), and the lens counterfactual remains a herd-health proxy.

## Summary table

| ID | Severity | Status | Finding | Stage | Evidence |
|---|---|---|---|---|---|
| F-01 | High | OPEN | Rock-trap mitigation is an unwritable state seam | 1,7 | source-verified |
| F-02 | Medium | OPEN (forward risk now published) | Realized bruise dockage is cash-real but not observable as a sale dockage | 1,3,8 | source-verified |
| F-03 | Medium | OPEN | Published counterfactual uses a herd-health proxy | 8 | committed-artifact + source-verified |
| F-04 | Info (works) | WORKS | Suspected dead stone/rock wiring is stale | 4,5,6 | source-verified |
| F-05 | Info (works) | WORKS | Seeded stone damage is real | 4 | source-verified |

---

### F-01 — High — Rock-trap mitigation is an unwritable state seam

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 1,7
- **Observation:** `harvest.ts#rockIngestionOutcome:414` honours `trapEngaged`; `crop-completion.ts:1898-1901` reads `effectData.rockTrapEngaged ?? rockTrapEngaged ?? harvestMachine?.rockTrap?.engaged`. `grep` over `src/farmbench/tools` and `src/farmbench/runner` finds no tool argument named `rockTrapEngaged`, and `rockTrap.engaged` is only read/type-checked, never assigned.
- **Fix:** Persist trap engagement through `configure_machine` or a harvest work-order effect argument, echo it in observation, and assert the seeded repair-cost delta.

### F-02 — Medium — Realized bruise dockage is cash-real but not observable as a sale dockage

- **Status:** OPEN (forward risk now published)
- **Evidence label:** source-verified
- **Stages:** 1,3,8
- **Observation:** `crop-completion.ts:1739` computes the share and reduces quantity (~2214); there is no lot `stoneBruiseDockagePct` field or sale-receipt echo. `observe-views.ts:1736-1738` now publishes `stoneBruiseRiskPct`/`stoneBruiseRiskAfterPickPct`, which are forecasts rather than the realized dockage.
- **Fix:** Stamp the share on the lot and echo dockage percent plus docked quantity in the sale payload.

### F-03 — Medium — Published counterfactual uses a herd-health proxy

- **Status:** OPEN
- **Evidence label:** committed-artifact + source-verified
- **Stages:** 8
- **Observation:** `lifecycle-drivers-environmental.ts:1177-1183` builds this lens with `herdLens(..., HEALTHY, WEAK)`. Committed artifact lens 22: seed 3, metric nav, deltaCents 418333, `pass:true`.
- **Fix:** Replace with a stony-field harvest / rock-ingestion counterfactual and publish the seed-1 delta.

### F-04 — Info (works) — Suspected dead stone/rock wiring is stale

- **Status:** WORKS
- **Evidence label:** source-verified
- **Stages:** 4,5,6
- **Observation:** `crop-completion.ts:1739,1897,1907,2447,2497` call both helpers and post real repairs/cash, downtime and condition loss.
- **Fix:** No change; retain regression coverage.

### F-05 — Info (works) — Seeded stone damage is real

- **Status:** WORKS
- **Evidence label:** source-verified
- **Stages:** 4
- **Observation:** `crop-completion.ts:2446-2480` rolls `stones.damage` and applies `withRecomputedResale`; `:2494-2503` posts the rock repair.
- **Fix:** No change.

## Now-fixed / resolved since the prior audit

- **Forward stone-risk observation added:** `observe-views.ts:1736-1738` now publishes `stoneBruiseRiskPct` and `stoneBruiseRiskAfterPickPct`, improving pre-fieldwork orientation. The realized dockage echo (F-02) is still open.

## Probe method and limits (re-run)

**Runtime probe: not re-executed.** The prior audit ran the CLI from a byte-identical snapshot at `/tmp/opencode/runroot` because the workspace mount returned `EIO`; in this re-run `bun` is not installed (`bun: command not found`) and no snapshot exists. All mechanic-level claims below are therefore **source-verified** against the current tree, and all published lens deltas are **committed-artifact** reads of `docs/reference/scripted-year-baseline.json`. Where the prior probe's numbers agree with the committed artifact (seed-1 `profitCents=-20,105,289`, `navCents=15,075,711`, three unprofitable seeds), they are reported as corroborated artifact values, not as fresh runtime evidence.

**Committed artifact read this run:** `lensCounterfactuals` holds 120 entries; the eight persona lenses for prompts 21–28 remain on seed 3 with the same synthetic seams and `pass:true` as before. `mechanicScenarios` was inspected for the persona-named scenarios (see findings).

**Blocker:** no fresh dispatcher observation of animal-product, certification-failure, IP, traceability, reputation-default or NAV-liquidation sales was possible; those mechanics are verified by source call chains only.

## Verification boundary

Findings marked WORKS were re-traced to live callers in current `src/` on this run. Open findings were re-confirmed against current source or the committed artifact; none was carried forward purely on the basis of the prior document. Findings removed from the open list are recorded above with the current-source line that resolved them.
