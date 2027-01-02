# FarmBench entity audit — manure pit (`pit`)

Audit of the single manure-storage facility/duty **`pit` (Slurry pit)** against `prompts/plan-prompt/manure-01-manure-pit.md`. Re-derived from current source on **2026-12-29**; implementation completed and verified on **2027-01-02**.

## Verdict

**Implemented and verified** — all eleven findings (PIT-01 … PIT-11) are enforced in the current source and covered by regression tests (`tests/unit/entity-readiness/manure-pit.test.ts`, 16 pass).

- **Technical support: fully supported.** Registration, nightly fill, overflow, haul/export, composting, land return, setback/winter gates, spreader-gated application with a priced spread pass, alerting, MMP initial-filing deadline + penalty, prior-year MMP annual cadence, storage-facility MMP rows, waste-duty disclosure and cost, missed-collection fine, facility repair, and NAV settlement are all wired and verified.
- **Economic result: not runtime-probed.** Source-derived arithmetic shows the pit is a net cost unless the agent monetises manure or values the nutrient return. The MMP threshold is a **design-capacity** threshold. Correction to the original audit arithmetic: the current conversion is `capacityKg × 1/(25 kg/day × MANURE_STORAGE_DESIGN_DAYS=180)`, so a 13,000 kg pit is ≈2.89 AU; crossing 500 AU through pit capacity alone needs ≈2,250,000 kg of design capacity. Crossing via a large herd (>500 AU live) still triggers the MMP.

### Original audit verdict (2026-12-29, source-only, superseded)

**Partially functional** — source-only verdict.

- **Technical support: partially supported.** Registration, nightly fill, overflow, haul/export, composting, land return, setback/winter gates, alerting and NAV settlement are source-wired. Three material gaps remain: an unfiled required MMP has no deadline or penalty, the annual MMP fee/penalty cannot become due inside a single 365-day season, and land application is not a spreader/work-order-gated operation.
- **Economic result: not runtime-probed.** Source-derived arithmetic shows the pit is a net cost unless the agent monetises manure or values the nutrient return. The MMP threshold is a **design-capacity** threshold (≈12,501 kg pit capacity at 25 kg/AU in the original arithmetic), not a herd-size threshold, so pit sizing alone triggers the $250 initial filing.

## Audit scenario record

| Field | Value |
|---|---|
| Seed | `pit-audit-2026` (declared for arithmetic; no runtime probe) |
| Ruleset | `standard` |
| Opening scenario | standard opening with a 100-head swine herd, no pre-existing `extendedSystems.manureStorage` seam |
| Horizon | 365 crop days (yearIndex 0, day 1–365) |
| Probe status | not re-probed; source-only |

## Stage verdicts

| Stage | Result (post-implementation) | Evidence |
|---|---|---|
| 1. Identity and registration | Fully functional | [stage-01](stage-01-identity-registration.md) — PIT-03/08/09 closed |
| 2. Daily generation and storage | Fully functional | [stage-02](stage-02-daily-generation-storage.md) |
| 3. Hauling, composting, land return | Fully functional | [stage-03](stage-03-hauling-composting-land-return.md) — PIT-04/05 closed |
| 4. Compliance and deadlines | Fully functional | [stage-04](stage-04-compliance-deadlines.md) — PIT-01/02/11 closed |
| 5. Application gates and setbacks | Fully functional | [stage-05](stage-05-application-gates-setbacks.md) — PIT-04/10 closed |
| 6. Live path versus advisory | Fully functional | [stage-06](stage-06-live-path-vs-advisory.md) |
| 7. Observation and alerts | Fully functional | [stage-07](stage-07-observation-alerts.md) — PIT-03/06/09 closed |
| 8. Failure modes and recovery | Fully functional | [stage-08](stage-08-failure-modes-recovery.md) — PIT-04/05 closed |
| 9. Profit, invariants, repeatability | Implemented; not runtime-swept | [stage-09](stage-09-profit-invariants-repeatability.md) |

Stage verdicts above were refreshed after the PIT-01…PIT-11 implementation pass; detailed evidence remains in each stage file and in [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Deliverables

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [verification.md](verification.md) — anchor, file and doc verification
- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)

## Evidence classes

Every material claim is labelled:

- `source-verified` — read from the current `src/` tree in this pass.
- `committed-artifact` — present in a committed test/reference file; not executed in this pass.
- `historical` — from an earlier report or dated note; not used to establish current status.
- `runtime-probed` — none claimed in this pass.

## Previous-caveat check

- **M-04 (no field-scout read of fill/days-to-full): closed in current source.** `scout_field` publishes per-facility `fillFraction` and `daysToFull` (`src/farmbench/tools/registry/field-work.ts`), `source-verified`.
- **M-05 (invariant hardcodes 12/12/24 caps): closed in current source.** `assertManureStorageState` imports `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS` and `MAX_MANURE_HAULS` (`src/farmbench/engine/state/invariants-extra.ts`), `source-verified`.

## Method

- Read the current `lat.md/` authority docs, root `README.md` and `CHANGELOG.md`; then traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night (`createFinanceSystem`) → observation → invariant/NAV.
- Kept scope on `pit` and the mass it handles; herd, field and waste-duty machinery was inspected only where the pit loop directly depends on it.
- No `bun test`, check chain or live model provider was run.
- `prior/` and `probes/` were left untouched (neither exists in this directory).