# Stage 1 — Identity and catalog (`pollinator_friendly`)

**Evidence frame:** seed `farmbench`, ruleset `standard`, 365-day horizon, yearIndex 0. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Catalog loads `pollinator_friendly` once with a habitat-based premium | `src/farmbench/catalog/data/certifications/certifications.json:112-131` (`id`, `category:"pollinator"`, `premium_pct:6`, `fee_cents_per_acre:1000`, `transition_years:2`, `annual_record_requirement:1`, 7 eligible crops) | source-verified | Present |
| Definitions reach tools with a one-season profile appended | `certifications.ts#certificationsWithTransitional:164-173`; `tools/registry/certification.ts#definitionsFrom:32-38` | source-verified | Present; only `organic_transitional` is appended |
| `get_certifications` exposes the program and a reachability flag | `tools/registry/certification.ts#get_certifications:347-437` (`availablePrograms`, `reachableThisRun`) | source-verified | Present |
| 365-day reachability claim is honest | `certifications.ts#certificationUnreachableThisRun:176-181`; catalog `transition_years:2` | source-verified | **False for this entity** |

## Complete trace

- **Exposed:** one registry entry is needed for the read tool, not one per certification; `certificationToolEntries` registers `get_certifications` once (`certification.ts:340-439`) and `TOOL_REGISTRY` asserts unique names (`tools/registry.ts:634-644`). Provider visibility holds via `providerVisibleTools()` (`registry.ts:736-738`).
- **Reachable:** `get_certifications` is `phase:'*'`, read-only, with no domain prerequisite (`certification.ts:341-344`), so an agent can read the program on day 1.
- **Executed:** handler derives everything from `definitionsFrom(context)` (catalog + transitional profile) and `state.clock`; no caller input affects the catalog row.
- **Effective:** the tool publishes `transitionYears`, `premiumPct`, `feeCentsPerAcre`, `eligibleCrops` and `reachableThisRun` (`certification.ts:356-370`).
- **Impossibility (source arithmetic):** `certificationUnreachableThisRun` returns `transition_years*365 > 365 - clock.day`. For `pollinator_friendly` this is `730 > 365 - day`, true for every `day >= 1`. `certificationStatus` (`certifications.ts:69-95`) reaches `certified` only when `startedAt + 730 days` has elapsed, i.e. yearIndex 1 day ~1 at the earliest, outside a 365-day run. The prompt's scope-guardrail sentence "This certification is in-year reachable" is not supported by current source.
- **Observable:** `get_certifications` correctly reports `reachableThisRun:false` and `unreachableThisRun:true` on each application row (`certification.ts:366-369,396-399`). The honest disclosure is present; the advertised economic loop is not.

## Verdict

**Partially functional.** Identity, catalog load and disclosure are source-verified; the in-year reachability claim is false (`PF-01`). A committed-artifact reading of `lat.md/agent-readiness.md` describes the same class of horizon limit for `organic` (3 years) and does not rescue `pollinator_friendly`.
