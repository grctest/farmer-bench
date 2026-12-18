# Stage 1 — Identity and catalog

**Stage verdict: Fully functional** for the identity/catalog gate. One Low finding
(CER-22) touches the fallback definition, and one observability note (get_programs)
is carried to CER-16.

## What the stage must prove

1. The catalog/profile loads `organic_transitional` with `transition_years: 0`,
   `premium_pct: 9`, `fee_cents_per_acre: 1500`, `annual_record_requirement: 2`,
   `audit_probability_pct: 35`.
2. `get_certifications` / `get_programs` expose it.
3. The 365-day reachability claim is honest: `organic_transitional` is the only
   organic id reachable in one run with `transition_years: 0`.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `certificationToolEntries` registers `apply_certification` (75), `log_certification_record` (76), `get_certifications` (77); `reinstate_certification` (77.5) in the compliance group; no placeholder flag | source-verified | pass |
| Exposed | `docs/reference/tools/certification.json` publishes the three certification tools with provider schemas | committed-artifact | pass |
| Reachable | No `available` predicate or `prerequisite` domain on the certification entries; phases `M/A/E` / `*` | source-verified | pass |
| Executed | `get_certifications` reads the merged definitions and returns one `availablePrograms` row per definition | source-verified | pass |
| Effective | Catalog row carries 0 / 9 / 1500 / 2 / 35; engine constant carries the same numbers | source-verified | pass |
| Observable | `availablePrograms[].reachableThisRun` and `premiumCarryoverOnly` are derived from the clock, not stored labels | source-verified | pass |
| Settled | No cash or NAV is touched by identity reads; `apply_certification` is the only writer of an application | source-verified | pass |
| Repeatable | Zero-transition status is derived by `certificationStatus`; no expiry is required for the in-year claim | source-verified | pass |

## Full trace

1. **Catalog row.** `src/farmbench/catalog/data/certifications/certifications.json` (lines
   33-61) defines `organic_transitional`: name `Transitional Organic`, category `organic`,
   `transition_years: 0`, `audit_probability_pct: 35`, `premium_pct: 9`,
   `fee_cents_per_acre: 1500`, `annual_record_requirement: 2`, 15 crop ids, provenance
   `estimate`/`low`. The loader `src/farmbench/catalog/certifications.ts#loadCertificationCatalog`
   → `#parseCertificationCatalog` validates uniqueness and that every crop id is in
   `src/farmbench/catalog/schemas.ts#CROP_IDS` (`*` is the all-crop wildcard).
   *Class: source-verified (current JSON + loader).*
2. **Engine constant.** `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`
   (lines 25-37) repeats the same five numbers with `crop_ids: ['*']` and the same
   description. It is not identical to the catalog row (crop scope differs) — see CER-22.
   *Class: source-verified.*
3. **Single merge authority.** `src/farmbench/engine/certifications.ts#certificationsWithTransitional`
   (lines 174-184) returns the catalog list untouched when it already contains
   `organic_transitional`, and appends the engine constant only when it does not. Every
   certification-aware tool that calls this helper therefore sees one definition in a normal
   run. *Class: source-verified.*
4. **Registration.** `src/farmbench/tools/registry/certification.ts#certificationToolEntries`
   declares `apply_certification` (order 75, domain `certification`, phase `M/A/E`),
   `log_certification_record` (76, `M/A/E`) and `get_certifications` (77, `*`).
   `reinstate_certification` is order 77.5 in
   `src/farmbench/tools/registry/compliance.ts`. `src/farmbench/tools/registry.ts#TOOL_BY_NAME`
   throws on a duplicate name at module load, so there is exactly one registry entry per
   name; none is in `#PLACEHOLDER_TOOL_NAMES`. *Class: source-verified.*
5. **Availability predicate.** `src/farmbench/tools/registry.ts#availableToolsForState`
   applies phase and per-entry `available`/`prerequisite` gates. The certification entries
   declare neither an `available` predicate nor a prerequisite domain, so a correct agent
   reaches them from the opening state in the allowed phases; no hidden state or forged
   value is needed to *see* them. *Class: source-verified.*
6. **Provider schema.** The committed `docs/reference/tools/certification.json` shows
   `apply_certification` admitting `certification`, `certification_id`, `program`, `acres`,
   `confirm`, `answers`, `notes`; `log_certification_record` admitting `application_id`,
   `id`, `field_id`, `herd_id`, `kind`, `recordKind`, `record_kind`, `day`, `year_index`;
   `get_certifications` as a broad read-only filter schema. Source parity: the hand-written
   schemas in `registry/certification.ts` carry the camelCase and snake_case spellings, and
   `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` mirrors them at dispatch.
   *Class: committed-artifact + source-verified.*
7. **Read surface.** `src/farmbench/tools/registry/certification.ts#get_certifications`
   (handler lines 400-505) returns `availablePrograms` with `id`, `name`, `category`,
   `transitionYears`, `premiumPct`, `premiumCarryoverOnly`, `feeCentsPerAcre`,
   `auditProbabilityPct`, `annualRecordRequirement`, `eligibleCrops`, `eligibleProducts`,
   `reachableThisRun`, plus per-application rows. `src/farmbench/tools/registry/observe.ts`
   `get_programs` (lines 1301-1412) exposes FSA/CRP data only and does **not** expose
   certifications; the certification read is `get_certifications`. *Class: source-verified.*
8. **Reachability arithmetic.** `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun`
   is `transition_years * 365 > 365 - clock.day`. For `organic_transitional` (0) this is
   false on every day 1..365. For `organic` (catalog: 3 years) it is `1095 > 364` at day 1 and
   `1095 > 0` at day 365, so it is true all run. The only organic-category rows in the
   catalog are `organic` and `organic_transitional`; `#certificationsWithTransitional` can
   add only `organic_transitional`. Hence `organic_transitional` is the only organic id
   reachable in one run with `transition_years: 0`. *Class: source-verified (source-derived
   arithmetic).*
9. **Status on application.** `src/farmbench/engine/certifications.ts#createCertificationApplication`
   (lines 851-888) precomputes `certifiedAt = startedAt + transition_years * 365`; with
   zero transition it stores `status: 'certified'` and `certifiedAt: clock` at enrolment.
   `#certificationStatus` (lines 79-105) re-derives the same result from the clock.
   *Class: source-verified.*
10. **Activation note.** `#certificationActivationNote` (lines 212-226) returns
    "certified on application; the premium pays only on eligible sales" for a zero-transition
    crop program. *Class: source-verified.*
11. **Observation/alert.** `get_certifications` publishes `reachableThisRun: true` and
    `premiumCarryoverOnly: false` for `organic_transitional`; `#certificationActivationNote`
    is used by the welfare/grass-fed cards, not an organic card (see stage 6).
    *Class: source-verified.*
12. **Ledger/NAV.** Identity reads post nothing. The enrolment fee and NAV bucket are stage 2
    and 8 material. *Class: source-verified.*

## Findings

- **CER-22 (Low):** the engine fallback definition and the catalog row disagree on crop
  scope (`['*']` versus 15 ids), and three sale paths do not consult the fallback at all.
  Detail and fix in `findings-and-fixes.md`.
- **CER-26 (Low):** `reinstate_certification` has no closed schema; its provider surface is
  the broad compliance migration vocabulary.
- **Observability note (folded into CER-16):** `get_programs` does not expose certification
  state; only `get_certifications` does.
