# The malting barley settlement farmer — agentic readiness audit (v2, re-run)

Audited under one narrow lens: protein, moisture and germination specs decide contract versus feed price. The agent manages nitrogen/timing, reads the resulting quality, claims a malting contract in spec and accepts the feed fallback out of spec, verifying the premium/discount in posted cash. Other grains and generic corn contracts are out of scope.

## Grounding and evidence labels

- Non-test `lat.md/*.md` only (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`; focus on `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/catalog-domains.md`.
- **source-verified** = definition + live-caller chain opened in current `src/`; **runtime-probed** = observed `--seed 1` `farmbench play` result (bun 1.4.5); **committed-artifact** = `scripted-year-baseline.json` / `scripted.ts`. No live model provider; no files outside this folder modified.

## Verdict

**Ready with gaps.** Spec-driven pricing is live: quality is computed at harvest, persisted, read at sale, and the in-spec premium / out-of-spec discount are posted through two live callers while caller prices are ignored. Three gaps remain: observation shows 0 premium for grade-only malting lots, no committed in-spec-vs-feed cash-delta scenario, and the premium/discount constants live in one module but are applied at two sites.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Quality/terms readable; malting premium shows 0 in opportunity slice. |
| 2. Quality | [stage-2-quality.md](stage-2-quality.md) | `maltingBarleyQuality` uses real crop state at harvest. |
| 3. Premium constants | [stage-3-premium-constants.md](stage-3-premium-constants.md) | 150c premium / 40c discount consumed by payments. |
| 4. Settlement | [stage-4-settlement.md](stage-4-settlement.md) | In-spec contract vs feed price posted by live callers. |
| 5. Claim status | [stage-5-claim-status.md](stage-5-claim-status.md) | Gate reason readable and enforced. |
| 6. Rotation memory | [stage-6-rotation-memory.md](stage-6-rotation-memory.md) | Nitrogen/timing persist in observable quality state. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Caller prices ignored; runtime partially probed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No in-spec/feed cash-delta artifact. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 3 open + 3 resolved/notes. |

## Cross-cutting facts (source-verified)

- Quality chain: `maltingBarleyQuality` (`engine/crop-quality.ts:1561`) → `crop-completion.ts:1816` at harvest → persisted harvest report read by `markets-specialty.ts:1423-1468`.
- Price chain: `maltingContractClaimStatus` (`specialty-contracts.ts:423`) → `markets-specialty.ts:1454`; `MALTING_PREMIUM_CENTS_PER_BU`/`MALTING_FEED_DISCOUNT_CENTS_PER_BU` (`market-sale-paths.ts:293-294`) → `markets-specialty.ts:1526-1528` and `logistics.ts:1692-1695`.
- Settlement helper: `maltingBarleySettlementCents` (`specialty-contracts.ts:479`) → `markets-specialty.ts:1541`, `logistics.ts:1690`.
- Registry: `specialtyMarketToolEntries` (`markets-specialty.ts:396`) at `tools/registry.ts:163`.
