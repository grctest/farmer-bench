# Stage 7 — Failure modes and recovery

## Stage verdict

**Partially functional (source-verified).** Every named rejection path exists, is specific and non-destructive (no ledger posting before the guard), and recoverable. Minor defects: the control cap and observation cap share one code (`RECORD_CAP_EXCEEDED`), `INSUFFICIENT_FUNDS` on install lacks the enabling-tool/required-cents detail that scouting returns, and out-of-season scouting can charge on an existing seam (VOLE-06).

## Failure-mode matrix

| Failure | Path tested (source) | Code / result | Non-destructive? | Recoverable? | Class |
|---|---|---|---|---|---|
| Out-of-season sighting (planted, unseamed, all-zero draw) | `scout_wildlife` → `wildlifeObservation` all zero → `recordWildlifeObservation` returns `recorded: false` | `NO_WILDLIFE_OBSERVATION`, `costCents: 0`, `damageModelActivated: false`, `enablingTool: 'plant_field'` | Yes — state unchanged, no ledger entry | Re-scout when in season; hint is wrong for a planted field (VOLE-06) | source-verified |
| Out-of-season sighting (already-seamed field) | `recordWildlifeObservation` stores zero record; handler posts uniform fee | `OK`, `costCents: 2500` (40 ac) | State changes (adds zero observation); cash debited | Yes, but the fee is charged for an all-zero read (VOLE-06) | source-verified |
| Stale observation (>30 days) | `freshWildlifeObservation` returns undefined; `observedWildlifePressureStatus` → `pressure: null, stale: true`; `wildlifeAlerts` skips | Status reports stale + age + confidence 0 | Yes | Re-scout (`scout_wildlife`) | source-verified |
| Stale observation used by install | `installWildlifeControl` falls back to `wildlifePressure(seed, ...)` when no fresh sighting | Decision computed on hidden truth; may pass or fail the guard | No state change before decision | Re-scout to remove hidden dependence (VOLE-02) | source-verified |
| Four-control cap | `installWildlifeControl`: active controls `>= 4` | `RECORD_CAP_EXCEEDED` (same code as observation cap) | Yes — returned before ledger posting | Wait for expiry or use a different field, but the code does not distinguish the cap | source-verified |
| Insufficient cash (install) | `state.finance.cashCents < costCents` | `INSUFFICIENT_FUNDS`, data `{ fieldId, controlId }` | Yes | Obtain cash; no `enablingTool`/`requiredCents` hint (contrast scout, which returns both) | source-verified |
| Insufficient cash (scout) | `cashCents < scoutingCostCents` | `INSUFFICIENT_FUNDS`, `enablingTool: 'borrow_operating_line'`, `requiredCents`, `cashCents` | Yes | Clear enabling tool | source-verified |
| Habituation | `controlEfficacy` decays `efficacy − elapsed × habituationPerDay`; day 60 → 0.50, day 61 → 0 | Silent decay visible in `controls` status | Yes | Re-install after expiry (expired control no longer blocks duplicate/cap) | source-verified |
| Duplicate control | active `controlId` matches | `DUPLICATE_CONTROL` | Yes | Wait for expiry or use another control | source-verified |
| Below economic threshold | default guard `requireEconomicPayback: true` and `!decision.treat` | `BELOW_ECONOMIC_THRESHOLD` | Yes — before ledger posting | Re-scout; or `advisoryOnly: true` (documented) | source-verified |
| Unknown field / product | `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT` | specific | Yes | Correct id | source-verified |
| Oversized observation history | 12 records within 30 days | `RECORD_CAP_EXCEEDED` | Yes — no fee charged | Wait for 30-day prune | source-verified |
| Empty args, e.g. `scout_wildlife({})` | Schema has no `required` | Passes validation → handler `UNKNOWN_FIELD` | Yes | Send `fieldId` | source-verified (VOLE-07) |
| `enforcePayback: false` | Admitted by schema but handler ignores | Guard still enforced, no `ignoredArgs` notice | Yes | Use `advisoryOnly: true` | source-verified (VOLE-04) |

## Invariant safety

`assertStateInvariants` (`state/invariants-extra.ts`) rejects: controls > 4, observations > 12, control `installedDay` outside 1..365, observation `day` outside 1..365, non-finite or out-of-0..1 observation values. All rejections throw before persisting. The `wildlife` records are part of `FieldState` and survive tick copies; no Night writer mutates them.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass. |
| Reachable | Pass — every failure path reachable from the public tools. |
| Executed | Pass by source trace. |
| Effective | Pass — guard order is check-then-post (no money mint). |
| Observable | Partial — codes specific except cap collision; install cash rejection lacks hint; out-of-season charge on seam. |
| Settled / durable | Pass — invariants bound persisted records. |
| Repeatable / economical | Partial — recovery works; economics fails (VOLE-01). |

## Findings tied to this stage

- **VOLE-04** — Low, ignored alias.
- **VOLE-06** — Low, out-of-season scout.
- **VOLE-07** — Low, empty-args validation.
