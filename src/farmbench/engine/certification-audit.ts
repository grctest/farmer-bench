/** Audit-outcome and suspension-notice bookkeeping shared by certification paths. */
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Certifications]]
/** Records one audit outcome on an application without changing its status. */
export function withCertificationAuditOutcome(
  state: FarmState,
  applicationId: string,
  yearIndex: number,
  passed: boolean,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      certifications: {
        applications: (
          state.extendedSystems?.certifications?.applications ?? []
        ).map((application) =>
          application.id === applicationId
            ? {
                ...application,
                lastAuditYearIndex: yearIndex,
                lastAuditPassed: passed,
              }
            : application,
        ),
      },
    },
  };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Finance, certification and program authority]]
/**
 * Appends one suspension notice per caught certification claim so an audit
 * failure surfaces on the notice stream and names the reinstatement tool.
 */
export function withCertificationSuspendedNotices(
  state: FarmState,
  applicationIds: readonly string[],
  clock: SimClock,
): FarmState {
  if (applicationIds.length === 0) return state;
  const notices = [...state.notices];
  for (const applicationId of applicationIds) {
    notices.push({
      id: uniqueNoticeId('NOTICE-CERT-SUSPENDED', notices),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'CERTIFICATION_SUSPENDED',
      message: `Certification ${applicationId} was suspended by a failed audit and fined; reinstate it with reinstate_certification`,
      enablingTool: 'reinstate_certification',
    });
  }
  return { ...state, notices };
}
