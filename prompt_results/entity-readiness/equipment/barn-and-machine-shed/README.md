# Prompt: The barn-and-machine-shed manager (FarmBench individual-entity audit)

Static, source-first audit of `prompts/plan-prompt/equipment-36-barn-and-machine-shed.md` for the `barn` and `machine_shed` fixed structures. Re-derived from the current tree on 2026-12-29.

## Verdict

**Functional — every finding of the 2026-12-29 audit is now implemented and verified.** The barn/shed pair
is simulated end to end (identity, sq_ft, condition, storm and flood exposure, the 40%/event and 15%/event
caps, the 20-head failed-barn capacity loss, shed lay-up cover, wear, repair, condition-priced sale, NAV
and observation, all with live callers), and the previously degraded gates are closed:

- the barn can no longer be sold while an occupied pen it granted floor area to houses a herd
  (`HousingState.structureId` gates `structureInUse`), and a pen whose barn is gone refuses newcomers;
- restoration is no longer throttled to one construct gain per crop year (bounded +40/yr construct gain
  plus the +25 repair ceiling), so a failed structure restores inside one crop year;
- an expired `laidUp` stamp frees its shed floor area at the year boundary and the machine re-covers in
  the Night pass;
- `create_housing` advertises its `kind` enum, opening structures carry a booked basis in the opening
  ledger (a sale retires book value instead of inflating `other_income`), opening and rebuilt structures
  share one full-condition valuation basis, the storage-status failure threshold matches the service
  authority, storm damage is idempotent per event, a bare `laidUp` stamp is not cover, deferred owner
  hours persist and are worked off on the next Night, and the free draw-out is the named unblock path.

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-remediation-pass) for the
per-finding remediation table and [verification.md](verification.md#post-remediation-verification) for
the exact commands and results. The 2026-12-29 audit verdict and its evidence below are preserved as
originally written (static, source-first; no fixed-seed dispatcher probe was executed and no 365-day
fixed-seed run was simulated, so the economic-viability caveat from
[12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) still stands).

### Original audit verdict (2026-12-29, superseded by the remediation above)

**Partially functional** — the barn/shed pair is simulated end to end at source (identity, sq_ft, condition, storm and flood exposure, the 40%/event and 15%/event caps, the 20-head failed-barn capacity loss, shed lay-up cover, wear, repair, condition-priced sale, NAV and observation all have live callers), but several gates are materially degraded: the barn can be sold while a herd is housed in the housing entry its floor area created, restoration is throttled to +35 condition per crop year and needs a purchased skid loader, and a stale `laidUp` stamp permanently occupies shed floor area across a year boundary.

- Technical support: implemented and wired, with the gaps above. Evidence is **source-verified** only; no fixed-seed dispatcher probe was executed.
- Economic result: **not re-probed**. No 365-day fixed-seed run was simulated. Source-derived arithmetic only (see [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)).

## Evidence classes used

| Class | Meaning here |
|---|---|
| `source-verified` | Read from the current `src/` tree and traced through callers. |
| `committed-artifact` | The checked-in test `tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` (BMS-01..13). |
| `runtime-probed` | Not used. No dispatcher probe was authorized. |
| `in-process source evaluation` | A deterministic in-process call of the registered tool handler / engine function against `buildStartingState(catalog)`, used only to confirm arithmetic and control flow. Not a dispatcher probe. |

## Fixed scenario

- Seed: `farmbench-barn-audit` (any seed-invariant claim below was checked without a weather draw).
- Ruleset: `standard` (`state.runConfig` default).
- Opening scenario: `buildStartingState(catalog)` — `barn` 2 000 sq_ft / condition 70 / 2 500 000c resale; `machine_shed` 3 000 sq_ft / condition 70 / 2 000 000c resale.
- Horizon: 365 days, 4 phases per day (M/A/E/N).
- Probes: in-process handler calls only; **no live dispatcher run**.

## Report contents

- [verification.md](verification.md) — anchor, schema and caller table.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios.
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-capability-compatibility.md](02-capability-compatibility.md)
- [03-best-and-worst-conditions.md](03-best-and-worst-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity.md](05-operation-capacity.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-cold-storm.md](08-winter-cold-storm.md)
- [09-interaction.md](09-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Reality re-derived from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Every material claim is labelled with its evidence class. No claim of runtime success is made.
- No source, test, catalog, config or `lat.md/` file was modified. `prior/` and `probes/` do not exist in this folder; nothing outside the 15 report files was touched.
