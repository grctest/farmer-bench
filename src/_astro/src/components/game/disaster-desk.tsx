import { NotPublished, StatusCard } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DisasterDeskView } from '@/game/desk-views';
import { toolLabel } from '@/game/tool-labels';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Disaster desk]]
const MUTED = 'text-muted-foreground';
const LABEL = `text-[11px] font-medium uppercase tracking-wide ${MUTED}`;

function Cents({ value }: { value: number }) {
  return <span className="tabular-nums">{money(value)}</span>;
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
        <Badge variant={met ? 'destructive' : 'outline'}>
          {met
            ? 'ceiling reached'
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
    </div>
  );
}

/** Event card with the notice clock, document checklist and acre cap meter. */
export function DisasterEventCard({
  event,
  maxAcres,
}: {
  event: DisasterDeskView['events'][number];
  maxAcres: number;
}) {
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
        Affects {event.affectedSystems.join(', ') || 'no system reported'}.
      </p>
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
            <ul aria-label="Aid documents" className="space-y-0.5">
              {(event.documents ?? []).map((document) => (
                <li key={document} className="flex items-center gap-2">
                  <input type="checkbox" checked readOnly tabIndex={-1} />
                  <span title={document}>
                    {titleCase(document.replaceAll('_', ' '))}
                  </span>
                  <span className={`text-[10px] ${MUTED}`}>{document}</span>
                  <span className={MUTED}>filed</span>
                </li>
              ))}
              {event.missingDocuments.map((document) => (
                <li key={document} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={false}
                    readOnly
                    tabIndex={-1}
                  />
                  <span title={document}>
                    {titleCase(document.replaceAll('_', ' '))}
                  </span>
                  <span className={`text-[10px] ${MUTED}`}>{document}</span>
                  <span className="text-destructive">missing</span>
                </li>
              ))}
            </ul>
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
        <p className="text-xs">
          No state-backed filing yet. File the loss documents first; the ceiling
          is computed from the filed acres, not from a claim.
        </p>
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
        <span className={MUTED}>
          Not published - the engine publishes a response score, not a letter
          grade
        </span>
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
                <Cents value={incident.lossPerDayCents} />
              </p>
              <p>
                Taken:{' '}
                {incident.actionsTaken.map(toolLabel).join(', ') || 'none'} ·
                remaining:{' '}
                {incident.remainingActions.map(toolLabel).join(', ') || 'none'}
              </p>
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
export function DisasterBoard({ view }: { view: DisasterDeskView }) {
  const maxAcres = view.aid[0]?.maxAcres ?? 0;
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
                  maxAcres={maxAcres}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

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

export function DisasterDesk({ context }: DeskProps) {
  const view = context.desks?.disaster;
  if (view === undefined) {
    return (
      <NotPublished
        field="Disaster recovery"
        reason="this observation carries no disaster projection"
      />
    );
  }
  return <DisasterBoard view={view} />;
}
