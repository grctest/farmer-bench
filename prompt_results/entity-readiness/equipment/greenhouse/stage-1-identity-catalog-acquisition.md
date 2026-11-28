# Stage 1 — Identity, catalog and acquisition

**Entity:** greenhouse seam / protected structures · **Verdict: Mostly functional** (G2-01)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / schema | `manage_greenhouse` (`greenhouse.ts#greenhouseToolEntries:38`, domain `field_work`) | source-verified |
| Exposed / registration | `registry.ts:129,578,736,802` — exactly one tool, no shadow machine registration | source-verified |
| Handler | `greenhouse.ts:60` enable → `enableGreenhouseClimate` (`greenhouse-climate.ts:90`) | source-verified |
| Persisted seam | `field.greenhouseClimate` (`state/field-state.ts:57`); `protectedStructure` prerequisite | source-verified |
| Disposal (fixed) | `disableGreenhouseClimate` (`greenhouse-climate.ts:124`) via `clearProtectedStructureSeams` | source-verified |
| Invariant / ledger / observation | `tick.ts:103`; `ledger.ts:141`; `observe.ts:2377` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Seam is a field field, not a structure asset | `field-state.ts:57`; `scenario.ts:83-132` | source-verified | Exposed | PASS |
| One provider-visible tool, correct domain | `greenhouse.ts:38`; `registry.ts:129,578` | source-verified | Exposed | PASS (G2-04 doc) |
| Enable writes real persisted state | `greenhouse-climate.ts:84,90` | source-verified | Executed | PASS |
| Duplicate enable cannot reset running crop | `ALREADY_CONTAINED` at `:100` | source-verified | Settled | PASS |
| Distinct protected structure IDs | `protected-cultivation.ts`; `extendedSystems.protectedStructures` | source-verified | Exposed | PASS |

**Gates:** Exposed/Reachable/Executed/Effective/Observable/Settled/Repeatable PASS (G2-01 prerequisite disclosure carries).

**Findings:** G2-01 (Medium), G2-04 (Low).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
