# Conservation easement (land enterprise) — entity readiness audit

Prompt: `prompts/plan-prompt/land-10-conservation-easement.md`.
Re-audited from the **current working-tree `src/`** on 2026-12-18 (the prior snapshot `04d291f4c` is treated as a historical lead only). No runtime probe was authorized or run.

## Verdict

| Axis | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — catalog row, unique-id enrollment, full-field acre removal, duty alerts, termination and the 20% clawback are live and source-verified; but partial-acre enrollment does not remove acres from cropping in the standard ruleset, enrollment does not refuse a standing crop, and the published payment day is never honoured. |
| Economic viability | **Not verifiable** as honest income from a source-only audit; a source-level double-use remains reachable (partially enrolled acres still plant and harvest). No fixed-seed dispatcher probe was run, so no runtime success is claimed. |

Change from prior audit: the two previously reported critical/high defects are **resolved in current source** — the same-field/same-year re-enrollment mint (CE-01) is closed by a persisted `LandEnterpriseCycle` replay guard, and the NAV double count (CE-02) is closed because the `landEnterpriseReceivable` bucket is excluded from NAV `total`. See "Resolved since prior audit" in [findings-and-fixes.md](findings-and-fixes.md).

## Persona and evidence policy

- Fixed seed: **3** (chosen for a non-default seed; reference prose notes seed 3 is the profitable published seed).
- Ruleset: **default / standard** (no realism grid zones) — the persona used for every source claim.
- Opening scenario: canonical `standard` opening farm (fields, no pre-existing easements).
- Horizon: **365 days / one crop year**, four phases/day.
- Runtime: **not re-probed**. A fixed-seed public-dispatcher probe was not authorized; all claims are static file/symbol reads. Committed artifacts (e.g. `docs/reference/tools/operations-9.json`) are dated evidence only and are not used to establish current schema behavior.

Evidence classes used: **source-verified** (all stage and finding claims), **committed-artifact** (dated reference manifest, cited only as dated), **historical** (prior CE-01..CE-05 caveats, cross-checked), **runtime-probed** (none).

## Documents

| Stage | Verdict | Document |
|---|---|---|
| 1 — Catalog identity | Fully functional | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 — Acres removed | Partially functional | [stage-2-acres-removed.md](stage-2-acres-removed.md) |
| 3 — Enrollment | Fully functional (schema caveat) | [stage-3-enrollment.md](stage-3-enrollment.md) |
| 4 — Payment | Partially functional | [stage-4-payment.md](stage-4-payment.md) |
| 5 — Exit and clawback | Partially functional | [stage-5-exit-and-clawback.md](stage-5-exit-and-clawback.md) |
| Findings | — | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | — | [verification.md](verification.md) |

## Key source anchors

- `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` (6,500¢/acre/year, `restrictsCropping: true`, `gov_payments`, duty day 120, payment day 30), `#EARLY_EXIT_CLAWBACK_SHARE` (0.2), `#publishedLandEnterpriseBands` (`paymentAuthority: 'enrollment'`).
- `#enrollLandEnterprise`, `#croppingAcresForLandEnterprise`, `#terminateLandEnterprise`, `#advanceLandEnterpriseNight`, `#dealLandEnterpriseCycles` (`LandEnterpriseCycle` replay guard), `#landEnterpriseNavBucket`, `#landEnterpriseAlerts`, `#landEnterpriseStatusView`.
- `src/farmbench/engine/scoring.ts#computeNav` / `#assembleNav` (NAV bucket excluded from `total`).
- `src/farmbench/engine/events.ts:1234` (`advanceLandEnterpriseNight` Night caller).
- `src/farmbench/engine/agronomy.ts#cropFullyCommittedForField`, `#croppingFractionForField`.
- `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder` (dead gate — field never supplied by callers).
- `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`.
- `src/farmbench/tools/registry-work-order-planting.ts:678,942` (planting gates).

## Finding summary

| ID | Severity | Status |
|---|---|---|
| CE-01 | Critical | **Resolved** (cycle replay guard) |
| CE-02 | High | **Resolved** (NAV bucket excluded from total) |
| CE-06 | High | **Open** — partial-acre enrollment not removed from cropping |
| CE-03 | Medium | **Open** — `paymentDueDay` published but never honoured |
| CE-04 | Medium | **Open** — enrollment does not refuse a standing crop |
| CE-07 | Low | **Open** — enrollment tool schema has no declared `required` args |
| CE-05 | Not verifiable | Economics not evidenced (source-only) |
