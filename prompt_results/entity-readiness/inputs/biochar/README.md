# biochar — FarmBench individual-entity readiness audit

Input: `biochar` (Biochar, 9,800¢/acre). Prompt: `prompts/plan-prompt/input-05-biochar.md`.

Persona record (declared, not re-probed): fixed seed `1`; ruleset `realism_v1`
(`src/farmbench/engine/run-config.ts#resolveRunConfig` / `src/farmbench/runner/difficulty.ts`);
canonical opening scenario `standard` (`src/farmbench/runner/scenario-library.ts#standard`);
horizon 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts`,
`src/farmbench/engine/clock.ts#PHASE_WINDOWS`). No live provider and no fixed-seed
dispatcher probe (no operator authorization); all current findings are
**source-verified**. Prior report content in this folder was treated as a
historical lead only.

## Verdict

- **Overall: Partially functional.**
- **Technical support: functional for the core effect** — `AMENDMENT_PROFILES.biochar`
  is an engine profile with a 730-day authored duration that survives the year
  boundary; application persists a soil record that supplies uptake 1.07 and
  water +0.12. Open defects remain on the worst-use/rejection path, record
  lifecycle and schema honesty.
- **Economic viability: Not verifiable.** A source-only audit cannot establish
  profitability, and no fixed-seed response run was executed.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|-------|--------|----------|
| 1 | Identity and catalog | fully functional | [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md) |
| 2 | Purchase and inventory | fully functional | [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md) |
| 3 | Application mechanics | fully functional | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) |
| 4 | Best and worst use | partially functional | [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md) |
| 5 | Enterprise interaction | fully functional | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) |
| 6 | Observation and alerts | partially functional | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) |
| 7 | Failure modes and recovery | partially functional | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) |
| 8 | Profit and repeatability | not verifiable | [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md) |

## Findings by severity

High 1 · Medium 1 · Low 4 · total 6. See [findings-and-fixes.md](findings-and-fixes.md).

| ID | Severity | Finding |
|----|----------|---------|
| B-1 | High | `OUT_OF_WINDOW` rejection is unregistered and classifies as a harness error |
| B-2 | Medium | Expired amendment records are never pruned; 6-record cap permanently locks a field |
| B-3 | Low | Biochar economics not evidenced (source-only) |
| B-4 | Low | Duplicated price authority (profile vs catalog) |
| B-8 | Low | `apply_soil_amendment`/`get_amendment_status` schema over-advertisement |
| B-9 | Low | Out-of-window stage set not disclosed to the agent |

## Entity anchors (source-verified)

- `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES.biochar` — 9,800¢/acre,
  uptake 1.07, water +0.12, N credit 0, 730-day persistence.
- `src/farmbench/catalog/data/products/soil_amendment.json#biochar` — validated
  catalog row, `base_price` 9,800¢ / `acre`.
- `#amendmentDurationDays`, `#isActiveAmendment`, `#applySoilAmendment`,
  `#amendmentUptakeFactor`, `#amendmentWaterFactor`, `#amendmentAlerts`.
- `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries`.

## Resolved since prior audit

See [findings-and-fixes.md#resolved-since-prior-audit](findings-and-fixes.md#resolved-since-prior-audit).

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
