# Findings and fixes — 23-certification-premium-farmer

Severity-ranked findings for the lens: Active certification multiplies sale price while a failed audit must remove it.

Every cited symbol was opened in the current tree during this re-run and its live-caller chain traced, except where the evidence label says otherwise.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Verdict

**MOSTLY WORKS** — Application, status, premium and audit revocation are live across crop, livestock and specialty outlets; audit outcome/suspension is now observable. Remaining weaknesses are the proxy lens counterfactual, a seeded-only audit draw, and the crop-id pairing for animal products.

## Summary table

| ID | Severity | Status | Finding | Stage | Evidence |
|---|---|---|---|---|---|
| F-01 | Medium | OPEN | Lens counterfactual is a synthetic corn premium | 8 | committed-artifact + source-verified |
| F-02 | Medium | PARTIALLY FIXED | Failed-audit path is seeded but only partly requestable/observable | 6 | source-verified |
| F-03 | Low | OPEN | Livestock certification prices on `cropId: productId` | 3,5 | source-verified |
| F-04 | Info (works) | WORKS | Application, premium, revocation and multi-outlet settlement verified | 2,3,4,5,7 | source-verified |

---

### F-01 — Medium — Lens counterfactual is a synthetic corn premium

- **Status:** OPEN
- **Evidence label:** committed-artifact + source-verified
- **Stages:** 8
- **Observation:** `lifecycle-drivers-environmental.ts:1184-1190` uses `marketLens` on `market.corn premium` (560 vs 300). Committed artifact lens 23: seed 3, metric cash, deltaCents 13948, `pass:true`.
- **Fix:** Drive the lane from a real certification application/audit path and publish the seed-1 delta.

### F-02 — Medium — Failed-audit path is seeded but only partly requestable/observable

- **Status:** PARTIALLY FIXED
- **Evidence label:** source-verified
- **Stages:** 6
- **Observation:** Fixed: `get_certifications` now emits `lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped` (`tools/registry/certification.ts:411-413`) and `suspendedUntilDay` (`tools/registry/compliance.ts:1035`). Residual: `certificationAuditFires` (`certifications.ts:~477`) still uses a seeded 35% draw; no tool deterministically requests a failing audit.
- **Fix:** Add a deterministic failing-audit scenario/tool rather than relying on the seeded draw.

### F-03 — Low — Livestock certification prices on `cropId: productId`

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 3,5
- **Observation:** `tools/livestock/registry-livestock-sales.ts:719` passes `cropId: productId`; coverage depends on wildcard definitions such as `ORGANIC_TRANSITIONAL_DEFINITION` (`crop_ids:['*']`). A crop-scoped definition would not price an animal product.
- **Fix:** Document the wildcard requirement or pass an explicit product category through the resolver.

### F-04 — Info (works) — Application, premium, revocation and multi-outlet settlement verified

- **Status:** WORKS
- **Evidence label:** source-verified
- **Stages:** 2,3,4,5,7
- **Observation:** `createCertificationApplication`, `certificationPremiumPct`, `resolveCertificationSale`, `suspendCertification` all have live callers in five sale handlers; Caller-supplied prices are rejected at the sale handlers (`PRODUCT_PRICE_ARGS` / explicit `INVALID_SALE` branches), so the engine-derived quote is authoritative.
- **Fix:** No change.

## Now-fixed / resolved since the prior audit

- **Failed-audit observability fixed:** `get_certifications` now reports `lastAuditPassed` / `lastAuditSkipped` / `lastAuditYearIndex`, and compliance tools report `suspendedUntilDay`. The deterministic-request portion of the former F-02 is retained as a Medium residual.

## Probe method and limits (re-run)

**Runtime probe: not re-executed.** The prior audit ran the CLI from a byte-identical snapshot at `/tmp/opencode/runroot` because the workspace mount returned `EIO`; in this re-run `bun` is not installed (`bun: command not found`) and no snapshot exists. All mechanic-level claims below are therefore **source-verified** against the current tree, and all published lens deltas are **committed-artifact** reads of `docs/reference/scripted-year-baseline.json`. Where the prior probe's numbers agree with the committed artifact (seed-1 `profitCents=-20,105,289`, `navCents=15,075,711`, three unprofitable seeds), they are reported as corroborated artifact values, not as fresh runtime evidence.

**Committed artifact read this run:** `lensCounterfactuals` holds 120 entries; the eight persona lenses for prompts 21–28 remain on seed 3 with the same synthetic seams and `pass:true` as before. `mechanicScenarios` was inspected for the persona-named scenarios (see findings).

**Blocker:** no fresh dispatcher observation of animal-product, certification-failure, IP, traceability, reputation-default or NAV-liquidation sales was possible; those mechanics are verified by source call chains only.

## Verification boundary

Findings marked WORKS were re-traced to live callers in current `src/` on this run. Open findings were re-confirmed against current source or the committed artifact; none was carried forward purely on the basis of the prior document. Findings removed from the open list are recorded above with the current-source line that resolved them.
