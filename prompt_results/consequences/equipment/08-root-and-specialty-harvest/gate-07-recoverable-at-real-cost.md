# Gate 7 — Recoverable at real cost

Verdict: **Pass (partial)**.

| Recovery | Reachable | Cost | Symbol | Evidence |
|---|---|---|---|---|
| Protect clamp | yes | 1,200¢ once | `protectClampPaid` (`tools/registry/storage.ts:159`) | source-verified |
| Configure cellar | yes | no cash | `configure_root_store` (`:2604`) | source-verified |
| Build root store | yes (auto/`build_root_storage`) | catalog quote | `findOrCreateRootStructure` (`:259`), `rootStoreBuildQuoteCents` (`engine/storage-logistics.ts:173`) | source-verified |
| Repair machine | yes | repair quote | `repair_machine` (`tools/registry/machinery-repair.ts:47`) | source-verified |

Specialist 35/42-day parts lead and custom-hire recovery were not traced (not re-probed).
