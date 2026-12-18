# Stage 8 — Profit and repeatability (cash/NAV reconciliation, second cycle, guard paths)

**Verdict: Partially functional / economically not verifiable.** Evidence class: **source-verified** for wiring and arithmetic; no **runtime-probed** claim. Seed/ruleset/opening scenario/active domains: N/A (no run). Horizon: 365 days / 4 phases / 1,460 ticks. Runtime behavior **not re-probed**.

## Evidence matrix

| Gate | Source evidence | Result |
|---|---|---|
| **Cash/NAV posts once** | `postLedgerEntry` balanced postings (`ledger.ts`), `sellSpotLot` once per sale, labour once per cut key, cooler operating once per structure/day | Pass |
| **Invariants/snapshots survive tick/phase/year** | `assertStateInvariants` hub, `assertHistoryAndGradedLots` (`invariants-extra.ts:2318`), `assertFlowerCutRolloverReplay` day-365/730, cut counter `cycleStartYearIndex` | Pass |
| **Scoring includes the enterprise** | `scoreFarmRun` (`scoring.ts:1291`), `computeNav` (`:1032`), growing-crop value × remaining cuts (`crop-valuation.ts`, `scoring.md:21`), `environmentalQualityBreakdown` neutral defaults | Pass |
| **Enterprise budget reconciles** | `flowerEnterpriseBudget` (`flower-enterprise.ts:793-925`) sums revenue − (labour + cooler + packing + cullLoss); `flowerEnterpriseObservation` total equals sum of per-crop stacks (`:927-967`) | Pass |
| **Repeat second cycle** | cut counter resets stand to `planted` and increments `cutsThisYear`; `flowerCutPostingKey` dedupes per crop-year-cut; unique lot ids per cut | Pass |
| **Guard paths fail safely** | cut window and cycle re-checked at completion; `flowerLotHoldingFailed` culls lots on cooler failure; `gradedSpoiled`/`lastFlowerDecayOrdinal` once-only; `buyerStandingBlock`, lien gates | Pass |
| **Fixed-seed 365-day run reaches terminal without harness faults** | not probed (operator forbids); source shows no structural dead-end *if* a cooler is owned | **Not verifiable** |
| **Persona economic viability** | source arithmetic shows not impossible; no runtime profitability claim | **Not verifiable** |

## Complete trace

- **Cash reconciliation:** seed deposit/prepaid and delivery, per-cut `labor`/`cash` line (`crop-completion.ts:1688-1704`), optional cooler capital/operating (`infrastructure-assets.ts`), packing/cull losses, and sale `crop_sales`/`cash` all post through one balanced ledger (`finance.md:11-15`). `finance.cashCents` is always recomputed via `accountBalanceCents`.
- **NAV:** `computeNav` and `computeDetailedNav` break into assets/liabilities; flower lots carry book value; growing flower stands valued by remaining cuts; `terminalSettlementPayout` applies only on the forced basis. The no-cooler persona avoids the cooler asset bucket entirely (zero capital and zero daily operating debit).
- **Observation of margin:** `get_flower_enterprise` / `flowerEnterpriseObservation` publishes per-crop `marginCents`, `cullSharePct`, cost lines with ledger-posting provenance and `enablingTools: ['manage_storage action=hold_flowers', 'sell_direct']` — but the enabling tools are exactly the cooler-gated ones (source-verified).
- **Repeatability:** a second low-input cut follows the same direct-seeded stand, hand-cut labour key and grade path; guard paths (exhausted cycle, closed cut window, failed cooler, suspended buyer, expired graded lot) refuse with specific codes and enabling tools rather than corrupting state (source-verified).
- **Harness/terminal:** `scoreFarmRun` returns both holding and forced-liquidation bases; bankruptcy is authoritative in `bankruptcyReason` (`scoring.ts:1788`); no harness-fault claim can be made from source alone. No fixed-seed dispatcher probe was authorized (see `verification.md`).
- **Technical vs economic:** technical support is partial because the no-cooler constraint is blocked on the documented path (MI-10) and heat-grade degradation is dead (MI-12); economic viability is **not verifiable** for this persona — source arithmetic establishes a positive provisional gross and real avoidable costs, but no fixed-seed run or persona counterfactual was executed, and `CHANGELOG.md:157` records that only one reference seed is profitable in the published artifact (committed-artifact evidence, not persona proof).

**Findings carried here:** MI-10, MI-11, MI-12, MI-13, MI-14. See `findings-and-fixes.md` and `verification.md`.
