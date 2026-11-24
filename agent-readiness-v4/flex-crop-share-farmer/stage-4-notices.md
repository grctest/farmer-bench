# Stage 4 — Notices (v4)

**Fixed since v3 (F6).** A no-notice renewal no longer pushes the notice/renewal day to 550 (outside the season). `renewLeasesOnNoticeDay` now sets `noticeDay`/`renewalDay` to `LEASE_NOTICE_DAY` (185) and advances `noticeYearIndex/renewalYearIndex` by one year (`src/farmbench/engine/lease-engine.ts:1104-1114`). Timely notice still terminates at day 185 (`:1123-1130`), and `leaseRenewalTerms`/`leaseRenewsAutomatically` (`:496-525`) drive the recomputed rent. F8: the seeded lease has a `parcelId` so it now participates in renewal (`scenario.ts:336`, `lease-engine.ts:1115-1121`).

**Still-open (F10).** The published `lease_notice`/`lease_renewal` deadlines still carry no enabling tool (`src/farmbench/engine/observe-alerts.ts:413,420`). Source-verified, runtime not re-probed.

**Fix.** Add `give_lease_notice`/`get_lease_status` as enabling tools; see `findings-and-fixes.md#F10`.
