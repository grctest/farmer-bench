# Gate 5 — Persistent

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Persisted state | `woolLastShearYearIndex` (blocks a second clip in the year, animal-enterprises.ts:281-283); paddock `parasiteLoad/forageKgHa/restDays`; copper dose stamps; quarantine/withdrawal; shear-year history. |
| Year boundary | annual shear gate is keyed on `clock.yearIndex` (:281), so an unshorn year carries a `WOOL-<year>-<herd>` gap; no reset observed. Full rollover **not re-probed**. |
| Wool lot | stamped once at shear (`grade`, `valueCents`, :304-313); the lot is not re-graded later. |
| Disease/debt | `mortalityDebt`, disease and quarantine persisted (per `lat.md/livestock.md:19`). **committed-artifact** |
| Evidence class | **source-verified** for shear gate; **not verified** for full rollover. |
