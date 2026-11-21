# Identity-preserved / malting-barley contract grower — agentic readiness audit (v2 re-analysis)

## Scope

This folder audits one narrow enterprise: an agent producing malting barley or identity-preserved (IP) grain under premium contracts with isolation, cleanout, refuge, tolerance, and stewardship-audit requirements. The question is whether this contract-production tree works end-to-end through the **public tool surface** over a 365-day season. Livestock, processing lines, greenhouse tech trees, home life, and succession are out of scope except where they share quality/label plumbing.

This is a **genuine re-analysis** of the current tree, not a copy of `agent-readiness/identity-preserved-contract-grain-farner/` (v1 typo folder). Every v1 finding was re-derived from current source; the v1 audits predate the seven fix passes recorded in `agent-readiness/implementation-status.md` and `CHANGELOG.md`.

## Method

- Grounded in all non-test `lat.md/*.md` design docs plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/compliance-trade`, `lat.md/marketing-channels`, `lat.md/crop-operations`, `lat.md/crops`, `lat.md/machinery-labor`, `lat.md/events-markets`, `lat.md/tool-catalog`.
- Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` for the stated current state, then **verified** each claim against source rather than trusting it.
- Ran fixed-seed (`1`) dispatcher probes (`createRun` → `createSession` → `invokeTool`): orientation reads, `sign_marketing_contract`, refuge seed order, IP/malting settlement (premium, pass/fail spread, non-enforcing gates, saved seed), duplicate market-sale notices, `manage_sprayer` register/clean, `plant_field`, and `get_profit_levers` gating. No live model provider was used.
- Cite `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`. Every cited line number was checked against the current file. "Probe" means reproduced through the dispatcher on seed `1`; "code-read" means confirmed by source inspection only.

## Bottom line (fresh)

The **money plumbing of the specialty tree is now real**. The four v1 Critical settlement findings are FIXED: the IP premium is posted to cash, malting pass and fail settle at materially different cash, the elevator route pays its malting premium (and no longer double-charges drying), and the duplicate-notice crash is gone. Harvest quality now reaches sale cash through `settledLotPriceCents`, contract delivery deadlines appear in the observation, and a `specialty_sale` profit lever exists. `stewardshipAudit`, `cleanoutHoursRequired`, `isolationDistanceMet`, `SAVED_TRAIT_SEED_FINE_CENTS`, and a `sign_specialty_contract` action remain dead/absent — the compliance story is still mostly a narrative.

What still breaks **now**:

1. **CRITICAL NEW: a successful `manage_sprayer clean` kills the run.** `cleanSprayer` writes explicit `undefined` residue fields into state (`src/farmbench/engine/sprayer-hygiene.ts:295-303`); the dispatcher's post-call `snapshot()` then throws `TypeError: Canonical JSON does not allow values of type undefined` (`src/farmbench/engine/facade.ts:314`, `src/farmbench/runner/dispatcher.ts:1149`). Probe: register OK, clean throws, and every later tool call throws too. The documented cleanout stage is unusable through the public surface.
2. **No specialty contract can be signed.** `sign_marketing_contract` is a generic forward (`src/farmbench/tools/registry/markets.ts:783`), and the paperwork rows in `SPECIALTY_CONTRACT_DOC_ROWS` (`src/farmbench/tools/registry/observe.ts:113-131`) have no filing tool or state field.
3. **Identity gates still gate nothing.** `cleanoutMet`/`offTypeMet` are computed from caller arguments and only echoed in `data` (`src/farmbench/tools/registry/markets-specialty.ts:258-264, 349-361, 376-386`). Probe: `cleanoutHoursLogged:0, cleanoutHoursRequired:10, offTypePct:5` still paid the full 600,000c IP settlement.
4. **NEW: the `specialty_sale` lever is gated on the wrong lot prefix.** `opportunityAvailable` checks `lot.id.startsWith('VAL-LOT-')` (`src/farmbench/engine/profit-opportunities.ts:158-159`), but grain harvest lots are `L-<order.id>` (`src/farmbench/engine/crop-completion.ts:905`). Probe: lever hidden with a real `L-*` barley lot, visible only with a value-added `VAL-LOT-*`.
5. **No barley N-planning tool; germination is hardcoded to 96%** (`src/farmbench/engine/crop-completion.ts:784`); MRTN guidance remains corn/soybean only (`src/farmbench/engine/nutrient-recommendations.ts:38-88`).
6. **No profitable contract year.** Seed 1 reference is −5,549,834c (`docs/reference/scripted-year-baseline.json:20`), seeds 2/3 also negative, no profitability floor, and no contract-grain driver or persona exists.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | still-open (NEW) | Successful `manage_sprayer clean` throws in snapshot; run dies and all later calls throw. |
| F-02 | Critical | FIXED | IP premium now posted to cash (v1 F1): probe +600,000c, not +450,000c. |
| F-03 | Critical | FIXED | Malting pass/fail now pay different cash (v1 F2): 600,000c vs 356,000c. |
| F-04 | Critical | FIXED | Elevator malting premium reaches cash; drying not double-charged (v1 F3). |
| F-05 | Critical | FIXED | Duplicate market-sale notice crash fixed by `uniqueNoticeId` (v1 F4). |
| F-06 | High | still-open | No `sign_specialty_contract`; paperwork rows have no filing tool or state (v1 F6). |
| F-07 | High | still-open | Cleanout/off-type/refuge/isolation/audit gates are caller data or dead helpers; no fine (v1 F5). |
| F-08 | High | still-open (NEW) | `specialty_sale` lever gated on `VAL-LOT-`; real grain lots never expose it. |
| F-09 | High | still-open | No barley N/MRTN planning tool; germination hardcoded 96 (v1 F7). |
| F-10 | High | still-open | No profitable fixed-seed contract year; no contract driver or profitability floor (v1 F9). |
| F-11 | High | FIXED | Harvest quality/grade reaches sale cash via `settledLotPriceCents` (v1 F8 / stage4 F3). |
| F-12 | Medium | FIXED | Contract delivery/payment deadlines now in observation (v1 F8/F10). |
| F-13 | Medium | FIXED | Specialty profit lever added to `PROFIT_OPPORTUNITIES` (v1 stage1 F1); see F-08 for gating bug. |
| F-14 | Medium | still-open | Delivery-window misses never touch specialty slot reservations (v1 F11). |
| F-15 | Medium | still-open | Saved seed defaults to `traitLicensed: undefined`, not `false` (v1 F12). |
| F-16 | Medium | still-open | Specialty rejections carry no `enablingTool`/spec hints (v1 F8/F10). |
| F-17 | Medium | still-open | No approved-SKU check on IP acres (v1 stage3 F4). |
| F-18 | Medium | FIXED | Refuge args accepted by fallback schemas; `seedOrderRefugeCheck` uses `refugeComplianceMet` (v1 stage3 F5). |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — contract terms, `get_profit_levers`, seed/refuge info, crop guide, deadlines.
- [stage-2-contracting.md](stage-2-contracting.md) — `sign_marketing_contract`, specialty offers, premium terms, tolerance/slot, contractor rate.
- [stage-3-seed-and-refuge.md](stage-3-seed-and-refuge.md) — `order_input` refuge attestation, SKU/licence, `pendingInputs`, stewardship audit.
- [stage-4-production.md](stage-4-production.md) — planting, N→protein, spray label/REI, `manage_sprayer` cleanout/changeover.
- [stage-5-harvest-and-identity.md](stage-5-harvest-and-identity.md) — `harvest_field`, `maltingBarleyQuality`, cleanout/off-type/refuge/audit gates.
- [stage-6-settlement.md](stage-6-settlement.md) — IP/malting/elevator settlement, failed-lot discount, delivery-window penalties.
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed 365-day economics and contract-grain driver gap.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, and per-v1-finding status.

## Severity legend

- **Critical** — crashes a run or makes a documented core contract action economically meaningless / unpayable.
- **High** — blocks or badly misleads a competent agent trying to run a profitable contract farm.
- **Medium** — degraded information, recovery, or comparability; a workaround may exist.
- **FIXED** — v1 finding re-derived against current code and verified as resolved (probe and/or source cited).
