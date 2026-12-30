# Verification

Re-verified 2026-12-29 against the current `src/` and `lat.md/` tree. Evidence classes:
`source-verified` (file/symbol + live caller chain) and `runtime-probed` (fixed-seed `--seed 1`
dispatcher probe, [probes/probe-certification-premium-season.ts](probes/probe-certification-premium-season.ts)).

## Source symbol anchors

| Anchor | Live callers | Evidence class |
|---|---|---|
| `src/farmbench/engine/certifications.ts#certificationPremiumPct` (275) | `resolveCertificationSale` (1208, 1226); re-exported `public/engine.ts` | source-verified + runtime-probed |
| `src/farmbench/engine/certifications.ts#resolveCertificationSale` (1133) | `sell_spot` (markets-tool-sell-spot.ts:388), `sell_direct` (market-channels.ts:1280), logistics (1998), markets (1314, 2336), specialty (markets-specialty.ts:1906), livestock (registry-livestock-sales.ts:1012) | source-verified + runtime-probed |
| `src/farmbench/engine/certifications.ts#createCertificationApplication` (946) | `apply_certification` (registry/certification.ts:143) | source-verified + runtime-probed |
| `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` (25) | `certificationsWithTransitional` (175) → certification.ts:36, compliance.ts:1079, lending-night.ts:183, markets.ts:1316/2338; catalog also carries the row | source-verified + runtime-probed |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` (614) | `resolveCertificationSale` (1249), `auditCertificationsNight` (864), `certificationPremiumPct` (318), reads in observe-views / certification tool | source-verified + runtime-probed |
| `src/farmbench/engine/certifications.ts#certificationAuditFires` (654) | `certificationAuditDecision` (725) → sale + Night audit | source-verified + runtime-probed |
| `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` (557) | `log_certification_record` (registry/certification.ts:326) | source-verified + runtime-probed |
| `src/farmbench/engine/certifications.ts#auditCertificationsNight` (839) | `settlementSweepsNight` (`finance/lending-night.ts:181`) | source-verified + runtime-probed |
| `src/farmbench/engine/observe.ts#buildObservation` (5509) | `get_observation` tool (`tools/registry/observe.ts:328`) | source-verified + runtime-probed |
| `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` (164) | `buildSalesObservationSlices` (observe-views.ts:2988) | source-verified + runtime-probed |
| `src/farmbench/tools/registry/market-channels.ts` gate (591–611) | `sell_direct` | source-verified + runtime-probed |

## lat.md references used

- `lat.md/compliance-trade.md` — `#Certifications`, `#Finance, certification and program authority`, `#Perception schemas and observation`
- `lat.md/marketing-channels.md` — `#Direct channels`, `#Channel access`, `#Unit-aware crop sale routing`
- `lat.md/community-welfare.md` — standing and welfare sections (no certification linkage found in code)
- `README.md` — deterministic seeded runs, 365-day four-phase model, public tool registry

## Seed-1 dispatcher probe

Command (per arm):
`bun prompt_results/agent-sales-readiness-v2/23-certification-premium-farmer/probes/probe-certification-premium-season.ts <ARM>`

| Arm | Enroll | Records | Sale | Result |
|---|---|---|---|---|
| `BASE` | — | — | `sell_spot` | OK, effective 385c, cash +614,844c |
| `CERT_PAID_HERD` | organic_transitional day 90 | 2 herd tag_id | `sell_spot` | OK, **premium 9%**, effective 421c, cash +677,795c; second sale also 9%; caller price refused (`CALLER_PRICING_IGNORED`) |
| `CERT_FIELD_RECORD` | organic_transitional day 90 | field attempt | `sell_spot` | field record `VALIDATION_ERROR` (`dueDay: null`); night audit → suspended + 50,000c fine; sale base 385c |
| `CERT_NO_RECORDS` | organic_transitional day 90 | none | `sell_spot` | night audit fires → suspended + 50,000c fine; sale base 385c |
| `CERT_SKIPPED_DRAW` | organic_transitional day 91 | none | `sell_spot` | draw missed → stays certified; `premiumWithheldReason` on sale; base 385c; no fine |
| `LOCAL_CSA_PAID` | local_csa day 90 | 2 herd tag_id | `sell_direct food_hub` | OK, **premium 12%**, 450c, revenue 726,300c, cash +714,195c; second sale `CAPACITY_EXCEEDED` |
| `LOCAL_CSA_FAIL` | local_csa day 90 | none | `sell_direct food_hub` | suspended after night draw → `CERTIFICATION_REQUIRED`, cash 0 |
| `ORGANIC_TRANSITION` | organic (3-year) confirm | none | `sell_spot` | `applying` (918 days left); no premium; base 385c |

Raw output: [probes/probe-certification-premium-season.output.jsonl](probes/probe-certification-premium-season.output.jsonl).

## Runtime check matrix

| Check | Result |
|---|---|
| Observation surfaces certification status | **no** (`credentials` pruned by the 900-char budget) |
| Observation surfaces premium channels | **no** (`catalogues.channels` lacks `requires_certification`) |
| `apply_certification` mutates state + fee | yes (60,000c; `CERT-0-90-1`) |
| Transitional profile honoured at sale | yes (0-year pays 9%; 3-year pays 0) |
| `certificationPremiumPct` live caller multiplies settled price | yes (`resolveCertificationSale` → sale handlers) |
| Field record corroboration | **no** (`dueDay` null on all public work orders) |
| Herd record corroboration | yes (`tag_id` → record → complete) |
| Caller price refused | yes (`INVALID_SALE / CALLER_PRICING_IGNORED`) |
| Failed audit revokes certificate and premium | yes (suspended + 50,000c fine; next sale base) |
| Decertification closes premium channel | yes (`CERTIFICATION_REQUIRED`) |
| Missed audit draw withholds premium | yes (`premiumWithheldReason`) |
| Failed audit visible as an observation alert | **no** (`alerts` filtered empty) |
| Clean audit "pass" recorded | **no** (complete records skip the audit) |

## Limits of this verification

- A full 1,460-tick year was not simulated. The growth phase is fast-forwarded (mature stand,
  fixed yield, harvest day 265, open work window, corn dried to 12% to bypass the elevator
  moisture gate). Every certification, record and sale call from `apply_certification` onward is
  real dispatcher work on unchanged engine code.
- The herd-procedure workaround is the only record-corroboration path; a crop-only farm cannot
  complete records (F1).
- No live model provider was invoked (per operator constraint).
