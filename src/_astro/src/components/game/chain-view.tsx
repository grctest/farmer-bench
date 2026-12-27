import { useMemo, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { BasisChip, NotPublished } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  breakPlan,
  buildChainListing,
  coincidentOrigins,
  inspectHop,
  NO_TRACKED_LINK,
} from '@/game/chain-plan';

// @lat: [[web-client#Web client#Components#Chain map panel]]
/**
 * Failure chain map, hop inspector and break card over persisted carriers.
 *
 * This is the cross-entity failure chain, not the snapshot hash chain (which
 * lives on the History desk). Hops come only from id-valued fields the engine
 * recorded on a record; two failures on the same day are drawn as two origins.
 * Every value the record projection does not publish is shown as Not published
 * with the reason, never reconstructed from another field.
 */

/** Plain words for a record kind or carrier field; ids stay in the title. */
function humanWord(value: string): string {
  const spaced = value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  return spaced.length === 0 ? 'reference' : spaced.toLowerCase();
}

function humanCarrier(field: string): string {
  return humanWord(field.replace(/(_?ids?)$/i, ''));
}
export function ChainViewPanel({
  records,
  currentYearIndex,
}: {
  records: readonly EntityRecordView[];
  currentYearIndex?: number;
}) {
  const listing = useMemo(
    () =>
      buildChainListing(records, {
        ...(currentYearIndex === undefined ? {} : { currentYearIndex }),
      }),
    [records, currentYearIndex],
  );
  const chains = listing.chains;
  const coincident = coincidentOrigins(chains);
  const [pickedOrigin, setPickedOrigin] = useState<string | undefined>();
  const [pickedHop, setPickedHop] = useState<string | undefined>();
  const [pickedEntity, setPickedEntity] = useState<string | undefined>();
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
  const nodeFor = (id: string) => active?.nodes.find((node) => node.id === id);
  /** A label the player can read; the raw id stays in the element title. */
  const labelFor = (id: string): string => {
    const node = nodeFor(id);
    if (node === undefined) return 'Unknown entity';
    return node.label === id
      ? `Unnamed ${humanWord(node.kind)}`
      : node.label;
  };
  const focusEntity = (id: string): void => {
    setPickedEntity(id);
    const reaching = active?.hops.find((entry) => entry.toId === id);
    const leaving = active?.hops.find((entry) => entry.fromId === id);
    const picked = reaching ?? leaving;
    if (picked !== undefined) setPickedHop(picked.id);
  };
  const focused = pickedEntity === undefined ? undefined : nodeFor(pickedEntity);
  /** Readable hop identity for the break card; the raw id stays internal. */
  const hopName = (id: string): string => {
    const index = active?.hops.findIndex((entry) => entry.id === id) ?? -1;
    const entry = index < 0 ? undefined : active?.hops[index];
    if (entry === undefined || index < 0) return 'unknown hop';
    return `#${index + 1} ${labelFor(entry.fromId)} → ${labelFor(entry.toId)}`;
  };

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold">Failure chain</h2>
        <Badge variant="outline">
          {chains.length < listing.total
            ? `showing ${chains.length} of ${listing.total} origin(s)`
            : `${chains.length} origin(s)`}
        </Badge>
        <p className="w-full text-[11px] text-muted-foreground">
          One origin per view. A hop is drawn only when a persisted carrier on
          the source record is read by the target; the same day or the same
          severity alone never draws one. This is the cross-entity failure
          chain, not the snapshot hash chain on the History desk. Carrier links
          are persisted; every severity, day and stop condition carries its own
          basis below and reads Not published when the engine does not project
          it.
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
                    <span title={chain.originId}>
                      {chain.originLabel === chain.originId
                        ? `Unnamed ${humanWord(
                            chain.nodes.find(
                              (node) => node.id === chain.originId,
                            )?.kind ?? 'entity',
                          )}`
                        : chain.originLabel}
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
                  <span title={active.originId}>
                    {active.originLabel === active.originId
                      ? `Unnamed ${humanWord(
                          active.nodes.find(
                            (node) => node.id === active.originId,
                          )?.kind ?? 'entity',
                        )}`
                      : active.originLabel}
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
                          <span title={`${entry.fromId} → ${entry.toId}`}>
                            {labelFor(entry.fromId)} → {labelFor(entry.toId)}
                          </span>
                          <span className="text-muted-foreground">
                            via {humanCarrier(entry.carrierField)}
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
                          {entry.severityAtSource === undefined &&
                          entry.severityAtTarget === undefined ? (
                            <span className="text-[10px] text-muted-foreground">
                              severity not reported
                            </span>
                          ) : (
                            <>
                              {entry.severityAtSource === undefined ? null : (
                                <Badge variant="outline">
                                  from {entry.severityAtSource}
                                </Badge>
                              )}
                              {entry.severityAtTarget === undefined ? null : (
                                <Badge variant="outline">
                                  to {entry.severityAtTarget}
                                </Badge>
                              )}
                            </>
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
                      <Row
                        label="Carrier"
                        value={humanCarrier(hop.carrierField)}
                        basis="settled"
                      />
                      <Row
                        label="Reader"
                        value={
                          hop.readerLabel === hop.readerId
                            ? labelFor(hop.readerId)
                            : hop.readerLabel
                        }
                        basis="settled"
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
                          basis="settled"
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
                          basis="settled"
                        />
                      )}
                      {hop.firstDay === undefined ? (
                        <NotPublished
                          field="first day"
                          reason="Neither end publishes a day scalar."
                        />
                      ) : (
                        <Row
                          label="First day"
                          value={String(hop.firstDay)}
                          basis="settled"
                        />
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
                          basis="settled"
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
                          Break {humanCarrier(hop.carrierField)} from{' '}
                          {labelFor(hop.fromId)} to {labelFor(hop.toId)}.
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
                              : breakView.stoppedHopIds.map(hopName).join('; ')
                          }
                        />
                        <Row
                          label="Keeps running"
                          value={
                            breakView.continuingHopIds.length === 0
                              ? 'no hop'
                              : breakView.continuingHopIds
                                  .map(hopName)
                                  .join('; ')
                          }
                        />
                        <Row
                          label="Residual"
                          value={
                            breakView.residualIds.length === 0
                              ? 'no alternate carrier path'
                              : breakView.residualIds
                                  .map((id) => labelFor(id))
                                  .join(', ')
                          }
                        />
                        {breakView.residualIds.length === 0 ? null : (
                          <p className="rounded border border-warning/40 bg-warning/10 p-1.5 text-[11px]">
                            Warning: breaking this carrier does not stop{' '}
                            {breakView.residualIds.length === 1
                              ? 'one entity'
                              : `${breakView.residualIds.length} entities`}{' '}
                            - another carrier path still reaches{' '}
                            {breakView.residualIds
                              .map((id) => labelFor(id))
                              .join(', ')}
                            . Confirm the alternate path before paying for a
                            break.
                          </p>
                        )}
                        <p className="text-[10px] text-muted-foreground">
                          This card computes reachability only - it shows no
                          settlement receipt and posts no break. The engine
                          settles any paid break and its receipt is the
                          authority.
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}

              <div className="rounded border p-2">
                <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Ends at
                </h3>
                {active.terminalIds.length === 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No terminal entity: every reached entity carries a further
                    carrier, or the hop limit cut the chain.
                  </p>
                ) : (
                  <ul className="mt-1 space-y-0.5 text-xs">
                    {active.terminalIds.map((id) => {
                      const node = nodeFor(id);
                      return (
                        <li key={id} className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            className="fb-focus text-left underline-offset-2 hover:underline"
                            title={id}
                            onClick={() => focusEntity(id)}
                          >
                            {labelFor(id)}
                          </button>
                          <span className="text-muted-foreground">
                            {humanWord(node?.kind ?? 'unresolved')}
                          </span>
                          {node?.symptom === true ? (
                            <Badge variant="destructive">symptom</Badge>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="rounded border p-2">
                <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Affected entities
                </h3>
                <div className="mt-1 space-y-1 text-xs">
                  {active.affected.map((group) => (
                    <p key={group.kind} className="flex flex-wrap gap-1">
                      <span className="text-muted-foreground">
                        {humanWord(group.kind)}:
                      </span>
                      {group.ids.map((id, index) => (
                        <span key={id}>
                          {index === 0 ? null : (
                            <span className="text-muted-foreground">, </span>
                          )}
                          <button
                            type="button"
                            className="fb-focus underline-offset-2 hover:underline"
                            title={id}
                            onClick={() => focusEntity(id)}
                          >
                            {labelFor(id)}
                          </button>
                        </span>
                      ))}
                    </p>
                  ))}
                </div>
              </div>

              {focused === undefined ? null : (
                <div className="rounded border p-2">
                  <div className="flex flex-wrap items-baseline gap-1.5 text-xs">
                    <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Entity
                    </h3>
                    <span title={focused.id}>{labelFor(focused.id)}</span>
                    <span className="text-muted-foreground">
                      {humanWord(focused.kind)}
                    </span>
                    {active.terminalIds.includes(focused.id) ? (
                      <Badge variant="outline">terminal</Badge>
                    ) : null}
                    {focused.symptom ? (
                      <Badge variant="destructive">symptom</Badge>
                    ) : null}
                  </div>
                  <div className="mt-1 space-y-1 text-xs">
                    {focused.severity === undefined ? (
                      <NotPublished
                        field="severity"
                        reason="No severity scalar on this record."
                      />
                    ) : (
                      <Row
                        label="Severity"
                        value={focused.severity}
                        basis="settled"
                      />
                    )}
                    {focused.status === undefined ? (
                      <NotPublished
                        field="status"
                        reason="No status scalar on this record."
                      />
                    ) : (
                      <Row
                        label="Status"
                        value={focused.status}
                        basis="settled"
                      />
                    )}
                    {focused.day === undefined ? (
                      <NotPublished
                        field="day"
                        reason="No day or due day scalar on this record."
                      />
                    ) : (
                      <Row
                        label="Day"
                        value={String(focused.day)}
                        basis="settled"
                      />
                    )}
                  </div>
                </div>
              )}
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

function Row({
  label,
  value,
  basis,
}: {
  label: string;
  value: string;
  basis?: 'settled' | 'estimate' | 'not-published';
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-1.5">
      <span className="text-muted-foreground">{label}:</span>
      <span>{value}</span>
      {basis === undefined ? null : <BasisChip basis={basis} />}
    </p>
  );
}
