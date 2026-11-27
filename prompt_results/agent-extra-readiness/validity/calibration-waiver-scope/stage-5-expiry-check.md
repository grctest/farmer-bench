# Stage 5 — Expiry check

**Verdict: PASS.** An expired review no longer keeps a band green.

**Doc intent.** Prompt: "does an expired review stop keeping a band green?" Doc: waivers "expire" (`lat.md/validity.md#Calibration and performance`).

**Source-verified.** `deviationReviewFor` (`src/farmbench/validity/calibration.ts:1514-1516`) skips a review when `review.expiresOn !== undefined && review.expiresOn < asOf`. `calibrationAcceptanceGate` passes `asOf` through (`:1336`, `:1359`) and blocks a documented deviation when the lookup returns null (`:1358-1361`). `CALIBRATION_REVIEW_AS_OF = '2026-11-14'` (`:1485`) is the default; real reviews expire `2027-12-31` (e.g. `:1417`). Caveat: the release path does not pass a later as-of date (F-04-03).

**Runtime-probed.** `probe.expired`: review with `expiresOn:'2020-01-01'`, asOf `2026-11-27` → `deviationReviewFor` returned `null` and gate status `'blocked'`. The real (unexpired) review returned `'accept'`/`'documented'`.

**Agent impact.** Expiry enforcement is real; scope enforcement is not (stage 4).

**Fix.** Thread the actual release date through the gate (F-04-03).
