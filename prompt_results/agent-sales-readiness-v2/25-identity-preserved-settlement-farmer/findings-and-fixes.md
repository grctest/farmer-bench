# Findings and fixes — 25-identity-preserved-settlement-farmer

Severity-ranked findings for the lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

Every cited symbol was opened in the current tree during this re-run and its live-caller chain traced, except where the evidence label says otherwise.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Verdict

**MOSTLY WORKS** — All four gates are consumed and fail closed with a capped premium and failed-lot discount. Evidence lanes are still proxies, and per-gate pass/fail is not surfaced in observation.

## Summary table

| ID | Severity | Status | Finding | Stage | Evidence |
|---|---|---|---|---|---|
| F-01 | High | OPEN | Committed `specialty_ip_malting_sale` scenario does not exercise specialty settlement | 7,8 | committed-artifact |
| F-02 | Medium | OPEN | Lens counterfactual is a synthetic corn IP premium | 8 | committed-artifact + source-verified |
| F-03 | Low | OPEN | Per-gate pass/fail not surfaced in `buildObservation` | 1 | source-verified |
| F-04 | Info (works) | WORKS | All named gate helpers, cap and discount verified | 3,4,5,6 | source-verified |

---

### F-01 — High — Committed `specialty_ip_malting_sale` scenario does not exercise specialty settlement

- **Status:** OPEN
- **Evidence label:** committed-artifact
- **Stages:** 7,8
- **Observation:** Read from `docs/reference/scripted-year-baseline.json#mechanicScenarios`: toolCodes are `get_malting_n_guidance`, `end_phase`, `end_phase`, `sell_spot`; `targetValueFlowCents=46000`. No `sign_speciality_contract`/`file_specialty_document`/`sample_lot`/`settle_specialty_contract` step is present.
- **Fix:** Add a real specialty-driver scenario and publish its cash/receivable flow and tool codes.

### F-02 — Medium — Lens counterfactual is a synthetic corn IP premium

- **Status:** OPEN
- **Evidence label:** committed-artifact + source-verified
- **Stages:** 8
- **Observation:** `lifecycle-drivers-environmental.ts:1195-1201` uses `marketLens('market.corn IP premium',570,300)`. Committed artifact lens 25: seed 3, metric cash, deltaCents 12948, `pass:true`.
- **Fix:** Drive the lane from `specialtyIdentityGates` outcomes and publish the seed-1 delta.

### F-03 — Low — Per-gate pass/fail not surfaced in `buildObservation`

- **Status:** OPEN
- **Evidence label:** source-verified
- **Stages:** 1
- **Observation:** `observe.ts:1552-1557` exposes only `premiumCentsPerBu` and `programmeId`; gate detail lives in `sample_lot` responses.
- **Fix:** Add a gate vector to `credentials.identityPreserved` with an enabling tool for remediation.

### F-04 — Info (works) — All named gate helpers, cap and discount verified

- **Status:** WORKS
- **Evidence label:** source-verified
- **Stages:** 3,4,5,6
- **Observation:** `specialtyIdentityGates` consumes all four gate helpers; `identityPreservedSettlementCents` uses `ipPremiumCents` and `FAILED_LOT_DISCOUNT_CENTS_PER_BU=40`; the 500c/bu cap is applied at `markets-specialty.ts`; Caller-supplied prices are rejected at the sale handlers (`PRODUCT_PRICE_ARGS` / explicit `INVALID_SALE` branches), so the engine-derived quote is authoritative.
- **Fix:** No change.

## Now-fixed / resolved since the prior audit

- No previously reported finding was fully resolved for this persona in this re-run.

## Probe method and limits (re-run)

**Runtime probe: not re-executed.** The prior audit ran the CLI from a byte-identical snapshot at `/tmp/opencode/runroot` because the workspace mount returned `EIO`; in this re-run `bun` is not installed (`bun: command not found`) and no snapshot exists. All mechanic-level claims below are therefore **source-verified** against the current tree, and all published lens deltas are **committed-artifact** reads of `docs/reference/scripted-year-baseline.json`. Where the prior probe's numbers agree with the committed artifact (seed-1 `profitCents=-20,105,289`, `navCents=15,075,711`, three unprofitable seeds), they are reported as corroborated artifact values, not as fresh runtime evidence.

**Committed artifact read this run:** `lensCounterfactuals` holds 120 entries; the eight persona lenses for prompts 21–28 remain on seed 3 with the same synthetic seams and `pass:true` as before. `mechanicScenarios` was inspected for the persona-named scenarios (see findings).

**Blocker:** no fresh dispatcher observation of animal-product, certification-failure, IP, traceability, reputation-default or NAV-liquidation sales was possible; those mechanics are verified by source call chains only.

## Verification boundary

Findings marked WORKS were re-traced to live callers in current `src/` on this run. Open findings were re-confirmed against current source or the committed artifact; none was carried forward purely on the basis of the prior document. Findings removed from the open list are recorded above with the current-source line that resolved them.
