# `mycorrhizal_inoculant` / `seed_treatment` — FarmBench individual-entity readiness audit

**Entity.** Biological seed treatments and inoculants: `mycorrhizal_inoculant`
(2,600¢/acre, uptake 1.12, 120-day window) and `seed_treatment`
(1,500¢/acre, uptake 1.05, 60-day window), both in the `soil_amendment` product
category. Prompt: `prompts/plan-prompt/input-06-biologicals.md`. Re-audit of the
current source; prior files in this folder are treated as historical leads only.

**Persona record (declared, no runtime probe).** Fixed seed `1`, ruleset
`realism_v1` (the only ruleset — `resolveRunConfig` always returns it), canonical
opening `standard`, horizon 365 days / 1,460 ticks, 4 interactive phases per day
(10/10/10 rounds plus 10 reflection). The seed is recorded for reproducibility of
the persona; because no dispatcher probe was authorized, **no runtime result is
claimed under this seed**.

**Evidence legend.**
- **source-verified** — derived from current `src/` or current `lat.md/` text in this session.
- **committed-artifact** — checked-in catalog/data/reference files (dated evidence, not proof of today's runtime).
- **runtime-probed** — none in this audit (no tests, no fixed-seed dispatcher probe, no live provider).
- **historical** — claims carried from the prior report in this folder; not used to establish current status.

## Overall verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** Both profiles are catalog-backed,
  purchasable through `order_input`, and applied through a single registered
  `applySoilAmendment` handler that posts once, stores a bounded dated record and
  feeds a real uptake multiplier (1.12 / 1.05, capped at 1.2) into the agronomy
  quality product. Observation discloses inventory, caps, expiry and effects.
  Three source-level gaps remain: an unregistered `OUT_OF_WINDOW` rejection that
  escalates to `HARNESS_ERROR` (BIO-1, Critical), an uncapped prepaid-treated-seed
  record path (BIO-2, High), and unpruned expired records (BIO-3, Medium).
- **Economic viability: not verifiable from source alone.** No committed
  biologicals counterfactual lens and no fixed-seed response run exist; no
  profitability claim is made (BIO-4).

## Stage index (section 3)

Each stage is a separate document with an evidence matrix and the complete
tool → handler → engine → scheduler/Night → observation → ledger/NAV → invariant
trace.

| # | Stage | Document | Result |
|---|-------|----------|--------|
| 1 | Identity and catalog | [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md) | fully functional |
| 2 | Purchase and inventory | [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md) | fully functional |
| 3 | Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | fully functional |
| 4 | Best and worst use | [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md) | partially functional (BIO-1) |
| 5 | Interaction with the enterprise | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) | fully functional |
| 6 | Observation and alerts | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) | fully functional |
| 7 | Failure modes and recovery | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) | partially functional (BIO-1, BIO-2, BIO-3) |
| 8 | Profit, invariants, repeatability | [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md) | partially functional / economics not verifiable |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md).

## Source anchors (source-verified)

- `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` — both profiles,
  `MAX_AMENDMENTS_PER_FIELD = 6`, `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`,
  `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900`,
  `applySoilAmendment`, `recordPrepaidAmendment`, `amendmentUptakeFactor`,
  `amendmentAlerts`.
- `src/farmbench/catalog/data/products/soil_amendment.json` — committed rows for
  both ids with `base_price.unit = 'acre'`.
- `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` —
  `apply_soil_amendment` (order 24.95) and `get_amendment_status` (order 24.96).
- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` — calls
  `recordPrepaidAmendment` for a treated seed lot with no second ledger entry.
- `src/farmbench/engine/agronomy.ts` (lines 1844, 2015) — live consumer of the
  uptake and water factors.
- `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` / `#DOMAIN_REJECTION_CODES`
  — code registry; `src/farmbench/runner/dispatcher.ts` (lines 1575–1588) —
  unregistered-code escalation to `HARNESS_ERROR`.

## Resolved since prior audit

- The treated-seed **double charge** no longer reproduces: the prepaid record is
  written by `crop-completion.ts#applyPlantCompletion` through
  `soil-amendments.ts#recordPrepaidAmendment` with no `postLedgerEntry` call.
  Source-verified this session; not re-reported as an open finding. (The related
  cap bypass is still open as BIO-2, and the absence of a production writer for
  the `seedTreatment` flag is reported as BIO-5.)
- Prior "technical support fully functional" framing is narrowed to
  "partially functional" because the out-of-window rejection is now traced to a
  dispatcher `HARNESS_ERROR` path, which the prompt classifies as a harness fault.
