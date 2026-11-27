# Findings and fixes — the co-op patronage farmer

Severity is relative to the narrow lens of this audit (not whole-farm profitability). Every row is either a source-verified file/symbol caller chain or an artifact-verified reference-year gap; no runtime result is claimed.

## Ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | Unpaid-check exposure from a co-op failure is notice-only, never posted | coop-system.ts:403-447; coop.ts:216-232 |
| F-02 | MEDIUM | No seed-1 reference scenario exercises any co-op tool | scripted-year-baseline.json; scripted.ts |
| F-03 | LOW | Observation omits patronage-due projection and pending call/failure | observe-views.ts:1083-1091; transfers-night.ts:61-65 |
| F-04 | LOW | lat.md calls calls/failure 'not an agent tool' although tools exist | lat.md/community-welfare.md:31 vs finance.ts:1507-1804 |
| F-05 | INFO | Runtime probe blocked by shared-mount EIO; no runtime claim | CLI attempts described in README Probe note |

## Detailed fixes

### F-01 (MEDIUM) — Unpaid-check exposure is notice-only

**Evidence:** coop-system.ts:403-447 computes `exposure` and only interpolates it into the notice message at `:447`; `coop.ts:216-232` defines both legs.

**Fix:** Post a second balanced ledger entry in `writeDownCoopFailure` debiting `losses` and crediting `receivables` for `exposure.unpaidCheckExposedCents`, clear `coop_unpaid_check_<year>`, and include the posted amount in the notice.

### F-02 (MEDIUM) — No reference-year co-op scenario

**Evidence:** `docs/reference/scripted-year-baseline.json` lists 12 mechanic scenarios, none co-op; `src/farmbench/runner/scripted.ts` has no co-op tool call.

**Fix:** Add a `coop_patronage_season` scenario that joins, books/delivers grain, advances to day 365, pays a call and records a failure; assert cash/equity deltas and add it to the baseline generator.

### F-03 (LOW) — Observation omits due/pending fields

**Evidence:** `observe-views.ts:1083-1091` exposes only past cash, taxable income and last year index.

**Fix:** Derive `unpatronizedBushels`, `patronageDueCents` and `pendingCallCents` and add them to `slices.coopPatronage` with `enablingTool` values.

### F-04 (LOW) — Design doc stale on tool exposure

**Evidence:** `lat.md/community-welfare.md:31` says settlement is 'a Night lending-pass step, not an agent tool'; `finance.ts:1507,1591,1696,1733,1804` expose agent tools.

**Fix:** Update the doc paragraph to name the tools and keep the Night pass as the authoritative scheduled path.

### F-05 (INFO) — Runtime probe unavailable

**Evidence:** Three CLI attempts aborted with EIO before any tool call.

**Fix:** Re-run this audit on a filesystem without the mount defect; do not treat the absence of a probe as a passing result.

---

Back to [README](README.md)
