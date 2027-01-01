# Stage 4 — Downstream reads

> **Pre-remediation audit snapshot (2026-12-29).** Current status: all open findings are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The evidence below is preserved as the original audit.

Question: do procedure records and scores feed welfare, health, sale gates or
observations — and which consumers are live versus published helpers?

## Evidence matrix

| Consumer | Live? | Evidence class | Trace |
|---|---|---|---|
| Welfare score | yes | `source-verified` | `husbandryProcedureScore` → `procedureScore` → `procedurePoints` in `herdWelfare`; `procedureScore` flows into `get_welfare_report` and `get_observation.welfare.components.procedure` |
| Observation | yes | `source-verified` | `buildObservation` publishes the `procedure` array and `procedureSaleMultiplier` |
| Live-head sale (`manage_livestock action=sell`) | yes | `source-verified` | `sellLivestock` multiplies `procedureSaleMultiplier` via `procedureAdjustedSaleCents` (line 2847) |
| `cullQuoteForHerd` (quote and beef/dairy processing) | yes | `source-verified` | `cullQuoteForHerd` applies `procedureAdjustedSaleCents` (line 2660); `send_to_processing` uses its `priceCentsPerHead` for beef/dairy |
| `cull_livestock` (economic cull) | **no** | `source-verified` | `defaultCullPriceCentsPerHead` + transport welfare; no procedure multiplier (RP-05) |
| `manage_livestock action=auction` | **no** | `source-verified` | `auctionBookValueCentsPerHead` has condition/genetics but no procedure multiplier (RP-05) |
| `send_to_processing` layer/sheep | **no** | `source-verified` | `priceFor('spent-hens')` / `gradeMultiplier(sheepGrade)`; no procedure multiplier (RP-05) |
| `livestockSaleGate.procedureMultiplier` field | computed, unread | `source-verified` | Built at `livestock-sale-gate.ts` line 517; no caller reads the field (RP-05) |
| Health (`healthPct`) | yes | `source-verified` | `applyRoutineProcedure` mutates `healthPct` |
| NAV | indirect | `source-verified` | healthy herd ratio (`livestockNavValueCents`) / `noOpeningHerdNavCents` health factor read `healthPct` |
| Certification evidence | yes | `source-verified` | `certificationEvidenceCorroborated` (`certifications.ts`) accepts a dated procedure record as herd-work evidence |

## Trace

- Welfare: `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts`, line
  93) computes `procedureScore = husbandryProcedureScore(herd.procedures,
  clock.day)`, turns it into `procedurePoints = round((score - 0.5) * 6)`, and
  adds it to `rawScore`. With no records, `score = 0.5` → 0 points; ten clean
  records cap `score` at 1.0 → +3 points; a complication removes 0.12.
- Sale multiplier: `procedureSaleMultiplier` (line 231) returns
  `round((0.97 + score * 0.06) * 1000) / 1000` — i.e. 1.0 with no history, up to
  1.03 with a cap-clean history, and below 1.0 on complication.
  `procedureAdjustedSaleCents` (`src/farmbench/engine/livestock-sale-gate.ts`,
  line 156) applies it and refuses non-finite/negative inputs.
- The two live consumers are:
  - `sellLivestock` in `src/farmbench/tools/livestock/registry-livestock.ts`
    (line 2847) — applies the procedure multiplier **and** the welfare
    multiplier;
  - `cullQuoteForHerd` (line 2660) — used by the `sell` quote and by
    `send_to_processing` for beef/dairy at
    `src/farmbench/tools/registry/markets.ts` line 2202.
- The remaining outlets (`cull_livestock` at
  `src/farmbench/tools/registry/animal-care.ts`, `auction` at
  `src/farmbench/tools/livestock/registry-livestock-depth.ts`, and the
  spent-hen/lamb branch of `send_to_processing`) price without the procedure
  multiplier (RP-05). The gravity of that gap: a complication docks the
  live-sale price but leaves the cull/auction price unchanged, and a clean
  history earns nothing at those outlets.
- Observations: the `procedure` array (`observe.ts` lines 746-767) publishes
  `procedureScore`, `procedureSaleMultiplier`, `cleanProcedures`,
  `complicatedProcedures`, `missedTasks`; no procedure alert exists.
- Health and NAV: `applyRoutineProcedure` changes `healthPct`; `livestockNavValueCents`
  (`src/farmbench/engine/zone-observability.ts`) reads `healthPct` (via
  `healthRatio`) at the next NAV read; `scoreFarmRun` consumes the livestock
  NAV seam.
- Evidence: `source-verified`.

## Outcome

**Effective — partial.** The record is not write-only: it drives welfare,
observation, health and two sale prices. It does not reach three live sale
outlets, and the sale-gate's own `procedureMultiplier` field has no reader.

