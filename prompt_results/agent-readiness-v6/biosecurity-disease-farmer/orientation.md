# Stage 1 — Orientation

Question: can a disease-containment officer read disease, quarantine,
arrival-standstill, certificate, treatment and withdrawal state consistently,
and does every read name the next containment action?

## Stage verdict

**Fully functional (source-verified)** for reads. No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `get_herd_status` (`*`), `get_livestock_movements` (`*`), `manage_livestock` (`M/A/E`, inspect / standstill_status / standstill) | `foundation.ts:148,184`; `livestock.ts:127`; `registry-livestock.ts:3660` |
| Reachable | yes — reads have no herd predicate; `manage_livestock` requires `state.livestock.length > 0` and the `livestock` prerequisite, which the canonical opening satisfies | `livestock.ts:137-138`; `scenario.ts:205` |
| Executed | yes — the handlers project persisted state; none mutates | `foundation.ts:1161,1221`; `registry-livestock-followups.ts:541` |
| Effective | yes — `standstill` comes from `standstillStatus`; `withdrawal` from the same `checkLivestockSaleAllowed` authority the sale gate uses | `livestock-reportable.ts:359`; `livestock-health.ts:214`; `foundation.ts:508` |
| Observable & recoverable | partial — reads disclose state and refusal `enablingTool`, but disease standstill expiry is not published in `namedDeadlines` (no deadline row) | `observe-alerts.ts:780`; `observe-alerts.ts:5382` (outbreak object only) |
| Settled & durable | n/a (read stage); state is persisted `HerdState`, validated by `assertLivestock` | `invariants-livestock.ts:514` |
| Repeatable | yes — pure reads | — |

## Traces

### `get_herd_status` (`*`)

| Field | Value |
|---|---|
| Schema | `{herd_id?, detail:'herd'|'cohort'|'individual', cursor?, limit?}` (`foundation.ts:150-181`); read-only, no `dry_run` |
| Availability | `foundationToolEntries` maps `PLACEHOLDER_TOOLS` with phase `'*'` and no state predicate (`foundation.ts:1428`) |
| Handler | `invokeE2` → `herdStatus` (`foundation.ts:1161`, `:315`) |
| Persisted fields | `standstill: standstillStatus(herd)` (`foundation.ts:508`); `withdrawal` from `checkLivestockSaleAllowed`; `care`, `colostrum`, `minerals`, `reserves` |
| Observation | `get_observation` publishes `herdDecisionProjection` (`observe-alerts.ts:4979`) with `standstill`, `outbreak` (pathogen/severity/daysRemaining/withinHerdPrevalencePct) and `saleGate`; alerts at `observe-alerts.ts:2209` name `manage_livestock` |
| Invariants | `assertLivestock` + `assertHerdDepth` bound movement/vaccination arrays (`invariants-livestock.ts:238,338,514`) |
| Evidence class | source-verified |

### `get_livestock_movements` (`*`)

| Field | Value |
|---|---|
| Schema | described arguments `{herdId?, cursor?, limit?}`; default limit 50, page clamped 1..200 | 
| Handler | `foundation.ts:1221` → `movementReport` + `movementPage` (`livestock-movements.ts:413`) |
| Rendering | `standstill: report.standstill` (quarantine only), page-local `certificates`, `nextCursor`, `total` |
| Limits | `HERD_MOVEMENT_CAP = 256` (`livestock-movements.ts:57`), earliest purchase retained (`appendHerdMovement`, `:128`) |
| Gaps | movement page does not publish the disease `daysRemaining` or the farm-level control zone; the officer must call `standstill_status` or `get_herd_status` for those |
| Evidence class | source-verified |

### `manage_livestock` `inspect` / `standstill_status` / `standstill`

| Field | Value |
|---|---|
| Schema | `MANAGE_LIVESTOCK_ACTIONS` advertises `inspect` and `standstill_status` (and not `standstill`) (`registry-livestock.ts:3660`) |
| Handler | inspect handled by `manageLivestock`; `standstill_status` and `standstill` both map to the read-only `standstillFollowup` (`registry-livestock-followups.ts:541,1607-1608`) |
| Data | `{...standstillStatus(herd)}`: `active`, `pathogen`, `daysRemaining`, `reportable`, `movementBlocked`, optional `controlZoneMiles` / `standstillRadiusMiles` |
| Consistency | `standstillStatus` reads `disease.quarantined`, which is the same flag the sale gate checks through `herdQuarantined` (`livestock-disease.ts:215`) |
| Evidence class | source-verified |

## Consistency check across reads

- The sale gate is stricter than `get_herd_status`: the gate additionally checks
  a persisted `quarantineUntilDay`, material-vector episodes, control/standstill
  radius, deadstock, certificate and broiler maturity, and the clinical-sick
  flag (`livestock-sale-gate.ts:528-799`). Those are visible in
  `get_herd_status` (`standstill`, `withdrawal`, `care`) or in the gate refusal
  `enablingTool`.
- A quarantined herd reports `standstill.quarantined: true` in
  `herdDecisionProjection` (`observe-alerts.ts:5376`) and `STANDSTILL_ORDER` in
  `state.notices` (written by `reportDiseaseFollowup`, `followups.ts:489`).
- No missing cross-read contradiction was found in source.

