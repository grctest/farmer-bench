import { useState } from 'react';
import { NotPublished, StatusCard } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DisasterDeskView } from '@/game/desk-views';
import { toolLabel } from '@/game/tool-labels';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Disaster desk]]
const MUTED = 'text-muted-foreground';
const LABEL = `text-[11px] font-medium uppercase tracking-wide ${MUTED}`;

/**
 * Required aid documents with the engine source that backs each one and its
 * filed/missing status. Falls back to the id lists when a fixture sends no
 * checklist, so an older payload still renders.
 */
function DocumentChecklist({
  checklist,
  documents,
  missing,
  actions,
  onOpenAction,
}: {
  checklist: DisasterDeskView['events'][number]['documentChecklist'];
  documents: readonly string[];
  missing: readonly string[];
  actions?: DeskProps['actions'];
  onOpenAction?: DeskProps['onOpenAction'];
}) {
  const rows =
    checklist ??
    [
      ...documents.map((id) => ({
        id,
        label: titleCase(id.replaceAll('_', ' ')),
        source: '',
        status: 'filed' as const,
      })),
      ...missing.map((id) => ({
        id,
        label: titleCase(id.replaceAll('_', ' ')),
        source: '',
        status: 'missing' as const,
      })),
    ];
  return (
    <ul aria-label="Aid documents" className="space-y-0.5">
      {rows.map((document) => {
        const action =
          document.status !== 'missing' ||
          document.enablingTool === undefined ||
          actions === undefined
            ? undefined
            : actions.find(
                (entry) =>
                  entry.toolName === document.enablingTool && entry.available,
              );
        return (
          <li
            key={document.id}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="checkbox"
              checked={document.status === 'filed'}
              readOnly
              tabIndex={-1}
            />
            <span title={document.id}>{document.label}</span>
            <span className={`text-[10px] ${MUTED}`}>{document.id}</span>
            {document.source.length === 0 ? null : (
              <span className={MUTED}>source: {document.source}</span>
            )}
            <span
              className={
                document.status === 'filed' ? MUTED : 'text-destructive'
              }
            >
              {document.status}
            </span>
            {document.status !== 'missing' ||
            document.enablingTool === undefined ? null : (
              <span className={MUTED}>
                get it: {toolLabel(document.enablingTool)}
              </span>
            )}
            {action === undefined || onOpenAction === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenAction(action.id, {})}
              >
                {action.label}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Cents({ value }: { value: number }) {
  return <span className="tabular-nums">{money(value)}</span>;
}

/**
 * Playbook label when the engine publishes one, else the shared tool label,
 * so an incident action never reaches the player as a raw id.
 */
function actionLabel(
  labels: DisasterDeskView['response']['incidents'][number]['actionLabels'],
  action: string,
): string {
  return labels?.find((entry) => entry.id === action)?.label ?? toolLabel(action);
}

/**
 * Recovery ledger for one event: the shared ceiling as text plus a line, the
 * posted total and the engine-computed room left. The bar is a native
 * progress element, so the browser draws the ratio the engine's numbers imply.
 */
export function RecoveryLedger({
  recovery,
}: {
  recovery: NonNullable<DisasterDeskView['events'][number]['recovery']>;
}) {
  const met = recovery.remainingCents === 0;
  return (
    <div className="space-y-1 rounded border p-2 text-xs">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className={LABEL}>Recovery ledger</span>
        <Badge variant={met ? 'secondary' : 'outline'}>
          {met
            ? 'ceiling reached - recovery complete'
            : `${money(recovery.remainingCents)} room left`}
        </Badge>
      </div>
      <p className="flex flex-wrap gap-x-4 tabular-nums">
        <span>
          Ceiling <Cents value={recovery.ceilingCents} />
        </span>
        <span>
          Posted <Cents value={recovery.postedCents} />
        </span>
        <span>
          Remaining <Cents value={recovery.remainingCents} />
        </span>
      </p>
      <progress
        className="h-2 w-full"
        aria-label="Recovery posted against the shared ceiling"
        max={Math.max(1, recovery.ceilingCents)}
        value={Math.min(recovery.postedCents, recovery.ceilingCents)}
      />
      <ul className="space-y-0.5">
        {recovery.sources.map((source) => (
          <li key={source.source} className="flex flex-wrap gap-2">
            <span className="capitalize">{source.source}</span>
            <Cents value={source.postedCents} />
            <span className={MUTED}>
              via {toolLabel(source.enablingTool)}
            </span>
          </li>
        ))}
      </ul>
      <p className={`text-[11px] ${MUTED}`}>
        Recovery posts against this one shared ceiling per event, field and
        year; aid and insurance draw from it and nothing can post above it.
      </p>
    </div>
  );
}

/** Event card with the notice clock, document checklist and acre cap meter. */
export function DisasterEventCard({
  event,
  maxAcres,
  actions,
  onOpenAction,
}: {
  event: DisasterDeskView['events'][number];
  maxAcres: number;
  actions?: DeskProps['actions'];
  onOpenAction?: DeskProps['onOpenAction'];
}) {
  const [plannedAcresText, setPlannedAcresText] = useState(
    event.acres === undefined ? '' : String(event.acres),
  );
  const plannedAcres =
    plannedAcresText.trim() === '' ? undefined : Number(plannedAcresText);
  return (
    <StatusCard
      title={event.name}
      status={event.severity}
      tone={
        event.severity === 'high'
          ? 'danger'
          : event.severity === 'medium'
            ? 'warning'
            : 'info'
      }
      hint={`Started day ${event.startDay} · ${event.daysActive} day${event.daysActive === 1 ? '' : 's'} active · ${event.daysRemaining} day${event.daysRemaining === 1 ? '' : 's'} remaining${event.compoundFactor === undefined ? '' : ` · compound ×${event.compoundFactor}`}${event.campaignId === undefined ? '' : ` · campaign ${event.campaignId}`}`}
    >
      <p className={`text-xs ${MUTED}`}>
        Affects {(event.affectedSystems ?? []).join(', ') || 'no system reported'}.
      </p>
      <p className={`text-[10px] ${MUTED}`}>
        Event id <span className="font-mono">{event.eventId}</span> - use this
        id when filing a claim or aid form.
      </p>
      {(event.contributingHazards ?? []).length === 0 ? null : (
        <p className={`text-xs ${MUTED}`}>
          Contributing hazards:{' '}
          {(event.contributingHazards ?? [])
            .map((hazard) => titleCase(hazard.replace(/[_-]+/g, ' ')))
            .join(', ')}
          {event.campaignName === undefined ? '' : ` (${event.campaignName})`}
        </p>
      )}
      {event.compoundFactor === undefined ||
      event.compoundActiveHazards === undefined ? null : (
        <p className={`text-xs ${MUTED}`}>
          Compound ×{event.compoundFactor} from{' '}
          {event.compoundActiveHazards} active hazard
          {event.compoundActiveHazards === 1 ? '' : 's'}: 1 + (n − 1) ×{' '}
          {event.compoundFactorStep ?? 0.25}, capped at ×
          {event.compoundFactorCap ?? 2}.
        </p>
      )}
      {event.filed ? (
        <>
          <div className="space-y-1 text-xs">
            <p className="flex flex-wrap gap-x-4">
              <span>
                Filed acres <span className="tabular-nums">{event.acres}</span>{' '}
                / cap <span className="tabular-nums">{maxAcres}</span> ac
              </span>
              {event.daysToNoticeDeadline === undefined ? null : (
                <span
                  className={
                    event.daysToNoticeDeadline <= 7 ? 'text-destructive' : ''
                  }
                >
                  Notice deadline in {event.daysToNoticeDeadline} day
                  {event.daysToNoticeDeadline === 1 ? '' : 's'}
                </span>
              )}
              <span>{event.claimed ? 'Claim on file' : 'No claim yet'}</span>
            </p>
            <progress
              className="h-2 w-full"
              aria-label="Filed acres against the acre cap"
              max={Math.max(1, maxAcres)}
              value={Math.min(event.acres ?? 0, maxAcres)}
            />
            <label className="flex items-center gap-2 text-[11px]">
              Plan acres
              <input
                type="number"
                min={0}
                max={maxAcres}
                aria-label="Planned filed acres"
                value={plannedAcresText}
                onChange={(event) => setPlannedAcresText(event.target.value)}
                className="w-20 rounded border bg-background px-1.5 py-0.5"
              />
              {plannedAcres !== undefined &&
              Number.isFinite(plannedAcres) &&
              plannedAcres > maxAcres ? (
                <span className="text-destructive">
                  capped at {maxAcres} ac
                </span>
              ) : null}
            </label>
            <DocumentChecklist
              checklist={event.documentChecklist}
              documents={event.documents ?? []}
              missing={event.missingDocuments}
              actions={actions}
              onOpenAction={onOpenAction}
            />
          </div>
          {event.recovery === undefined ? (
            <NotPublished
              field="Recovery ledger"
              reason="the filing carries no acres, so the engine has no ceiling to post against"
            />
          ) : (
            <RecoveryLedger recovery={event.recovery} />
          )}
        </>
      ) : (
        <>
          <p className="text-xs">
            No state-backed filing yet. File the loss documents first; the
            ceiling is computed from the filed acres, not from a claim.
          </p>
          <DocumentChecklist
            checklist={event.documentChecklist}
            documents={event.documents ?? []}
            missing={event.missingDocuments}
            actions={actions}
            onOpenAction={onOpenAction}
          />
        </>
      )}
    </StatusCard>
  );
}

/** Advisory response recap: a score per incident, never a grade or cash. */
export function ResponseRecap({
  response,
}: {
  response: DisasterDeskView['response'];
}) {
  return (
    <StatusCard
      title="Response recap"
      status="advisory"
      tone="info"
      hint="Advisory - no payment and no loss removed. The engine grades actions, not dollars."
    >
      <p className="text-xs">
        Share of incidents contained{' '}
        <span className="tabular-nums">{response.containmentRatePct}%</span> ·
        grade{' '}
        {response.grade === undefined ? (
          <span className={MUTED}>
            Not published - the engine publishes a response score, not a letter
            grade
          </span>
        ) : (
          <span>
            <span className="font-medium">{response.grade.letter}</span>{' '}
            <span className={MUTED}>{response.grade.words}</span>
          </span>
        )}
      </p>
      {response.incidents.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>No incident is open this season.</p>
      ) : (
        <ul className="space-y-1 text-xs">
          {response.incidents.map((incident) => (
            <li key={incident.id} className="rounded border p-2">
              <p className="flex flex-wrap items-baseline gap-2">
                <span title={incident.id}>
                  {titleCase(incident.id.replaceAll('_', ' '))}
                </span>
                <span className={`text-[10px] ${MUTED}`}>{incident.id}</span>
                <Badge variant="outline">{incident.kind}</Badge>
                <Badge
                  variant={
                    incident.status === 'contained' ? 'secondary' : 'outline'
                  }
                >
                  {incident.status}
                </Badge>
                <span>
                  Response score{' '}
                  <span className="tabular-nums">
                    {incident.responseScore === undefined
                      ? 'Not published'
                      : `${incident.responseScore}/100`}
                  </span>
                </span>
              </p>
              <p className={`${MUTED}`}>
                Deadline day {incident.deadlineDay} · crew cost{' '}
                <Cents value={incident.crewCostCents} /> · loss per day{' '}
                <Cents value={incident.lossPerDayCents} /> · loss posted{' '}
                <Cents value={incident.postedLossCents ?? 0} />
              </p>
              <p>
                Taken:{' '}
                {incident.actionsTaken.map((action) =>
                  actionLabel(incident.actionLabels, action),
                ).join(', ') || 'none'}{' '}
                · remaining:{' '}
                {incident.remainingActions.map((action) =>
                  actionLabel(incident.actionLabels, action),
                ).join(', ') || 'none'}
              </p>
              {incident.playbook === undefined ? null : (
                <div className="mt-1 space-y-1">
                  <p className={MUTED}>Playbook</p>
                  <ul aria-label="Incident playbook" className="space-y-0.5">
                    {incident.playbook.map((step) => (
                      <li
                        key={step.id}
                        className="flex flex-wrap items-baseline gap-2"
                      >
                        <span>{step.label}</span>
                        <Cents value={step.costCents} />
                        <span
                          className={
                            step.taken ? MUTED : 'text-destructive'
                          }
                        >
                          {step.taken ? 'taken' : 'outstanding'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className={MUTED}>
                    Charge receipt: {incident.actionsTaken.length} step
                    {incident.actionsTaken.length === 1 ? '' : 's'} charged{' '}
                    <Cents value={incident.crewCostCents} />
                    {incident.playbookTotalCostCents === undefined
                      ? ''
                      : ` of ${money(incident.playbookTotalCostCents)} full plan`}
                    .
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className={`text-[11px] ${MUTED}`}>
        The response score never mints cash and never erases an unmitigated
        loss.
      </p>
    </StatusCard>
  );
}

/** The Disaster desk body, also rendered directly by tests. */
export function DisasterBoard({
  view,
  actions,
  onOpenAction,
}: {
  view: DisasterDeskView;
  actions?: DeskProps['actions'];
  onOpenAction?: DeskProps['onOpenAction'];
}) {
  const aidForEvent = (event: DisasterDeskView['events'][number]) => {
    const docs = [...(event.documents ?? []), ...event.missingDocuments]
      .join(' ')
      .toLowerCase();
    return (
      view.aid.find((aid) => docs.includes(aid.kind.toLowerCase())) ??
      view.aid[0]
    );
  };
  const maxAcresFor = (event: DisasterDeskView['events'][number]): number =>
    aidForEvent(event)?.maxAcres ?? 0;
  return (
    <div className="space-y-4">
      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            Disaster recovery
            <Badge variant="outline">
              {view.events.length} open event
              {view.events.length === 1 ? '' : 's'}
            </Badge>
            <span className={`text-[11px] font-normal ${MUTED}`}>
              next read: {toolLabel(view.enablingTool)}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {view.events.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No open disasters. The event board shows what is active.
            </p>
          ) : (
            <div className="grid gap-2 lg:grid-cols-2">
              {view.events.map((event) => (
                <DisasterEventCard
                  key={event.eventId}
                  event={event}
                  maxAcres={maxAcresFor(event)}
                  actions={actions}
                  onOpenAction={onOpenAction}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {actions === undefined || onOpenAction === undefined ? null : (
        <div className="flex flex-wrap gap-2" aria-label="Disaster actions">
          {[
            'file_disaster_aid_documents',
            'claim_disaster_aid',
            'respond_to_incident',
          ].map((tool) => {
            const action = actions.find((entry) => entry.toolName === tool);
            if (action === undefined) return null;
            return (
              <Button
                key={tool}
                size="sm"
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                onClick={() => onOpenAction(action.id, {})}
              >
                {action.label}
              </Button>
            );
          })}
        </div>
      )}

      <Card size="sm">
        <CardHeader>
          <CardTitle>Aid pools</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-xs">
          {view.aid.map((aid) => (
            <p key={aid.kind} className="flex flex-wrap gap-x-4">
              <span className="font-medium capitalize">{aid.kind}</span>
              <span>
                Pool remaining <Cents value={aid.poolRemainingCents} />
              </span>
              {aid.poolCapacityCents === undefined ||
              aid.poolUsedCents === undefined ? null : (
                <span className={MUTED}>
                  <meter
                    className="h-2 w-24 align-middle"
                    min={0}
                    max={aid.poolCapacityCents}
                    value={aid.poolUsedCents}
                    aria-label={`${aid.kind} aid pool used`}
                  />{' '}
                  <span className="tabular-nums">
                    <Cents value={aid.poolUsedCents} /> of{' '}
                    <Cents value={aid.poolCapacityCents} /> used
                  </span>
                </span>
              )}
              <span>
                Acre cap <span className="tabular-nums">{aid.maxAcres}</span> ac
              </span>
              <span>Documents {aid.requiredDocuments.join(', ')}</span>
              <span className={MUTED}>
                {aid.filedEvents} filed event{aid.filedEvents === 1 ? '' : 's'}{' '}
                · via {toolLabel(aid.enablingTool)}
              </span>
            </p>
          ))}
        </CardContent>
      </Card>

      <ResponseRecap response={view.response} />

      <Card size="sm">
        <CardHeader>
          <CardTitle>Not published</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {view.unpublished.map((entry) => (
            <NotPublished
              key={entry.field}
              field={entry.field}
              reason={entry.reason}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export function DisasterDesk({ context, actions, onOpenAction }: DeskProps) {
  const view = context.desks?.disaster;
  if (view === undefined) {
    return (
      <NotPublished
        field="Disaster recovery"
        reason="this observation carries no disaster projection"
      />
    );
  }
  return (
    <DisasterBoard view={view} actions={actions} onOpenAction={onOpenAction} />
  );
}
