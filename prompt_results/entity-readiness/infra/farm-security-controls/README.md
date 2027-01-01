# Farm security controls — entity readiness audit

Static audit report for `prompts/plan-prompt/infra-10-farm-security-controls.md`, re-derived from current source on 2026-12-29, then implemented and re-verified on 2027-01-01.

## Verdict

**Fully functional (implemented and verified on 2027-01-01)**

Every finding raised by the 2026-12-29 audit (`F-S1` … `F-S9`) is now implemented in source and covered by a passing targeted test or fixed-seed dispatcher probe — no finding is left open, partial, or deferred. See `findings-and-fixes.md#Implementation status (2027-01-01)` for the per-finding files, tests and intentional behaviour changes.

- **Technical support:** `SECURITY_CONTROLS` is the single control catalog, the five-tool family is registered with explicit `required`/enum schemas, `installSecurityControl` prunes expired records and posts a price, `theftDeterrenceBreakdown` is the single site-scoped deterrence authority (camera, capped additive controls, patrol recency, open-alarm uplift, perimeter exposure) and `theftNight` settles the loss with it, raises an alarm at the theft site and posts once into `losses`/`cash`/`accounts_payable`. Controls are now priced so a single control's expected annual saving beats its cost, and the theft event fires only in years whose seeded occurrence draw passes the catalog `annual_probability` of 0.05.
- **Economic result:** Viable inside the 365-day horizon. With `THEFT_EXPOSURE_CENTS = 2,000,000` (2,000,000c × 0.5 severity magnitude × 0.05 annual probability = 50,000c expected annual loss) the cheapest control (lock, 4,000c, 0.12 coverage) saves 6,000c/yr — payback 0.67 yr (`get_security_status` reports `paybackYears: 0.7`). The full one-site basket still leaves a positive loss and never zeroes it.
- **Runtime:** Re-probed with a fixed-seed `security-audit` dispatcher probe (see `verification.md`): `get_security_status` → install lock → factor 0.88, avoided 6,000c, payback 0.7 yr, duplicate rejected, missing `controlId` rejected at the boundary, snake-case alias accepted.

### Original audit verdict (2026-12-29, retained as evidence)

**Partially functional**

- **Technical support:** Live end to end by source trace — `SECURITY_CONTROLS` is the single control catalog, the five-tool family is registered, `installSecurityControl` writes bounded records and posts a cost, and `theftNight` calls `theftDeterrenceFactor`, so controls change a realised cash loss and an accrued payable rather than a notice. However: expired controls stay permanently in the retained list and block repurchase (`F-S4`), distinct controls stack across sites down to the 0.05 floor (`F-S5`), the published `get_security_status` schema omits `site_id` (`F-S6`), and alarms never change the theft path (`F-S7`).
- **Economic result:** Not viable in a 365-day horizon (`F-S2`). With the theft base loss at 2,500c and the cheapest control at 45,000c, no single control or patrol recovers its cost, and the full 605,000c control basket still leaves an annual loss above 950c. The theft event also ignores the catalog `annual_probability` of 0.05 and fires once every year (`F-S3`).
- **Runtime:** Not re-probed (no fixed-seed dispatcher probe was run; operator authorization was not supplied).

## Fixed audit scenario

| Field | Value |
|---|---|
| Seed | `security-audit` |
| Ruleset | `standard` difficulty (shock frequency multiplier 1) |
| Opening scenario | `buildStartingState` (year 0, day 1, 10,000,000c cash) |
| Horizon | 365 days / 1,460 ticks (4 phases per day) |
| Seeded theft day (year 0) | day 218 (source-derived from `uniform(seed, 'events', 0, 'theft-day', 0)`) |

## Evidence classes

- **source-verified** — read and traced in current `src/` or `lat.md/`.
- **committed-artifact** — committed test or doc artifact; not proof of today's runtime.
- **runtime-probed** — not used in this pass.
- **historical** — carried finding ID / note from a prior report.

## Stage verdicts

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Catalog identity | Fully functional (source) | [01-catalog-identity.md](01-catalog-identity.md) |
| 2 | Install | Partially functional | [02-install.md](02-install.md) |
| 3 | Patrol and alarm | Partially functional | [03-patrol-alarm.md](03-patrol-alarm.md) |
| 4 | Deterrence | Partially functional | [04-deterrence.md](04-deterrence.md) |
| 5 | Settlement | Partially functional | [05-settlement.md](05-settlement.md) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-catalog-identity.md](01-catalog-identity.md)
- [02-install.md](02-install.md)
- [03-patrol-alarm.md](03-patrol-alarm.md)
- [04-deterrence.md](04-deterrence.md)
- [05-settlement.md](05-settlement.md)

## Method

- Every claim is `source-verified` unless explicitly labelled `historical` or `committed-artifact`.
- The only arithmetic performed outside a text read is the seeded theft-day derivation: `1 + floor(uniform('security-audit','events',0,'theft-day',0) * 365) = 218`, using `src/farmbench/core/rng.ts#uniform`.
- No source, test, catalog, config or `lat.md/` file was modified.
