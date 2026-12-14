/**
 * Read-only disaster recovery ledger and response recap.
 *
 * Purpose: one shared projection of the aid ceiling, prior recovery and
 * response evidence the engine already computes, so the Disaster desk never
 * re-derives a cap, a remaining room or a grade on the client.
 * Owner: engine observation. Sync: every cents value comes from
 * `disaster-aid.ts` or a persisted recovery key; the desk adds no estimate.
 */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import {
  aidFilingFor,
  aidRequiredDocuments,
  DISASTER_AID_KINDS,
  DISASTER_AID_NOTICE_DAYS,
  type DisasterAidKind,
  disasterAidPoolRemaining,
  disasterAidStatus,
  disasterRecoveryCapCents,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
  FORAGE_DISASTER_EVENTS,
  farmAcreageForAid,
  insuredRecoveryCentsForEvent,
  REQUIRED_AID_DOCUMENTS,
} from './disaster-aid.ts';
import {
  INCIDENT_PLAYBOOKS,
  incidentContainmentRate,
} from './emergency-response.ts';
import type { FarmState } from './state/types.ts';

/** One recovery source and the cents it has actually posted. */
export interface DisasterRecoverySourceView {
  readonly source: 'aid' | 'insurance';
  readonly postedCents: number;
  readonly enablingTool: string;
}

/** The shared per-event ceiling with what has posted against it. */
export interface DisasterRecoveryLedgerView {
  readonly ceilingCents: number;
  readonly postedCents: number;
  /** Engine-computed room left under the ceiling, never a UI subtraction. */
  readonly remainingCents: number;
  readonly sources: readonly DisasterRecoverySourceView[];
}

/** One active disaster event with its filing, notice clock and ledger. */
export interface DisasterEventView {
  readonly eventId: string;
  readonly name: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly startDay: number;
  readonly daysActive: number;
  readonly daysRemaining: number;
  readonly affectedSystems: readonly string[];
  readonly compoundFactor?: number;
  readonly campaignId?: string;
  readonly filed: boolean;
  readonly acres?: number;
  readonly documents?: readonly string[];
  readonly missingDocuments: readonly string[];
  readonly claimed: boolean;
  readonly daysToNoticeDeadline?: number;
  readonly recovery?: DisasterRecoveryLedgerView;
}

/** Per-kind aid fund and the acre cap the engine applies to a filing. */
export interface DisasterAidKindView {
  readonly kind: DisasterAidKind;
  readonly poolRemainingCents: number;
  readonly maxAcres: number;
  readonly requiredDocuments: readonly string[];
  readonly filedEvents: number;
  readonly enablingTool: string;
}

/** One open incident as the response recap reads it. */
export interface DisasterResponseIncidentView {
  readonly id: string;
  readonly kind: string;
  readonly status: string;
  readonly openedDay: number;
  readonly deadlineDay: number;
  readonly responseScore?: number;
  readonly actionsTaken: readonly string[];
  readonly remainingActions: readonly string[];
  readonly crewCostCents: number;
  readonly lossPerDayCents: number;
}

/** Advisory response evidence; the engine publishes a score, not a grade. */
export interface DisasterResponseView {
  readonly advisory: true;
  readonly gradePublished: false;
  readonly containmentRatePct: number;
  readonly incidents: readonly DisasterResponseIncidentView[];
  readonly enablingTool: 'respond_to_incident';
}

/** A value the Disaster desk would show but the engine does not publish. */
export interface DisasterUnpublishedView {
  readonly field: string;
  readonly reason: string;
}

/** The whole Disaster desk payload, projected once in the engine. */
export interface DisasterRecoveryView {
  readonly events: readonly DisasterEventView[];
  readonly aid: readonly DisasterAidKindView[];
  readonly response: DisasterResponseView;
  readonly unpublished: readonly DisasterUnpublishedView[];
  readonly enablingTool: 'get_disaster_aid_status';
}

function validCents(value: number | undefined): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}

function postedAidCents(
  state: FarmState,
  eventId: string,
  yearIndex: number,
): number {
  return validCents(
    state.programsState?.funds[
      disasterRecoveryKey(eventId, undefined, yearIndex)
    ],
  );
}

/**
 * Every active forage or campaign disaster with the filed acres, the shared
 * ceiling and the cents posted by aid and insurance separately. The ledger is
 * farm-scoped exactly like `disasterAidStatus`; field-scoped keys are named in
 * the unpublished list rather than silently added or dropped.
 */
export function disasterRecoveryView(state: FarmState): DisasterRecoveryView {
  const { clock } = state;
  const yearIndex = clock.yearIndex;
  const applications = state.programsState?.applications ?? [];
  const events = state.events
    .filter((event) => {
      const campaignId = (event as { campaignId?: string }).campaignId;
      const relevant =
        (FORAGE_DISASTER_EVENTS as readonly string[]).includes(event.eventId) ||
        campaignId !== undefined;
      return (
        relevant &&
        event.yearIndex === yearIndex &&
        event.startTick <= clock.ticks &&
        event.expiresAtTick > clock.ticks
      );
    })
    .slice(0, 24)
    .map((event): DisasterEventView => {
      const filing = aidFilingFor(state, event.eventId, yearIndex);
      const documents = filing?.documents;
      const missingDocuments = REQUIRED_AID_DOCUMENTS.filter(
        (documentId) => !(documents ?? []).includes(documentId),
      );
      const encodedEvent = encodeURIComponent(event.eventId);
      const claimed = applications.some(
        (application) =>
          application.startsWith('disaster_aid:') &&
          application.includes(`:${encodedEvent}:`),
      );
      const compoundFactor = (event as { compoundFactor?: number })
        .compoundFactor;
      const campaignId = (event as { campaignId?: string }).campaignId;
      let recovery: DisasterRecoveryLedgerView | undefined;
      if (filing !== undefined) {
        const ceilingCents = disasterRecoveryCapCents(filing.acres);
        const postedCents = disasterRecoveryPaidCents(
          state,
          event.eventId,
          undefined,
          yearIndex,
        );
        const aidCents = postedAidCents(state, event.eventId, yearIndex);
        const insuranceCents = insuredRecoveryCentsForEvent(
          state,
          event.eventId,
          undefined,
          yearIndex,
        );
        recovery = {
          ceilingCents,
          postedCents,
          remainingCents: Math.max(0, ceilingCents - postedCents),
          sources: [
            {
              source: 'aid',
              postedCents: aidCents,
              enablingTool: 'claim_disaster_aid',
            },
            {
              source: 'insurance',
              postedCents: insuranceCents,
              enablingTool: 'file_insurance_claim',
            },
          ],
        };
      }
      return {
        eventId: event.eventId,
        name: event.name,
        severity: event.severity,
        startDay: event.day,
        daysActive: Math.max(1, clock.day - event.day + 1),
        daysRemaining: Math.max(
          0,
          Math.ceil((event.expiresAtTick - clock.ticks) / PHASES_PER_DAY),
        ),
        affectedSystems: [...event.affectedSystems],
        ...(compoundFactor === undefined ? {} : { compoundFactor }),
        ...(campaignId === undefined ? {} : { campaignId }),
        filed: filing !== undefined,
        ...(filing === undefined
          ? {}
          : { acres: filing.acres, documents: [...filing.documents] }),
        missingDocuments,
        claimed,
        ...(filing === undefined
          ? {}
          : {
              daysToNoticeDeadline: Math.max(
                0,
                DISASTER_AID_NOTICE_DAYS - (clock.day - filing.lossDay),
              ),
            }),
        ...(recovery === undefined ? {} : { recovery }),
      };
    });
  const aid = DISASTER_AID_KINDS.map((kind): DisasterAidKindView => {
    const status = disasterAidStatus(state, kind);
    return {
      kind,
      poolRemainingCents: disasterAidPoolRemaining(state, kind),
      maxAcres: farmAcreageForAid(state),
      requiredDocuments: aidRequiredDocuments(kind),
      filedEvents: status.events.length,
      enablingTool: status.enablingTool,
    };
  });
  const incidents = (state.extendedSystems?.incidents ?? []).map(
    (incident): DisasterResponseIncidentView => {
      const profile = INCIDENT_PLAYBOOKS[incident.kind];
      const total = profile.actions.length;
      const taken = new Set(incident.actions.map((entry) => entry.action));
      return {
        id: incident.id,
        kind: incident.kind,
        status: incident.status,
        openedDay: incident.openedDay,
        deadlineDay: incident.openedDay + profile.deadlineDays,
        ...(total > 0
          ? { responseScore: Math.round((taken.size / total) * 100) }
          : {}),
        actionsTaken: [...taken],
        remainingActions: profile.actions
          .filter((action) => !taken.has(action.id))
          .map((action) => action.id),
        crewCostCents: incident.actions.reduce(
          (sum, entry) => sum + validCents(entry.costCents),
          0,
        ),
        lossPerDayCents: profile.lossPerDayCents,
      };
    },
  );
  return {
    events,
    aid,
    response: {
      advisory: true,
      gradePublished: false,
      containmentRatePct: incidentContainmentRate(state),
      incidents,
      enablingTool: 'respond_to_incident',
    },
    unpublished: [
      {
        field: 'Damage receipt',
        reason:
          'no per-factor damage record is projected; an event applies its loss once through agronomy',
      },
      {
        field: 'Event loss bound',
        reason:
          'the event loss amount and its campaign bound are engine authority and are not projected to the dashboard',
      },
      {
        field: 'Response grade',
        reason:
          'the engine publishes a 0-100 response score, not a letter grade',
      },
      {
        field: 'Requested recovery',
        reason:
          'aid and insurance requested amounts are not persisted before settlement; only posted cents are published',
      },
      {
        field: 'Duplicate-source flag',
        reason:
          'no duplicate-recovery flag is projected; the recovery ledger is the single ceiling per event',
      },
      {
        field: 'Field-scoped recovery',
        reason:
          'the ledger reads the farm-scoped recovery key; field-scoped keys post separately',
      },
    ],
    enablingTool: 'get_disaster_aid_status',
  };
}
