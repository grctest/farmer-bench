# Findings and fixes — 27-buyer-reputation-farmer

Severity-ranked findings for the lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

Every cited symbol was opened in the current tree during this re-run and its live-caller chain traced, except where the evidence label says otherwise.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Verdict

**MOSTLY WORKS** — Score-to-price, score-to-terms, default recording and blacklist enforcement are live across sale tools. Evidence is proxy-based, the prompt's named gate helper is narrower than implied, and the terms multiplier is not published in observation.

## Summary table

| ID | Severity | Status | Finding | Stage | Evidence |
|---|---|---|---|---|---|
| F-01 | Medium | OPEN | Lens counterfactual uses neighbour standing, not counterparty reputation | 8 | committed-artifact + source-verified |
| F-02 | Low | OPEN (prompt citation) | `buyerChannelGate` is the honey band gate, not the blacklist gate | 7 | source-verified |
| F-03 | Low | OPEN | Terms multiplier not published in observation | 1 | source-verified |
| F-04 | Info (works) | WORKS | Reputation price, default, blacklist and contract gates verified | 2,3,4,5,6,7 | source-verified |

---

### F-01 — Medium — Lens counterfactual uses neighbour standing, not counterparty reputation

- **Status:** OPEN
- **Evidence label:** committed-artifact + source-verified
- **Stages:** 8
- **Observation:** `lifecycle-drivers-environmental.ts:1210-1213` is `neighbourLens('27-buyer-reputation-farmer','neighbour standing',95,15)`. Committed artifact lens 27: seed 3, metric nav, deltaCents 224000, `pass:true`.
- **Fix:** Drive the lane from `COUNTERPARTY` scores plus a default/blacklist event and publish the seed-1 delta.

### F-02 — Low — `buyerChannelGate` is the honey band gate, not the blacklist gate

- **Status:** OPEN (prompt citation)
- **Evidence label:** source-verified
- **Stages:** 7
- **Observation:** `apiary-quality.ts:867` is called only at `registry-livestock-sales.ts:877` for honey. Blacklist enforcement is `buyerStandingBlock` (`buyer-standing.ts:129`) at six sale call sites.
- **Fix:** Correct the prompt/symbol pairing; no source change required.

### F-03 — Low — Terms multiplier not published in observation

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 1
- **Observation:** `observe.ts:1575-1581` exposes `score`, `band`, `priceMultiplier` but not `termsMultiplier` (`reputation.ts:112`).
- **Fix:** Add `priceMultiplier` and `termsMultiplier` to `buyerStanding.counterparties`.

### F-04 — Info (works) — Reputation price, default, blacklist and contract gates verified

- **Status:** WORKS
- **Evidence label:** source-verified
- **Stages:** 2,3,4,5,6,7
- **Observation:** `COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `recordDefaultReputation`, `counterpartySalePriceCents`, `settleDueForwardContracts`, `buyerStandingBlock` are live; Caller-supplied prices are rejected at the sale handlers (`PRODUCT_PRICE_ARGS` / explicit `INVALID_SALE` branches), so the engine-derived quote is authoritative.
- **Fix:** No change.

## Now-fixed / resolved since the prior audit

- No previously reported finding was fully resolved for this persona in this re-run.

## Probe method and limits (re-run)

**Runtime probe: not re-executed.** The prior audit ran the CLI from a byte-identical snapshot at `/tmp/opencode/runroot` because the workspace mount returned `EIO`; in this re-run `bun` is not installed (`bun: command not found`) and no snapshot exists. All mechanic-level claims below are therefore **source-verified** against the current tree, and all published lens deltas are **committed-artifact** reads of `docs/reference/scripted-year-baseline.json`. Where the prior probe's numbers agree with the committed artifact (seed-1 `profitCents=-20,105,289`, `navCents=15,075,711`, three unprofitable seeds), they are reported as corroborated artifact values, not as fresh runtime evidence.

**Committed artifact read this run:** `lensCounterfactuals` holds 120 entries; the eight persona lenses for prompts 21–28 remain on seed 3 with the same synthetic seams and `pass:true` as before. `mechanicScenarios` was inspected for the persona-named scenarios (see findings).

**Blocker:** no fresh dispatcher observation of animal-product, certification-failure, IP, traceability, reputation-default or NAV-liquidation sales was possible; those mechanics are verified by source call chains only.

## Verification boundary

Findings marked WORKS were re-traced to live callers in current `src/` on this run. Open findings were re-confirmed against current source or the committed artifact; none was carried forward purely on the basis of the prior document. Findings removed from the open list are recorded above with the current-source line that resolved them.
