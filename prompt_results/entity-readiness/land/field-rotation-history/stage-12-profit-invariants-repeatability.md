# Stage 12 — Profit, invariants and repeatability (field history)

**Verdict: Partially functional technically / Not verifiable economically** [source-verified; runtime not re-probed]. No fixed-seed 365/730-day dispatcher probe was authorized, so no terminal-state or profitability claim is made.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Tools in the loop are single-registered and provider-visible (stages 1-11). |
| Reachable | Pass | Static prerequisite chains resolved to live callers. |
| Executed | Pass (static) | Dispatcher validation/normalization path exists (`validateToolArgs`/`normalizeToolArgKeys`); not exercised. |
| Effective | **Fail (FH-A, FH-E)** | Continuous-corn penalty applied twice on zoned fields; legume quality credit missing from zoned preview. |
| Observable/recoverable | Pass | Memory and refusals published; per-zone breakdown missing (FH-C). |
| Settled/durable | Pass (with FH-B caveat) | Invariants and bounded arrays survive phase/year by code inspection. |
| Repeatable/economical | Partial / Not verifiable | Second-season path is a code-level guarantee (`.slice(-4)`); no run reconciles lots/sales, and no seed establishes entity profitability. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| Continuous-corn penalty reaches the stand | `crop-quality.ts#refinedRotationQualityFactor:651-657`; `field-history.ts#rotationAcceptance:192`; `agronomy.ts:2038` | source-verified | One-year corn-on-corn ~0.96 (zoned factor) plus ~0.97 (refined) |
| Legume credit reaches N and quality | `crop-zones.ts#legumeNCreditForCrop` (live at `crop-zone-commit.ts:644`, `crop-completion-harvest.ts:842`); `crop-quality.ts:667-672`; `field-history.ts:72-85` | source-verified | N credit live; quality credit missing from zoned preview (FH-E) |
| Diversity bonus / index | `field-history.ts#rotationDiversityIndex:214-225`, `#rotationDiversityAdvisory:235-247` | source-verified | Advisory readers; `empty-history` basis |
| Four-season memory persists and drops oldest | `.slice(-4)` at `field-history.ts:45,314,429,615`; `takeLast(...,4)` at `:396,612` | source-verified | Code-level second-season guarantee |
| Harvested lots and sales exist | harvest work-order settlement, `crop-completion-harvest.ts`, `scoring.ts` NAV | source-verified | Sales outlets gated; not reconciled for this entity |
| Double application distorts the rotation plan | `agronomy.ts:2038-2046` vs `plantingRotationQuality` | source-verified | **FH-A** |
| No fixed-seed reconciliation / terminal-state evidence | none | source-verified | Economically **Not verifiable** |

## Complete trace

- **Public tool/action & schema:** full season loop uses planting, harvest, status, lease and drainage work orders; no single "rotation" settlement tool — rotation quality is a factor inside stand quality.
- **Registration & availability predicate:** all constituent tools single-registered (stages 1-11); strict rotation policy opt-in.
- **Handler:** `registry-work-order-planting.ts` books with `seedQuality`; harvest completion writes history and settles lots; agronomy tick applies quality factors.
- **Engine mutation:** `fieldHistory`/`zoneHistories`, `cropStand.cropQuality.managementQuality`, lots/inventory, cash/receivables.
- **Scheduler/Night caller:** agronomy and grid ticks each phase; Night rent/crop-share settlement and NAV recompute; year boundary retains bounded arrays.
- **Persisted state & invariants:** `assertStateInvariants` sweep; history cap/dedup/order; FH-B cross-check gap.
- **Observation/alert:** `get_field_status`, lease notices, zone alerts (FH-C for per-zone).
- **Ledger/NAV settlement:** lots valued through quality factors; `computeNav` soil/land/growing buckets; no direct cash line for rotation itself.
- **Exact source symbols:** `agronomy.ts:2038-2046`, `field-history.ts#plantingRotationQuality`, `#rotationDiversityIndex`, `crop-quality.ts#refinedRotationQualityFactor`, `scoring.ts#computeNav`, `invariants.ts#assertStateInvariants`.

## Evidence needed to upgrade economics (not produced here)

An authorized fixed-seed (`1`, `standard` + `realism_v1` cross-check, 365-day and 730-day) run that: plants corn after corn on one field, records the settled `managementQuality` vs the published `plantingRotationQuality`; plants a legume successor and verifies N credit and +2% quality; harvests and posts lots; runs a second season and confirms the fourth-season entry is dropped; and reconciles terminal NAV/cash. Without this, technical support is argued from code, economics remain unestablished — generic reference profitability or one seed would not establish entity profitability.
