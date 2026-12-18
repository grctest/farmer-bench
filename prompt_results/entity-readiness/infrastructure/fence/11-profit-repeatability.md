# Stage 11 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (no fixed-seed 365-day dispatcher run was executed; technical support and economic viability are reported separately).

**Entity:** one `fence`. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` (canonical, empty seed) / 365 days = 1,460 ticks. Source-only; no runtime probe.

## Technical support (source-verified)

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — registration, inspection, repair and status tools are one each, provider-visible | source-verified | `infrastructureToolEntries`, `registry.ts` |
| Reachable | PASS — no hidden prerequisites; cash/domain gates explicit | source-verified | `infrastructure.ts:142–255` |
| Executed | PASS — synchronous handlers and a Night pass in the canonical tick | source-verified | `scheduler/index.ts:2307`, `automation.ts:556` |
| Effective | PARTIAL — theft, NAV, pasture and notice paths are live; general field derate dead | source-verified | stages 6, 9 |
| Observable / recoverable | PARTIAL — status tool complete; ambient watch thinner; re-failure notice gap | source-verified | stages 3, 8 |
| Settled / durable | PASS — single capital posting, single repair posting, once-keyed theft, reconciled NAV | source-verified | `ledger.ts`, `scoring.ts` |
| Repeatable | PASS technically — id/duplicate guards, once-per-year stamps, bounded arrays | source-verified | `addInfrastructureAsset`, `assertInfrastructureState` |

## Economic viability (not established)

The published basis for one fence is **source-verified / committed-artifact**:
- Registration: `infrastructureRegistrationCostCents('fence') = 100_000c` (`infrastructure-service.ts:69–78`), plus no caller-set price.
- Repair: derived `max(1, round(0.15 × 100_000)) = 15_000c` (`infrastructure.ts:227`); cash-repair posts once (`infrastructure-assets.ts:1028–1047`).
- Construct repair: no second cash charge; cost is paid through the work order's own labour/machine settlement (`registry-work-orders.ts:843–895`).
- Failure consequence: theft loss multiplier ×1.14 while failed (conditional on baseline deterrence < 1, stage 6 note), plus NAV write-down of 15,000c while `failed` (`scoring-nav-helpers.ts:32`).

A real reconciliation — inspection/repair/construct cost versus field access, storage protection, housing and theft loss *prevented* — requires a seeded 365-day run with and without the fence. **No such run was performed**, so neither generic reference profitability nor the chosen seed establishes entity profitability. The 140-day clock is source-arithmetic only (`infrastructureOverdueDays`, `infrastructure-service.ts:87–99`); it is not evidence that a draw succeeded.

## Year-boundary and repeatability (source-derived)

- `infrastructureOverdueDays` rolls overdue across years via `(yearIndex − origin)×365 + day − dueDay`; a never-inspected fence is overdue from `registeredYearIndex` (`infrastructure-service.ts:87–99`). **source-verified**.
- Per-year re-inspection is enforced by the Night skip `lastInspectedYearIndex === clock.yearIndex` (`infrastructure-assets.ts:3183`); due/failure stamps are once-per-year and cleared by repair (`:295–312`). **source-verified**.
- `assertInfrastructureState` bounds the inventory and dates and is invoked by `assertStateInvariants` (`invariants.ts:233`), so a second year's state is checked at the night close. **source-verified**.
- No fixed-seed second-year continuation was executed; persistence is inferred from immutable state writes plus the invariant gate only. **not re-probed**.

## Evidence matrix summary

| Class | Used for |
|---|---|
| source-verified | tool surface, handlers, engine formulas, Night wiring, invariants, NAV pricer, notices |
| committed-artifact | 100,000c registration basis, 140-day due day, 10-point construct gain, 15-point failure loss, 40/15% damage caps, 0.25 spoilage step |
| runtime-probed | nothing — no dispatcher path was re-probed |
| historical | prior pack IDs cited only in the resolved-since-prior-audit cross-check (see findings-and-fixes.md) |

**Finding links:** none owned by this stage; the open findings are tracked in [findings-and-fixes.md](findings-and-fixes.md).
