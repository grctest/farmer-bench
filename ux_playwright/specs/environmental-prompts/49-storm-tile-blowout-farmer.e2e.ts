import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds, unitsOnNumbers } from '../../support/probes.ts';

/**
 * Storm tile blowout farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Drainage card on the field, the storm
 * alert, the blowout event card, the repair dialog, the waterway card and the
 * season summary. The blowout card and the repair dialog carry the depth.
 *
 * Analysis (Partially supported): Partially supported - the Water desk's
 * Drainage card publishes per-field effective capacity, tile condition, a
 * blowout badge, outlet state and retention from the engine, and `repair_tile`
 * exists as a tool, but there is no storm alert, no blowout card with capacity
 * before/after, no repair preview or receipt, and no waterway sediment line on
 * the dashboard.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer):
 * stages 1-7 audited; findings 0 critical, 1 high, 5 medium, 3 low - storm risk,
 * blowout capacity loss (15% of design), repair and sediment are wired, but
 * repair cash has two un-keyed posting sites (STB-01), the waterway submodel is
 * unreachable (STB-02) and the quoted probability is not the roll that fires
 * (STB-06).
 */
const prompt = loadPrompt('environmental-prompts/49-storm-tile-blowout-farmer.md');

/** Read the first field's drainage risk through the API (read-only, phase *). */
async function drainageRisk(page: Page): Promise<Record<string, unknown>> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const context = await turnContext(request, sessionId);
    const field = context.records?.find((record) => record.kind === 'field');
    expect(field, 'the farm starts with a field').toBeDefined();
    const result = await submitTurn(request, sessionId, [
      { name: 'get_drainage_risk', args: { fieldId: field?.id } },
    ]);
    expect(result.ok, `get_drainage_risk answers: ${result.code}`).toBe(true);
    return (result.results[0]?.details ?? {}) as Record<string, unknown>;
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Drainage capacity is shown before and after a blowout.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    // Engine authority (stage 1/3): capacity is published in mm/day and a
    // blown tile really throttles it to 15% of design.
    const risk = await drainageRisk(page);
    expect(
      typeof risk['effectiveDrainageMmPerDay'],
      'capacity is published in mm/day',
    ).toBe('number');
    expect(
      risk['enablingTool'],
      'the drainage readout points at the tile repair or install',
    ).toMatch(/repair_tile|install_tile/);
    test.fail(
      true,
      'gap: only the current effective capacity is read - the blowout is a table badge with no capacity before/after, wet area or causing storm, even though the engine throttles capacity to 15% of design (water-desk.tsx:1833,1846-1850; stage 3)',
    );
    await expect(office.getByText(/capacity .*before.*after/i)).toBeVisible();
  });

  test('Storm blowout risk is shown as a labeled estimate, not a certainty.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    // The engine does compute and publish a probability (stage 1) - the UI is
    // what never shows it.
    const risk = await drainageRisk(page);
    expect(
      typeof risk['blowoutProbability'],
      'the engine publishes a blowout probability',
    ).toBe('number');
    test.fail(
      true,
      'gap: the blowout probability is engine-computed but never surfaced - there is no storm alert, no per-field risk band and no estimate label (weather-strip.tsx:96-159); moreover the quoted probability is not the hazard that fires (STB-06)',
    );
    await expect(office.getByText(/blowout risk/i)).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('A repair previews cost, downtime and capacity restored, and posts once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: `repair_tile` is not in the action catalog, so Guided Farm never offers the chore, and the generic form has no quote, downtime or capacity-restored preview (infrastructure.ts:1047-1110); repair cash has two independent posting sites with no shared once-key, so "posts once" is not guaranteed (STB-01)',
    );
    await expect(office.getByText(/downtime/i)).toBeVisible();
    await expect(office.getByText(/capacity restored/i)).toBeVisible();
  });

  test('The waterway sediment line stays visible after a tile repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    // The engine does publish the waterway condition even though the table
    // omits it (stage 1).
    const risk = await drainageRisk(page);
    expect(
      typeof risk['waterwayConditionPct'],
      'the engine publishes waterway condition',
    ).toBe('number');
    test.fail(
      true,
      'gap: the Drainage table has no waterway column even though the engine publishes waterwayConditionPct and degrades it on a blowout - a repaired field reads as healed (infrastructure.ts:1011-1013; tile-drainage.ts:584); `waterwayFraction` is always 0 in production and no action ever repairs the waterway (STB-02)',
    );
    await expect(office.getByText(/waterway/i).first()).toBeVisible();
    await expect(office.getByText(/sediment/i)).toBeVisible();
  });

  test('A nightly blowout appears in the morning journal with its cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: the morning alert names the field but not the storm, the capacity delta or the wet area, and there is no grouped night log (observe-alerts.ts:1242-1248); the roll runs on all four daily agronomy ticks rather than once at Night (STB-04)',
    );
    await expect(
      office.getByText(/night log|morning (card|journal)/i),
    ).toBeVisible();
    await expect(
      office.getByText(/blowout.*storm|storm.*blowout/i),
    ).toBeVisible();
  });

  test('No raw field id, tool name or JSON appears in the blowout card or repair dialog; fields are named with acres and capacity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no blowout card or repair dialog exists, and the Drainage table prints the raw field record id in a mono cell instead of a field named with acres and capacity (water-desk.tsx:1844-1850)',
    );
    await noEngineIds(page);
    await expect(
      office.getByText(/acres.*capacity|capacity.*acres/i),
    ).toBeVisible();
    await expect(office.getByText(/repair dialog/i)).toBeVisible();
  });

  test("The repair dialog shows capacity now and restored, the quote's estimate status, downtime and the next rain before Queue.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no repair dialog with capacity now/restored, a quote tagged estimate, downtime, next rain and a Queue verb; the repair bill is 8% of the tile install value and is never quoted as an estimate',
    );
    await expect(office.getByText(/capacity now/i)).toBeVisible();
    await expect(office.getByText(/next rain/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /queue repair/i }),
    ).toBeVisible();
  });

  test('Every number on the drainage card carries a unit (mm/day, days, currency) and an unavailable state instead of a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    await unitsOnNumbers(page);
    test.fail(
      true,
      'gap: the table prints mm/day where the engine publishes a capacity and "Not published" otherwise, but there is no "Capacity unavailable" state with a reason and no currency on the repair cost (water-desk.tsx:1852-1856,1868-1871)',
    );
    await expect(office.getByText(/mm\/day/).first()).toBeVisible();
    await expect(office.getByText(/Capacity unavailable/i)).toBeVisible();
  });

  test('The repair ends in an in-dialog receipt that reconciles the quote, and the same repair cannot be queued twice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: no repair can be queued at all, so there is no receipt to reconcile an estimate against a settled quote; the double-charge guard is also absent because the direct tool and the order completion post cash independently without a once-key (STB-01)',
    );
    await expect(office.getByText(/Do another field/i)).toBeVisible();
    await expect(office.getByText(/settled quote/i)).toBeVisible();
  });

  test('A test names the saturated-repair block and asserts its visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: the saturated-repair block ("soil saturated - next dry window day 12") does not exist on the drainage surface, and the blowout roll is not phase-gated, so saturation never blocks a repair (STB-04)',
    );
    await expect(office.getByText(/soil saturated/i)).toBeVisible();
    await expect(office.getByText(/next dry window/i)).toBeVisible();
  });
});
