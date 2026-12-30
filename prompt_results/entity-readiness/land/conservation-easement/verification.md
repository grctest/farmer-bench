# Verification — conservation easement

**Audit date:** 2026-12-29
**Entity:** conservation easement (`conservation_easement`) — land enterprise
**Prompt:** `prompts/plan-prompt/land-10-conservation-easement.md`
**Verdict:** Partially functional (source audit only)

## 1. Method and evidence classes

- Source-first audit. No `agent-readiness*`, `code-quality*`, sales or environmental report was used to establish current status.
- No `bun test`, full check chain, or live model provider was run. No public-dispatcher probe was authorized or executed.
- Evidence classes used:
  - **source-verified** — read from the current `src/` tree today.
  - **committed-artifact** — existing repository tests/docs (dated evidence, not proof of today's runtime).
  - **runtime-probed** — none.
  - **historical** — prior audit wording only; never used for current status.

### Documents read first

- `lat.md/land-water.md` (land enterprises, leases, parcels; lines 122-124)
- `lat.md/enterprise-economics.md` (Ancillary income)
- `lat.md/environmental-systems.md`
- `lat.md/finance-night.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `README.md`, `CHANGELOG.md`

### Scenario recorded for any evidence

| Field | Value |
|---|---|
| Seed | `audit-ce-20261229` (no run executed) |
| Ruleset | `realism_v1` (`resolveRunConfig`, `src/farmbench/engine/run-config.ts:236`) |
| Opening scenario | `buildStartingState` default: `F-001`, 40 acres, two 20-acre zones, starting lease |
| Horizon | 365 days (4 phases/day) + year-boundary roll to `yearIndex + 1` |
| Runtime behavior | **Not re-probed** |

## 2. Anchor resolution (prompt section 4)

Every symbol named by the prompt resolves in the current tree and has a live caller:

| Prompt anchor | Resolved | Live caller / use | Class |
|---|---|---|---|
| `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` | `:59` | `enrollLandEnterprise`, `publishedLandEnterpriseBands`, `sweepExpiredLandEnterprises`, `advanceLandEnterpriseNight` | source-verified |
| `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` | `:223` | `registry/land-enterprises.ts` → `enroll_land_enterprise` | source-verified |
| `src/farmbench/engine/land-enterprises.ts#croppingAcresForLandEnterprise` | `:36` | `croppingAcresZoneIds`, `croppingFractionForField`, `cropFullyCommittedForField`, status view | source-verified |
| `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` | `:410` | `registry/land-enterprises.ts` → `terminate_land_enterprise` | source-verified |
| `src/farmbench/engine/land-enterprises.ts#EARLY_EXIT_CLAWBACK_SHARE` | `:109` | terminate clawback, duty-breach clawback, clawback preview, band publish | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | `:1141` | score/nav callers; `landEnterpriseNavBucket` read at `:929`, total assembled at `:1056` | source-verified |
| `src/farmbench/engine/events.ts` calls `advanceLandEnterpriseNight` | `:1234` | night phase in `events` system | source-verified |

Additional live symbols checked:

- `src/farmbench/tools/registry.ts:163` — `landEnterpriseToolEntries` wired into `TOOL_REGISTRY`.
- `src/farmbench/engine/observe.ts:837,954` — observation slice publishes `landEnterpriseStatusView`.
- `src/farmbench/engine/state/invariants-extra.ts:2190` — `assertLandEnterpriseState`.
- `src/farmbench/engine/agronomy.ts:1259,1271,1365,2126` — full-commit skip and zone filter.
- `src/farmbench/engine/zone-fanout.ts:33` — croppable gate helper (unwired in live plant/harvest callers).
- `src/farmbench/tools/registry-work-order-planting.ts:685` — full-enrollment plant refusal.
- `src/farmbench/tools/registry-work-order-harvest.ts:585` — harvest fanout without croppable gate.

## 3. Seven-gate coverage matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed — one enterprise row | Pass | source-verified (`LAND_ENTERPRISES`) |
| Exposed — one enrollment tool, complete schema | Partial — schema lacks `required`/`kind` enum (CE-08) | source-verified + committed-artifact |
| Reachable — eligible parcel and window | Pass — owned or live-leased field, phase `M/A/E` | source-verified |
| Executed — one state-bound unique-id record | Pass | source-verified |
| Effective — acres removed; payment state-derived | Partial — full only; partial not enforced (CE-06); payment state-derived | source-verified |
| Observable and recoverable — duty/payment day and next tool | Partial — duty alerts and planting hint present; payment day false; duplicate hint wrong (CE-03, CE-07) | source-verified |
| Settled and durable — one payment, year boundary, NAV | Partial — one keyed posting, NAV total counts once; payment not on documented day (CE-03) | source-verified |
| Repeatable and economical — clawback once; no double payment | Partial — same-year guard and once-clawback pass; 80% mint (CE-01); stacking/low edge cases (CE-09, CE-10) | source-verified |

## 4. Deliberate design notes found in comments

- `cropFullyCommittedForField` and the agronomy tick intentionally skip only fully committed fields. The committed test `T12-03` asserts partial enrollment does not scale per-field crop development (`tests/land-enterprise-gates.test.ts:74-99`), and the `croppingAcresField` gate is exercised only directly (`:112-149`). This documents that partial removal was scoped to zone development, leaving the live plant/harvest paths ungated — the basis for CE-06.
- `publishedLandEnterpriseBands` explicitly says `paymentAuthority: 'enrollment'`, consistent with current behaviour. That makes the published `paymentDueDay` a dead field and the basis for CE-03.

## 5. Re-audit of the post-remediation notes

| Note | Source result |
|---|---|
| Existing easement pricing/duty/guards/expiry/clawback/events wiring present | Confirmed source-verified |
| CE-01 enroll → terminate → re-enroll mints 80% | Same-year re-enroll is blocked; one-cycle 80% payout per field-year remains. **Not closed.** |
| CE-02 payment credited to cash and counted in NAV | **Closed**: `total` excludes `landEnterpriseReceivable`; NAV delta == cash delta. Residual CE-11. |
| CE-03 paymentDueDay ignored | **Confirmed open.** |
| CE-04 standing crop accepted | **Confirmed open** and upgraded to High because harvest is also ungated. |
| CE-05 economics not evidenced | **Confirmed gap.** |

## 6. Toxicity/limits

- No runtime execution: `enroll`/`terminate`/`honour`/`status` success, ledger idempotency and NAV deltas are inferred from source and committed artifacts only.
- Source arithmetic establishes the CE-01 leak as a consequence of the current formulas; it does not establish that the dispatcher path will execute in a live run.
- `prior/` and `probes/` were not present in the report directory and were not touched.
- No source, test, catalog, config or `lat.md/` files were modified during this audit.
