# Stage 3 — Certification and training (v4)

**Fixed (CD-4).** `attemptCertification` charges the seeded exam, grants a real safety certificate on a pass, and raises skill; RNG is now worker- and attempt-addressed with `CERT_RETRY_COOLDOWN_DAYS = 7` and a failure payload containing `costCents`, `attempts` and `nextAttemptDay` (`engine/workforce.ts:49,428-488`; `tests/unit/engine/v3-crossfile-impl2.test.ts:86-124`). Same-day retries are no longer a deterministic $60 loss. No residual v4 finding in this stage. Source-verified, runtime not re-probed.
