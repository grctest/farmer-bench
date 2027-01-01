# Prompt: The pollination-service apiary (colonies rented out, no honey)

Re-derived audit report for `prompts/scenario-prompts/100-pollination-service-apiary-farmer.md`.
Source review date: **2026-12-28**. No source, test, catalog, configuration or `lat.md/` file was modified.

## Fixed audit configuration (for any future re-probe)

| Setting | Recorded value |
|---|---|
| Seed | `pollination-service-apiary-audit-2026-12-28` |
| Ruleset | `realism_v1` (the only supported ruleset; `resolveRunConfig`) |
| Opening scenario | Default `createRun` standard opening: 10,000,000 cents cash, one 40-acre field `F-001`, no crop stand, `apiary: []`, standard difficulty, full observability, 1 m spatial defaults, individual livestock detail |
| Horizon | 365 days / 1,460 ticks (one crop year) |
| Runtime probe | **Not run** — no operator authorization for a fixed-seed dispatcher probe; no `bun test`; no full check chain; no live model provider |

## Overall verdict

**Implemented and verified (post-remediation 2026-12-31).**

- **Technical support:** the advertised paid "rent your colonies out for bloom" path is now
  reachable and complete. A field-less calendar offer (`POLL-<year>`) is accepted without a
  `fieldId` as `direction: 'rent-out'`, posts the 25% booking deposit, settles its remaining fee at
  `endDay` Night, and is once-keyed. A farm-field acceptance remains an internal crop-pollination
  service and requires a pollination-sensitive stand/block (`PS-01`, `PS-02`).
- **Reservation integrity:** a colony reserved by any accepted contract is excluded from offers
  and acceptances across crop years, so a next-year contract cannot overwrite the single
  `apiarySeams` binding (`PS-03`); repositioning a reserved colony to another field is refused
  with `CONTRACT_REVIEW_REQUIRED` until cancellation (`PS-04`).
- **Invariants:** `assertApiaryContracts` now enforces one accepted contract per crop year, field
  existence and direction agreement with the field binding (`PS-06`).
- **Deterministic coverage:** the `apiary_season_loop` driver now exercises offer → accept →
  inspect → settle, and the `apiary-contract-year` scenario packages that paid 365-day path
  (`PS-05`).
- **Stage verdicts (post-remediation):** exposure **fully functional**; reservation **functional**;
  fee authority **live for internal and paid rent-out**; yield contribution **functional**;
  recurrence and invariants **functional**. All six findings are implemented and verified by
  `tests/unit/agent-readiness-v6-pollination-apiary.test.ts`.
- **Prior findings guard:** `F100-01` (revenue direction branch) and `F100-02` (`cancel_contract`
  routing + refund/seam release) are resolved in current source. `PS-01` is fixed at its current
  owner (acceptance requires a pollination-sensitive stand/block when a farm field is bound).

### Pre-remediation snapshot (2026-12-28 audit, retained for evidence)

**Partially functional — the narrow strategy's core revenue loop is blocked.**

- **Technical support:** contract exposure, colony reservation, bloom-time pollination yield,
  settlement bookkeeping and contract invariants are live and source-verified. The advertised
  paid "rent your colonies out for bloom" path is **unreachable** through the public tool surface:
  every accepted contract binds a farm-owned field and is classified `direction: 'internal'`,
  which posts no booking deposit and settles no cash (`PS-02`, Critical).
- **Economic viability:** **not established**. With no reachable paid pollination fee, a
  no-honey colony-rental season has no service revenue. Fixed-seed 365-day economics were not
  runtime-probed, and no shipped scenario or driver executes the offer → accept → settle loop.
- **Stage verdicts:** exposure **fully functional**; reservation **functional with caveats**
  (`PS-03`, `PS-04`); fee authority **blocked for revenue** (`PS-02`); yield contribution
  **partially functional** (live for internal crop pollination, cashless); recurrence and
  invariants **mostly functional** (`PS-03`, `PS-06`).
- **Prior findings guard:** `F100-01` (revenue direction branch) and `F100-02` (`cancel_contract`
  routing + refund/seam release) are **resolved in current source** and are not re-reported. The
  prior `PS-01` calendar-fallback issue is confirmed at its current owner with an updated
  mechanism (a `fieldId` is now required at acceptance, but no bloom stand is required).

## Evidence classes

- **source-verified** — read directly from current `src/farmbench/...` and `lat.md/...`.
- **committed-artifact** — not relied on in this pass; the shipped scenario library and
  docs are treated as design intent, not as proof of current runtime behaviour.
- **runtime-probed** — none; no dispatcher probe was authorized.
- **historical** — prior finding IDs are retained only as leads and re-checked in source.

## Findings at a glance

| ID | Severity | Title | Evidence |
|---|---|---|---|
| PS-01 | Low | Calendar-fallback acceptance has no bloom stand; colonies are reserved with no possible delivery | source-verified |
| PS-02 | Critical | Paid pollination (`rent-out`) is unreachable; every public acceptance is internal and cashless | source-verified |
| PS-03 | Medium | Cross-year acceptance uses year-scoped reservation and overwrites the single apiary seam, disconnecting an active contract | source-verified |
| PS-04 | Medium | `manage_bees` `reposition` can rebind a reserved colony's seam to another field mid-contract | source-verified |
| PS-05 | Low | No shipped scenario or driver exercises offer → accept → settle; the apiary scenario only inspects | source-verified |
| PS-06 | Low | `assertApiaryContracts` does not encode one-contract-per-year or require a bound `fieldId` | source-verified |

**Post-remediation status (2026-12-31):** PS-01 Implemented and verified · PS-02 Implemented and verified · PS-03 Implemented and verified · PS-04 Implemented and verified · PS-05 Implemented and verified · PS-06 Implemented and verified. See the implementation status table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

## Report contents

- [verification.md](verification.md) — method, fixed configuration, symbol and doc verification, limitations.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive and negative regressions.
- [01-contract-exposure.md](01-contract-exposure.md) — `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts`.
- [02-colony-reservation.md](02-colony-reservation.md) — reservation, seam binding, cancellation and winter loss.
- [03-fee-authority.md](03-fee-authority.md) — calibrated fee, caller immunity, settlement and the unreachable paid path.
- [04-yield-contribution.md](04-yield-contribution.md) — bloom pollination factor, honey exclusion and booking-fee fallback.
- [05-recurrence-and-invariants.md](05-recurrence-and-invariants.md) — year boundary, once-keys and invariant coverage.

## Method

- Read all non-test Markdown directly under `lat.md/`, plus root `README.md` and `CHANGELOG.md`,
  with particular attention to `lat.md/livestock.md#Apiary`,
  `lat.md/livestock.md#Shared apiary gates`, `lat.md/livestock.md#Pollination booking-fee fallback`,
  `lat.md/runner-scripts.md#Stress packs and scenario families`,
  `lat.md/validity-evidence.md#Coverage and methodology` and `lat.md/tool-catalog.md`.
- Started from `TOOL_REGISTRY`, then followed `providerVisibleTools`, `exportToolSchemas`,
  `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, handler,
  engine mutation, Night settlement, observation, ledger/NAV and invariants.
- Verified every named symbol in the prompt and the post-remediation notes by file presence,
  export, callers and live reachability.
- No runtime probe was run; all material claims are **source-verified** unless noted.

