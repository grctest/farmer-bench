/**
 * Read-only disaster recovery ledger and response recap.
 */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import {
  aidDocumentSource,
  aidFilingFor,
  aidRequiredDocuments,
  DISASTER_AID_KINDS,
  DISASTER_AID_NOTICE_DAYS,
  DISASTER_AID_POOLS_CENTS,
  type DisasterAidKind,
  aidAcreageCeilingFor,
  disasterAidPoolRemaining,
  disasterAidStatus,
  disasterRecoveryCapCents,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
  FORAGE_DISASTER_EVENTS,
  insuredRecoveryCentsForEvent,
  REQUIRED_AID_DOCUMENTS,
} from './disaster-aid.ts';
import {
  INCIDENT_PLAYBOOKS,
  type IncidentResponseGrade,
  incidentContainmentRate,
  incidentDeadline,
  incidentPostedLossCents,
  incidentResponseGrade,
} from './emergency-response.ts';
import { activeHazardCount } from './events.ts';
import type { FarmState } from './state/types.ts';
import { COMPOUND_DISASTER_CAMPAIGNS } from './weather-compound-disasters.ts';

// @lat: [[environmental-systems#Environmental systems#Fail-closed gates and recovery]]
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

/** One required aid document: what it is, where the engine reads it, and status. */
export interface DisasterDocumentView {
  readonly id: string;
  readonly label: string;
  /** Engine record behind the document (feed lots, paddocks, event record). */
  readonly source: string;
  readonly status: 'filed' | 'missing';
  /** Tool that files this document so the desk can show the get-it path. */
  readonly enablingTool: string;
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
  /** Hazard kinds stacked in this event: the campaign steps, or the event id. */
  readonly contributingHazards: readonly string[];
  /** Display name of the compound campaign when the event has one. */
  readonly campaignName?: string;
  readonly compoundFactor?: number;
  /** Active hazards behind the compound factor and its published step/cap. */
  readonly compoundActiveHazards?: number;
  readonly compoundFactorStep?: number;
  readonly compoundFactorCap?: number;
  readonly campaignId?: string;
  readonly filed: boolean;
  readonly acres?: number;
  readonly documents?: readonly string[];
  readonly missingDocuments: readonly string[];
  /** Required documents with their engine source and filed/missing status. */
  readonly documentChecklist: readonly DisasterDocumentView[];
  readonly claimed: boolean;
  readonly daysToNoticeDeadline?: number;
  readonly recovery?: DisasterRecoveryLedgerView;
}

/** Per-kind aid fund and the acre cap the engine applies to a filing. */
export interface DisasterAidKindView {
  readonly kind: DisasterAidKind;
  readonly poolRemainingCents: number;
  /** Published pool size for this aid kind, cents. */
  readonly poolCapacityCents: number;
  /** Capacity minus remaining: what has already been paid out, cents. */
  readonly poolUsedCents: number;
  readonly maxAcres: number;
  readonly requiredDocuments: readonly string[];
  readonly filedEvents: number;
  readonly enablingTool: string;
}

/** One ordered playbook step with its engine price and completion state. */
export interface DisasterPlaybookStepView {
  readonly id: string;
  readonly label: string;
  readonly costCents: number;
  readonly taken: boolean;
}

/** One open incident as the response recap reads it. */
export interface DisasterResponseIncidentView {
  readonly id: string;
  readonly kind: string;
  readonly status: string;
  readonly openedDay: number;
  readonly deadlineDay: number;
  readonly deadlineYearIndex: number;
  readonly responseScore?: number;
  readonly actionsTaken: readonly string[];
  readonly remainingActions: readonly string[];
  /** Playbook labels for the incident's actions, keyed by action id. */
  readonly actionLabels: readonly {
    readonly id: string;
    readonly label: string;
  }[];
  /**
   * Ordered playbook steps with the engine price for each one and whether it
   * has already been taken, so the recap can preview the plan and itemize the
   * charge it has actually posted.
   */
  readonly playbook: readonly DisasterPlaybookStepView[];
  /** Sum of every playbook step's price, the full-plan ceiling, cents. */
  readonly playbookTotalCostCents: number;
  readonly crewCostCents: number;
  readonly lossPerDayCents: number;
  /** Cents already posted to the ledger as this incident's unmitigated loss. */
  readonly postedLossCents: number;
}

/** Advisory response evidence with the engine's published letter grade. */
export interface DisasterResponseView {
  readonly advisory: true;
  readonly gradePublished: true;
  readonly grade: IncidentResponseGrade;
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
 * farm-scoped exactly like `disasterAidStatus`; a caller field id never splits
 * the recovery key.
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
      const documentChecklist = REQUIRED_AID_DOCUMENTS.map(
        (documentId): DisasterDocumentView => {
          const meta = aidDocumentSource(documentId);
          return {
            id: documentId,
            label: meta?.label ?? documentId,
            source: meta?.source ?? 'aid filing',
            status: (documents ?? []).includes(documentId)
              ? 'filed'
              : 'missing',
            enablingTool: 'file_disaster_aid_documents',
          };
        },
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
      const campaign =
        campaignId === undefined
          ? undefined
          : COMPOUND_DISASTER_CAMPAIGNS[campaignId];
      const contributingHazards =
        campaign === undefined
          ? [event.eventId]
          : [...new Set(campaign.steps.map((step) => step.kind))];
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
        contributingHazards,
        ...(campaign === undefined ? {} : { campaignName: campaign.name }),
        ...(compoundFactor === undefined
          ? {}
          : {
              compoundFactor,
              compoundActiveHazards: activeHazardCount(state),
              compoundFactorStep: 0.25,
              compoundFactorCap: 2,
            }),
        ...(campaignId === undefined ? {} : { campaignId }),
        filed: filing !== undefined,
        ...(filing === undefined
          ? {}
          : { acres: filing.acres, documents: [...filing.documents] }),
        missingDocuments,
        documentChecklist,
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
    const poolRemainingCents = disasterAidPoolRemaining(state, kind);
    const poolCapacityCents = DISASTER_AID_POOLS_CENTS[kind];
    return {
      kind,
      poolRemainingCents,
      poolCapacityCents,
      poolUsedCents: Math.max(0, poolCapacityCents - poolRemainingCents),
      maxAcres: aidAcreageCeilingFor(state, undefined, kind),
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
      const deadlineDays = Math.max(
        profile.deadlineDays,
        incident.deadlineDays ?? 0,
      );
      const deadline = incidentDeadline(
        incident.openedYearIndex,
        incident.openedDay,
        deadlineDays,
      );
      return {
        id: incident.id,
        kind: incident.kind,
        status: incident.status,
        openedDay: incident.openedDay,
        deadlineDay: deadline.deadlineDay,
        deadlineYearIndex: deadline.deadlineYearIndex,
        ...(total > 0
          ? { responseScore: Math.round((taken.size / total) * 100) }
          : {}),
        actionsTaken: [...taken],
        remainingActions: profile.actions
          .filter((action) => !taken.has(action.id))
          .map((action) => action.id),
        actionLabels: profile.actions.map((action) => ({
          id: action.id,
          label: action.label,
        })),
        playbook: profile.actions.map((action) => ({
          id: action.id,
          label: action.label,
          costCents: validCents(action.costCents),
          taken: taken.has(action.id),
        })),
        playbookTotalCostCents: profile.actions.reduce(
          (sum, action) => sum + validCents(action.costCents),
          0,
        ),
        crewCostCents: incident.actions.reduce(
          (sum, entry) => sum + validCents(entry.costCents),
          0,
        ),
        lossPerDayCents: profile.lossPerDayCents,
        postedLossCents: incidentPostedLossCents(state, incident.id),
      };
    },
  );
  return {
    events,
    aid,
    response: {
      advisory: true,
      gradePublished: true,
      grade: incidentResponseGrade(state),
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
          'the recovery key is farm-scoped by event and year; posted cents are not split by field',
      },
    ],
    enablingTool: 'get_disaster_aid_status',
  };
}
