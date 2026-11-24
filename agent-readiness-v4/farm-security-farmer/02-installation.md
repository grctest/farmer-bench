# Stage 2 — Installation (v4)

**Works now.** `install_security_control` (`src/farmbench/tools/registry/farm-security.ts:20-47`) resolves the control against `SECURITY_CONTROLS` and calls `installSecurityControl` (`src/farmbench/engine/farm-security.ts:145-201`), which posts a real balanced `repairs`/`cash` line via `paySecurity` (`:113-131`), bounds the count (`MAX_SECURITY_CONTROLS = 12`), and uses `uniqueNoticeId` for the control id (`:163`).

**Fixed since v3 (FS-04 partial).** `isValidSecuritySite` now rejects an unknown `siteId` with `UNKNOWN_SITE` (`farm-security.ts:70,153`) — the probe's "NO-SUCH-SITE succeeds" case is closed. Control ids are run-unique, so repeat installs no longer collide.

**Residual.** Deterrence remains farm-wide (`theftDeterrenceFactor(state)`, `:345`); buying a control at site A still protects site B. Source-verified, runtime not re-probed.

**Fix.** Add site-filtered deterrence/per-site exposure or document whole-farm scope; see `findings-and-fixes.md#FS-04`.
