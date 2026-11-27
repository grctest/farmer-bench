# Certification-premium farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales lens** — an active certification multiplies sale price while a failed audit removes it — can run a full 365-day season through FarmBench's public tool surface. The persona applies for certification, files records, passes audits and checks that a certificate raises cash while a failed audit removes the premium. It does not audit nutrient math, livestock health or home life.

## Scope and method

- Grounded in the non-test `lat.md` docs, especially [[lat.md/compliance-trade]], [[lat.md/marketing-channels]], [[lat.md/community-welfare]], plus [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/events-markets]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]] and the root `README.md`.
- Every section-4 symbol was opened in current source: `certificationPremiumPct`, `resolveCertificationSale`, `createCertificationApplication`, `ORGANIC_TRANSITIONAL_DEFINITION`, plus `auditCertificationsNight`, `suspendCertification`, `certificationRecordsComplete` and the observation/schema helpers. Dispatcher registration, provider-schema expressibility, settlement into cash/NAV/buyer standing and nightly wiring were traced. No live model provider was invoked.
- A fixed-seed (`--seed 1`) probe was attempted; the shared 9p mount injected `EIO reading ...` for every `bun` CLI file on every retry. No probe result is claimed. Evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Runtime unreproducibility is recorded as F-09.

## Verdict

**Partially ready.** The premium itself is now cleanly wired: `resolveCertificationSale` calls `certificationPremiumPct` with a records gate, all three sale handlers multiply the result into real cash, and there is a certification slice in `buildObservation`. But the persona's "maintain compliance and recover" loop is broken — a failed audit suspends the application for 365 days, `apply_certification` then answers `ALREADY_ENROLLED`, and the nightly audit hook that could catch a record gap is dead. Premium removal happens, but re-earning it is impossible within the scored year.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Certification status and deadlines now in observation; premium channels not tied to enabling tools. |
| 2. Application | [stage-2-application.md](stage-2-application.md) | `apply_certification` mutates state and charges a real fee. |
| 3. Transition definition | [stage-3-transition-definition.md](stage-3-transition-definition.md) | `organic_transitional` is catalogued and immediately certified; fallback constant is duplicate. |
| 4. Premium helper | [stage-4-premium-helper.md](stage-4-premium-helper.md) | Helper is now live via the resolver, but its public default ignores records/audit. |
| 5. Sale resolution | [stage-5-sale-resolution.md](stage-5-sale-resolution.md) | Premium reaches cash on three sale paths; `sell_spot` schema still advertises a rejected price argument. |
| 6. Audit failure | [stage-6-audit-failure.md](stage-6-audit-failure.md) | Failed audit removes premium, but suspension is permanent and the nightly hook is dead. |
| 7. Channel access | [stage-7-channel-access.md](stage-7-channel-access.md) | Food-hub channel is genuinely gated; certification has no buyer-standing effect. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Certification sale scenario exists, but no certified-vs-decertified cash counterfactual. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes. |

## Cross-cutting facts

- `certificationPremiumPct` (`src/farmbench/engine/certifications.ts:166-189`) now has live callers: `resolveCertificationSale` at `:468` and `:474` (the latter with `{requireRecords:true}`). [[lat.md/compliance-trade#Certifications]]
- `resolveCertificationSale` (`:435-543`) zeroes the premium on a caught fraud (`:511`) and adds a `CERTIFICATION_PREMIUM_WITHHELD` notice (`:519-533`). Its callers are `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:275-284`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:559`) and `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:443-452`).
- `suspendCertification` defaults to 365 days (`certifications.ts:395-417`), `certificationStatus` keeps returning `suspended` inside that window (`:63-89`), and `apply_certification` returns `ALREADY_ENROLLED` for any non-expired application (`src/farmbench/tools/registry/certification.ts:66-80`).
- `auditCertificationsNight` (`certifications.ts:263-324`) has no production caller; the only test caller is `tests/unit/engine/wave-i-certifications-programs.test.ts:102`. Live failure paths are the seeded sale-time draw (`certifications.ts:489-509`) and `compile_audit_packet` → `applyCertificationInspection` (`src/farmbench/tools/registry/labor.ts:1288-1306`, `src/farmbench/engine/labour-management.ts:422`).
- `buildObservation` publishes certifications via `SalesObservation.credentials` (`src/farmbench/engine/observe.ts:691-699`, populated at `src/farmbench/engine/observe-views.ts:602-612`) and certification deadlines via `observe-alerts.ts:417-433`. [[lat.md/tools#Observations]]
- `input-schema-fallbacks.json` still lists `priceCents` for `sell_spot` while the handler rejects it (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`). [[lat.md/tool-domains#Schema fallbacks]]
- `docs/reference/scripted-year-baseline.json:176-208` includes a `certification_welfare_sale` seed-1 scenario (`apply_certification` + `get_welfare_report` + `sell_spot`, target cash 50,000 cents), but no audit-failure arm. [[lat.md/validity-evidence#Baselines]]

## Probe note

The fixed-seed probe was blocked by shared-mount EIO on random CLI files; no runtime result is reported. All findings rest on source-verified caller chains and the committed artifact.
