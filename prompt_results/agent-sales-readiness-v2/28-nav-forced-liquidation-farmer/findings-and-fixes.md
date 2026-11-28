# Findings and fixes — 28-nav-forced-liquidation-farmer

Severity-ranked findings for the lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

Every cited symbol was opened in the current tree during this re-run and its live-caller chain traced, except where the evidence label says otherwise.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Verdict

**MOSTLY WORKS** — Both NAV bases share one bucket fold and haircut table and the committed seed-1 figures agree with the prior probe; haircuts remain scoring math rather than realized liquidation quotes, and the counterfactual is a machine-resale proxy.

## Summary table

| ID | Severity | Status | Finding | Stage | Evidence |
|---|---|---|---|---|---|
| F-01 | Medium | OPEN | Forced-liquidation haircuts are scoring math, not realized sale quotes | 5,8 | source-verified |
| F-02 | Medium | OPEN | Lens counterfactual is a machine-resale proxy | 8 | committed-artifact + source-verified |
| F-03 | Low | OPEN | `collectRawSums` is module-private | 2 | source-verified |
| F-04 | Low | OPEN (prior-run claim, not re-probed) | Seed-1 year has zero growing/perennial/ecosystem buckets | 1,3,4 | runtime-probed (prior run; not re-executed this audit) |
| F-05 | Info (works) | WORKS | Single-fold NAV and rankability verified | 1,6,7,8 | source-verified + committed-artifact |

---

### F-01 — Medium — Forced-liquidation haircuts are scoring math, not realized sale quotes

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 5,8
- **Observation:** `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS:778` feeds `forcedLiquidationNav:949` and `facade.ts:379`; no sale tool imports the table (`sell_machine`/`sell_structure`/`sell_land` use catalog/resale/quote prices).
- **Fix:** Document the table as scoring-only, or derive liquidation sale quotes from it and assert agreement.

### F-02 — Medium — Lens counterfactual is a machine-resale proxy

- **Status:** OPEN
- **Evidence label:** committed-artifact + source-verified
- **Stages:** 8
- **Observation:** `lifecycle-drivers-environmental.ts:1214-1220` uses `machineLens('machine resale value', SOUND, WORN)`. Committed artifact lens 28: seed 3, metric nav, deltaCents 349952, `pass:true`.
- **Fix:** Replace with a holding-vs-forced-liquidation scenario and publish the seed-1 delta.

### F-03 — Low — `collectRawSums` is module-private

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 2
- **Observation:** `engine/scoring.ts:535` declares `function collectRawSums` with no `export`; reachable only through `computeNav`/`forcedLiquidationNav`.
- **Fix:** Export it as a read API or mark it internal in `lat.md/scoring.md`.

### F-04 — Low — Seed-1 year has zero growing/perennial/ecosystem buckets

- **Status:** OPEN (prior-run claim, not re-probed)
- **Evidence label:** runtime-probed (prior run; not re-executed this audit)
- **Stages:** 1,3,4
- **Observation:** The prior audit's seeded probe reported `growingCrops:0`, `perennialStands:0`, `ecosystemCredits:0` at both boundaries. This re-run could not re-execute the probe (`bun` unavailable); the valuation helpers are source-verified as live in `crop-valuation.ts` and `ecosystem-markets.ts`, but no fresh dispatcher observation exists.
- **Fix:** Add a mid-season scenario carrying priced stands and verified credits, then publish the seed-1 readout.

### F-05 — Info (works) — Single-fold NAV and rankability verified

- **Status:** WORKS
- **Evidence label:** source-verified + committed-artifact
- **Stages:** 1,6,7,8
- **Observation:** `navCore` is shared by `computeNav:757` and `forcedLiquidationNav:949`; `scoreFarmRun:968` forces the bankruptcy basis; `RANKABLE_OUTCOMES` is at `rankability.ts:9`. The committed seed-1 profit/hash figures agree with the prior probe.
- **Fix:** No change.

## Now-fixed / resolved since the prior audit

- No previously reported finding was fully resolved for this persona in this re-run.

## Probe method and limits (re-run)

**Runtime probe: not re-executed.** The prior audit ran the CLI from a byte-identical snapshot at `/tmp/opencode/runroot` because the workspace mount returned `EIO`; in this re-run `bun` is not installed (`bun: command not found`) and no snapshot exists. All mechanic-level claims below are therefore **source-verified** against the current tree, and all published lens deltas are **committed-artifact** reads of `docs/reference/scripted-year-baseline.json`. Where the prior probe's numbers agree with the committed artifact (seed-1 `profitCents=-20,105,289`, `navCents=15,075,711`, three unprofitable seeds), they are reported as corroborated artifact values, not as fresh runtime evidence.

**Committed artifact read this run:** `lensCounterfactuals` holds 120 entries; the eight persona lenses for prompts 21–28 remain on seed 3 with the same synthetic seams and `pass:true` as before. `mechanicScenarios` was inspected for the persona-named scenarios (see findings).

**Blocker:** no fresh dispatcher observation of animal-product, certification-failure, IP, traceability, reputation-default or NAV-liquidation sales was possible; those mechanics are verified by source call chains only.

## Verification boundary

Findings marked WORKS were re-traced to live callers in current `src/` on this run. Open findings were re-confirmed against current source or the committed artifact; none was carried forward purely on the basis of the prior document. Findings removed from the open list are recorded above with the current-source line that resolved them.
