# Stage 01 — Identity and catalog

**Verdict: Fully functional (`source-verified`; no runtime probe).**
The `pollinator_friendly` certification exists in the catalog, is exposed as a provider-visible program with honest in-year reachability, and covers the declared crop set.

## Specification checked

- Catalog loads `pollinator_friendly` (Pollinator friendly, a habitat and spray-practice claim).
- `get_certifications` / observation expose it before and after enrolment.
- The 365-day reachability claim is honest: a multi-year transition cannot become certified in one run, while a zero-transition program certifies on application day.

## Trace

| Element | Public surface | Registration / exposure | Handler / engine | Persisted state | Observation / alerts | Evidence |
|---|---|---|---|---|---|---|
| Catalog row | `get_certifications.availablePrograms`; observation `sales.credentials.availablePrograms` | `src/farmbench/catalog/data/certifications/certifications.json` | loaded into `context.catalog.certifications.certifications` by the dispatcher | — | `premiumPct`, `feeCentsPerAcre`, `auditProbabilityPct`, `annualRecordRequirement`, `eligibleCrops`, `eligibleProducts`, `reachableThisRun` | `source-verified` |
| Tool registration | `get_certifications` | `src/farmbench/tools/registry/certification.ts` (`certificationToolEntries`, order 77, domain `certification`, phase `*`, `readOnly: true`); spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts` | pure read returning `availablePrograms`, `certifications`, `active` | none | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | `source-verified` |
| Reachability | `get_certifications.availablePrograms[].reachableThisRun` | `certificationUnreachableThisRun` (`src/farmbench/engine/certifications.ts:187`) returns `transition_years * 365 > 365 - clock.day` | `pollinator_friendly` has `transition_years: 0` → `false` | `createCertificationApplication` (`certifications.ts:946`) sets `status: 'certified'` and `certifiedAt = clock` when `transitionDays === 0` | status is **certified on the application day via `certificationStatus`** (`certifications.ts:79`) | `source-verified` |
| Crop coverage | `eligibleCrops` | `certificationCoversCrop` (`certifications.ts:234`) | `crop_ids` are checked after `marketCrop` normalization by callers | — | `eligibleCrops` entries: `sunflower`, `canola`, `pumpkin`, `dry_bean`, `alfalfa`, `cover_mix`, `soybean` | `source-verified` |
| Honest multi-year boundary | `apply_certification` confirms | `certificationUnreachableThisRun` + `CONFIRM_REQUIRED` in `apply_certification` | in-year transition cannot pay in a 365-day run; it must be confirmed and its fee accepted without a payoff promise | application created only on `confirm: true` | reason text states “no premium will be paid” | `source-verified` |
| Catalog terms | `get_certifications.availablePrograms` | catalog row | `premium_pct: 6`, `fee_cents_per_acre: 1000`, `audit_probability_pct: 15`, `annual_record_requirement: 1`, `transition_years: 0` | — | same numbers echoed in observation | `source-verified` |

`get_programs` does **not** list certifications. Its handler only publishes program state (`src/farmbench/tools/registry/programs.ts`, certification prefixes in `programsState.applications` are audit markers, not a program catalog). The certification surface is `get_certifications` plus observation `sales.credentials`. This is a separation of domains, not a missing surface.

## Evidence matrix

| Gate | Check | Evidence class | Result |
|---|---|---|---|
| Exposed | Exactly one `pollinator_friendly` catalog row | `source-verified` (JSON load; reviewed row) | Pass |
| Exposed | `get_certifications` provider-visible, phase `*`, read-only | `source-verified` (`certificationToolEntries` order 77; registry spreads entries; `TOOL_BY_NAME` throws on duplicate) | Pass |
| Exposed | Schema admits its actions/args (read tool: no args) | `source-verified` | Pass |
| Reachable | Zero-transition claim certifies in year (no hidden requirement) | `source-verified` (`certificationStatus` + `createCertificationApplication`) | Pass |
| Honest | Multi-year transition is flagged unreachable in a 365-day run | `source-verified` (`certificationUnreachableThisRun` + `CONFIRM_REQUIRED`) | Pass |
| Effective | Crop coverage 7 eligible crops; corn etc. excluded | `source-verified` (`certificationCoversCrop`) | Pass |

## Observations and gaps

- The catalog premium is a **flat 6%** of eligible sale price capped at `200` sale units per enrolled acre per year (`CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE`, `certifications.ts:337`). There is no habitat-area-scaled premium; the "habitat-based" element is the practice gate, not a premium tier. Logged as **PF-06 (Low)**.
- The catalog description says "No apiary-standing effect is simulated", so any read of pollination as apiary standing is out of scope.
- `pollinator_friendly` has no `product_ids`; crop coverage is the only payout path.
