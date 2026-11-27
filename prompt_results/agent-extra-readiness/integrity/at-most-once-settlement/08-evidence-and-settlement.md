# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed year show each ecosystem credit credited once, or can the two paths double-credit?

## Evidence

- **Runtime-probed:** synthetic-verified-record dual-path probes in both orders counted one credit each; no duplicate `credits settled` posting appeared. This is a focused dual-path probe, **not** a full 365-day replay with a naturally verified record; the "whole year" claim is source-inferred from the guards plus this probe.
- **Source-verified:** `lat.md/marketing-channels.md#Ecosystem markets` one-time promise is implemented via three duplicated marker checks; `ecosystemCreditsNavCents:391-400` also excludes settled records from NAV.

## Verdict

**At-most-once holds; maintainability/observability gaps remain.** Findings F1–F3 in [findings-and-fixes.md](findings-and-fixes.md).
