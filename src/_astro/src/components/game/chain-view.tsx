import { useMemo, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { BasisChip, NotPublished } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  breakPlan,
  buildChains,
  coincidentOrigins,
  inspectHop,
  NO_TRACKED_LINK,
} from '@/game/chain-plan';

// @lat: [[operator-dashboard#Web client#Components#Chain map panel]]
/**
 * Chain map, hop inspector and break card over persisted carriers.
 *
 * Hops come only from id-valued fields the engine recorded on a record; two
 * failures on the same day are drawn as two origins. Every value the record
 * projection does not publish is shown as Not published with the reason, never
 * reconstructed from another field.
 */
export function ChainViewPanel({
  records,
  currentYearIndex,
}: {
  records: readonly EntityRecordView[];
  currentYearIndex?: number;
}) {
  const chains = useMemo(
    () =>
      buildChains(records, {
        ...(currentYearIndex === undefined ? {} : { currentYearIndex }),
      }),
    [records, currentYearIndex],
  );
  const coincident = coincidentOrigins(chains);
  const [pickedOrigin, setPickedOrigin] = useState<string | undefined>();
  const [pickedHop, setPickedHop] = useState<string | undefined>();
  const active =
    chains.find((chain) => chain.originId === pickedOrigin) ?? chains[0];
  const hop =
    active === undefined
      ? undefined
      : active.hops.find((entry) => entry.id === pickedHop);
  const inspection =
    active === undefined || hop === undefined
      ? undefined
      : inspectHop(active, hop.id);
  const breakView =
    active === undefined || hop === undefined
      ? undefined
      : breakPlan(active, hop.id);

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold">Chain map</h2>
        <Badge variant="outline">{chains.length} origin(s)</Badge>
        <BasisChip basis="settled" />
        <p className="w-full text-[11px] text-muted-foreground">
          One origin per view. A hop is drawn only when a persisted carrier on
          the source record is read by the target; the same day or the same
          severity alone never draws one.
        </p>
      </header>

      {chains.length === 0 ? (
        <p className="rounded border p-3 text-sm text-muted-foreground">
          No chain yet. It appears when a local failure reaches a second entity.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <section aria-label="Chains" className="space-y-1">
            {chains.map((chain) => {
              const activeChain = chain.originId === active?.originId;
              return (
                <button
                  key={chain.originId}
                  type="button"
                  aria-pressed={activeChain}
                  onClick={() => {
                    setPickedOrigin(chain.originId);
                    setPickedHop(undefined);
                  }}
                  className={`fb-focus w-full rounded border px-2 py-1.5 text-left text-xs hover:bg-muted ${
                    activeChain ? 'border-foreground bg-muted' : ''
                  }`}
                >
                  <span className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-mono">{chain.originId}</span>
                    <span className="text-muted-foreground">
                      {chain.originLabel}
                    </span>
                    {chain.symptomIds.length >= 2 ? (
                      <Badge variant="destructive">Second symptom</Badge>
                    ) : null}
                    {chain.crossesYear ? (
                      <Badge variant="outline">Crosses year</Badge>
                    ) : null}
                    {chain.cycleOrigin ? (
                      <Badge variant="outline">Cycle origin</Badge>
                    ) : null}
                    {chain.truncated ? (
                      <Badge variant="outline">Hop limit</Badge>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground">
                    {chain.hops.length} hop(s) · {chain.nodes.length} entit
                    {chain.nodes.length === 1 ? 'y' : 'ies'} reached
                  </span>
                </button>
              );
            })}
          </section>

          {active === undefined ? null : (
            <section aria-label="Chain detail" className="space-y-2">
              <div className="rounded border p-2">
                <div className="flex flex-wrap items-baseline gap-1.5 text-xs">
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Origin
                  </span>
                  <span className="font-mono">{active.originId}</span>
                  <span className="text-muted-foreground">
                    {active.originLabel}
                  </span>
                </div>
                {active.crossesYear ? (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Stamps on this chain come from another crop year; the map
                    keeps them instead of resetting at the boundary.
                  </p>
                ) : null}
                <ol className="mt-2 space-y-0.5">
                  {active.hops.map((entry, index) => {
                    const selected = entry.id === hop?.id;
                    return (
                      <li key={entry.id}>
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setPickedHop(entry.id)}
                          className={`fb-focus flex w-full flex-wrap items-baseline gap-1.5 rounded px-1.5 py-1 text-left text-xs hover:bg-muted ${
                            selected ? 'bg-muted' : ''
                          }`}
                        >
                          <span className="w-4 text-right font-mono text-[10px] text-muted-foreground">
                            {index + 1}
                          </span>
                          <span className="font-mono">
                            {entry.fromId} → {entry.toId}
                          </span>
                          <span className="text-muted-foreground">
                            carrier {entry.carrierField}
                          </span>
                          {entry.firstDay === undefined ? (
                            <span className="text-[10px] text-muted-foreground">
                              day not published
                            </span>
                          ) : (
                            <span className="text-[10px] text-muted-foreground">
                              day {entry.firstDay}
                            </span>
                          )}
                          {entry.severityAtTarget === undefined ? null : (
                            <Badge variant="outline">
                              {entry.severityAtTarget}
                            </Badge>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {hop === undefined || inspection === undefined ? (
                <p className="text-[11px] text-muted-foreground">
                  Pick a hop to inspect its carrier, reader and stop condition.
                </p>
              ) : (
                <>
                  <Card>
                    <CardHeader className="pb-1">
                      <CardTitle className="text-xs">Hop inspector</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1 text-xs">
                      <Row label="Carrier" value={hop.carrierField} />
                      <Row
                        label="Reader"
                        value={`${hop.readerId}${
                          hop.readerLabel === hop.readerId
                            ? ''
                            : ` · ${hop.readerLabel}`
                        }`}
                      />
                      {hop.severityAtSource === undefined ? (
                        <NotPublished
                          field="severity at source"
                          reason="No severity scalar on the source record."
                        />
                      ) : (
                        <Row
                          label="Severity at source"
                          value={hop.severityAtSource}
                        />
                      )}
                      {hop.severityAtTarget === undefined ? (
                        <NotPublished
                          field="severity at target"
                          reason="No severity scalar on the target record."
                        />
                      ) : (
                        <Row
                          label="Severity at target"
                          value={hop.severityAtTarget}
                        />
                      )}
                      {hop.firstDay === undefined ? (
                        <NotPublished
                          field="first day"
                          reason="Neither end publishes a day scalar."
                        />
                      ) : (
                        <Row label="First day" value={String(hop.firstDay)} />
                      )}
                      {inspection.stopAction === undefined ? (
                        <NotPublished
                          field="stop condition"
                          reason="The engine does not publish a stop action for this carrier."
                        />
                      ) : (
                        <Row
                          label="Stop condition"
                          value={inspection.stopAction}
                        />
                      )}
                    </CardContent>
                  </Card>

                  {breakView === undefined ? null : (
                    <Card>
                      <CardHeader className="pb-1">
                        <CardTitle className="text-xs">
                          Break this carrier
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-1 text-xs">
                        <p className="text-muted-foreground">
                          Break {hop.carrierField} from {hop.fromId} to{' '}
                          {hop.toId}.
                        </p>
                        <NotPublished
                          field="break quote"
                          reason="The engine does not quote a break cost for this carrier; the enabling action is priced in the catalog at confirmation."
                        />
                        <Row
                          label="Stops"
                          value={
                            breakView.stoppedHopIds.length === 0
                              ? 'no hop'
                              : breakView.stoppedHopIds.join(', ')
                          }
                        />
                        <Row
                          label="Keeps running"
                          value={
                            breakView.continuingHopIds.length === 0
                              ? 'no hop'
                              : breakView.continuingHopIds.join(', ')
                          }
                        />
                        <Row
                          label="Residual"
                          value={
                            breakView.residualIds.length === 0
                              ? 'no alternate carrier path'
                              : breakView.residualIds.join(', ')
                          }
                        />
                        <p className="text-[10px] text-muted-foreground">
                          Settlement is the engine&apos;s receipt; this card
                          never posts a second break.
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}

              <div className="rounded border p-2">
                <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Affected entities
                </h3>
                <div className="mt-1 space-y-1 text-xs">
                  {active.affected.map((group) => (
                    <p key={group.kind}>
                      <span className="text-muted-foreground">
                        {group.kind}:
                      </span>{' '}
                      <span className="font-mono">{group.ids.join(', ')}</span>
                    </p>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {coincident.length === 0 ? null : (
        <div className="space-y-1">
          {coincident.map((group) => (
            <p
              key={group.day}
              className="rounded border border-warning/40 bg-warning/10 p-2 text-[11px]"
            >
              Day {group.day}: {group.originIds.join(' and ')} are drawn as
              separate origins. {NO_TRACKED_LINK}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-1.5">
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-mono">{value}</span>
    </p>
  );
}
