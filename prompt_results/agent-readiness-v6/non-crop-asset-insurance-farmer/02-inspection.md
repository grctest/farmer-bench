# Stage 2 — Inspection

Gate: `underwriterInspection` gates coverage on a real inspection with a specific
enabling tool. Verdict: **FAIL** (INS-02; technical).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | **None.** No registry entry reads non-crop inspection state; `get_insurance_status` publishes no inspection/exclusion fields for non-crop policies (`REGISTRY/observe.ts:1229` publishes record + active + claims + premiums only) |
| Registration / availability | `underwriterInspection` is exported via public barrels (`public/engine.ts:873`, `public/engine-production.ts:28`, `api-manifest.json`) — engine-API visibility is not provider-tool visibility |
| Handler | None. `inspectNonCropPolicy` (`non-crop-insurance.ts:307`) computes upkeep debt from machine condition and `recordsMissing` from a `noncrop_records_missing:` marker, then calls `underwriterInspection` (`:327`) |
| Engine mutation | None in play: the only callers of `inspectNonCropPolicy` found by grep over `src/` are none; its sole caller chain is `inspectNonCropPolicy → underwriterInspection`. Test callers exist (`tests/helper-wiring.test.ts:89`, unit tests) — tests are not a live loop |
| Scheduler / Night caller | None. No Night pass calls `inspectNonCropPolicy`/`underwriterInspection`; `nonCropInspectionKey` is never persisted by any tool/Night pass |
| Persisted state / invariants | `noncrop_inspection:<policyId>:<year>` key builder exists (`:299`) but is written nowhere in `src/` |
| Observation / alert | None naming an enabling inspection tool |
| Ledger / NAV | Exclusions/uplift never reach premium or claim: `settleDueNonCropPremiums` and `claimPayoutCents` never consult inspection output |
| Exact symbols | `underwriterInspection` (`non-crop-insurance.ts:274`), `inspectNonCropPolicy` (`:307`), `nonCropPolicyStatus.exclusions` is always the caller-supplied default (`:854`) |

**Reality:** a helper + state-deriving wrapper + tests exist, but no tool, Night
caller, persisted marker or claim/premium consumer. Per the prompt rule, a helper
without a live caller is not an implemented loop.
