# Stage 3 — Enrollment (conservation easement)

Verdict: **Partially functional** [source-verified].

- `enrollLandEnterprise` binds one field to one enterprise with a high-water id `LAND-<kind>-<year>-<seq>`, caps total enrollments, refuses a second active enrollment on the same field, and refuses a restricting enterprise when `enterpriseUse` is already set.
- **Gap CE-04 (Medium)**: there is no check for a standing crop (`field.cropStand`); a field with a growing crop can be enrolled, removing its acres from cropping while the stand remains.
- Once terminated, the enrollment is removed and the same field can enroll again in the same year (feeds CE-01).
- Trace: `land-enterprises.ts#enrollLandEnterprise`.
