# Findings and fixes — catalog provenance and registers

**Verdict:** PARTIAL — 4 open findings (1 High, 2 Medium, 1 Low); 3 stale findings resolved/partially resolved.

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe. **[S]** = source-verified; **[R]** = runtime-probed in this audit (`/tmp/opencode/fb023/`); **[A]** = committed/generated artifact. No source was modified.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | catalogHash omits register tags; separate provenance digest not bound [R] |
| F2 | Medium | Provisional coverage absent from check/release; V8 missing [S]/[R] |
| F3 | Medium | Publication writer does not gate on register state [S] |
| F4 | Low | No agent-visible provenance/register surface [S] |

---

## F1 — High: Published catalogHash omits all register/provenance tags

**File/symbol:** `src/farmbench/catalog/loader.ts#hashCatalogBundle:364-397 (no provenance digest); #buildCatalogBundle:358 (separate `provenance` field)`.

**Live-caller chain / probe:** `hashCatalogBundle` → `bundle.hash` → `engine/facade.ts:190,250` → `season/attempt.ts:347#catalogHash` → sealed result provenance.

**Evidence ([R] runtime-probed):** Loaded bundle: `provenance=21fd260a…`, `bundle.hash=408500d4…`, `bundleHashEqualsProvenance:false` ([R]).

**Impact:** A published run's catalogHash cannot prove which source/provisional tags were in force; tag edits are invisible to tamper detection.

**Fix:** Include `hashCatalogProvenance()` inside `hashCatalogBundle`'s canonical object so `catalogHash` binds tags.

## F2 — Medium: Provisional coverage blockers absent from check and release

**File/symbol:** `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage:974-985 called only by scripts/calibration-report.ts#buildCalibrationRelease:1069-1074`.

**Live-caller chain / probe:** `package.json` `check` and `scripts/release.ts#RELEASE_COMMANDS:94-119` contain no `calibration:report` step; gate artifacts lack V8.

**Evidence ([S] source-verified):** Coverage assertion succeeds with correct ids ([R]); `collect.json`/`selfcheck.json` contain no V8 ([R]).

**Impact:** A missing provisional row can ship through the automated release path.

**Fix:** Run `calibration:report --evidence-out` in `check` and release; feed V8 metrics into `validity:gates --collect`.

## F3 — Medium: Register tags not bound to the publication decision

**File/symbol:** `src/farmbench/season/reports.ts#writeSeasonReport:292-299; runner/results.ts#writeLeaderboard`.

**Live-caller chain / probe:** Report writer calls only `assertPublicArtifactDisclosesNoSeed`; no coverage/hash verification in the publication path.

**Evidence ([S] source-verified):** Source-verified: no `SOURCE_REGISTER`/`hashCatalogProvenance` import in `season/reports.ts` ([S]).

**Impact:** A season report can be published with an unknown register tag set.

**Fix:** Require a verified provenance digest in `writeSeasonReport`/`evaluatePublicationGate` and fail closed on mismatch.

## F4 — Low: No agent-visible register state or public facet export

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation; tools/input-schema-fallbacks.ts; public/catalog.ts:71-72`.

**Live-caller chain / probe:** Public catalog facet exports bundle helpers only; no `get_catalog_provenance` tool exists.

**Evidence ([S] source-verified):** Caller/export grep shows no register helpers in the agent-facing surface ([S]).

**Impact:** An agent cannot discover or assert constant tagging through tools.

**Fix:** Add a read-only provenance tool and export register helpers through `public/catalog.ts`.

---

## Resolved since the earlier audit (now fixed — not open findings)

The following stale claims were re-verified and are **fixed in current source**. They are recorded here so a reader does not re-report them, and so the evidence for the fix is auditable:

- **Stale F1 — 'assertSourceRegister has no production caller'** — `buildCatalogBundle:303` now calls `assertSourceRegister` and `aggregateCoverage` with a missing-id throw, plus `catalog_lint.ts:16` ([S]); probe 89/89 covered ([R]). ([S] source-verified)
- **Stale F2 — 'bundle hash does not bind register tags' (original form)** — Partial fix: `hashCatalogProvenance()` digest added and attached as `bundle.provenance` ([S]/[R]); publication hash still omits it, recorded as F1. ([S] source-verified)
- **Stale F4 — 'no load-time block for an untagged constant' (source-register half)** — `buildCatalogBundle:308-312` now throws on missing required source constant ids ([S]). Provisional/engine-literal half remains open (F3/stage 6). ([S] source-verified)
