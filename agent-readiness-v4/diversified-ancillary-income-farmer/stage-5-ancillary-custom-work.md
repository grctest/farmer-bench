# Stage 5 — Ancillary and custom work

**Current state: works.**

All four ancillary helpers are imported and wired in `src/farmbench/tools/registry/finance.ts:4-12,1911-2006`; `post_custom_offer` writes `custom_offer:`/`custom_work_licence` applications (`:1756-1808`). `record_ancillary_income` enforces cumulative phase caps, owner-hour conflicts and a dominance guard, posts real cash even when capped/loss-making, and always returns `OK` with `cappedCents` (`:1934-2168`) — DA-3/DA-5 FIXED. The stale `@intentional-unwired` marker at the top of `src/farmbench/engine/ancillary-income.ts` is gone (NEW-2 FIXED). Source-verified, runtime not re-probed.
