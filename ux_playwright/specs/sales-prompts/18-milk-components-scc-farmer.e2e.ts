import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Milk components and SCC - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Dairy desk card, the Bulk tank card in
 * Holdings, the morning Milk check preview and the cold-chain alert in the
 * journal.
 *
 * Analysis (Partially supported): the dairy desk already shows SCC, fat,
 * protein, tank temperature with engine marks, dump share, withdrawal and an
 * ordered milk sale gate, but the milk check itself is absent: no component
 * price build-up, no SCC tier or price adjustment, no cold-chain hours or
 * spoilage share, and no milk-versus-block route; the engine's SCC price
 * adjustment never reaches the dashboard.
 *
 * Results (prompt_results/agent-sales-readiness-v2/18-milk-components-scc-farmer):
 * Ready with defects; findings 2 medium, 3 low - two cold-chain gates disagree
 * so the graded tank-dump discount is unreachable (F-18-01), milk components
 * and the settlement multiplier are invisible before sale (F-18-02), milk grade
 * labels sit in lot.grade (F-18-03), spoilage prices whole days not warm hours
 * (F-18-04), and milkAndBlock is a gate, not a product pair (F-18-05).
 */
const prompt = loadPrompt('sales-prompts/18-milk-components-scc-farmer.md');

/** The opening farm's dairy desk, which honestly explains its empty state. */
async function dairyDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Dairy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Milk room').first()).toBeVisible();
  await expect(office.getByText(/No milking herd yet/)).toBeVisible();
  return office;
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The milk check preview itemizes components, SCC, grade, hauling and net.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    // The desk names what it can and cannot publish today.
    await expect(
      office.getByText(/the milk grade and component price are settled at the outlet/i),
    ).toBeVisible();
    // Engine authority (stage 1): the dairy status and milk test tools exist,
    // but the persisted component/multiplier truth is not projected.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(
        names,
        'the dairy status and milk test tools are exposed',
      ).toEqual(expect.arrayContaining(['manage_dairy', 'milk_test']));
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no milk check preview exists - the desk stops at components and SCC and never itemizes grade, hauling or net per cwt (the engine SCC price adjustment is not projected); F-18-02 leaves the lot fat, protein and netPriceMultiplier unreadable before the sale',
    );
    await expect(office.getByText(/milk check/i)).toBeVisible();
  });

  test('A cold-chain break shows the spoilage estimate before the player sells or dumps.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    test.fail(
      true,
      'gap: no hours out of range and no spoilage estimate are projected - the tank gauge and dump share have no costed dump-versus-sell choice before the fact; F-18-01 makes the two cold-chain gates contradict, so the graded dump discount never runs at sale',
    );
    await expect(office.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('SCC changes show a cause and a trend, not just a number.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    test.fail(
      true,
      'gap: SCC is one cells/mL number beside a separate mastitis count - there is no tier, no trend chart and no attribution of a change to herd events',
    );
    await expect(office.getByText(/SCC trend/i)).toBeVisible();
  });

  test('Milk and block are both presented as saleable routes with their costs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    test.fail(
      true,
      'gap: there is no milk-versus-block comparison and no block production route with its processing time, fees and storage risk; F-18-05 records that milkAndBlock is a milking gate and that cheese/butter are the real second outputs',
    );
    await expect(office.getByText(/make block/i)).toBeVisible();
  });

  test('A spoiled load cannot silently pay full price.', async ({ page }) => {
    await startFarm(page);
    await dairyDesk(page);
    test.fail(
      true,
      'gap: the dump share is a readout with no price consequence - no spoilage share reduces the published milk value, and dumping happens automatically at Night with no loss preview; F-18-04 prices spoilage from whole days uncollected rather than warm-tank hours',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/spoiled load/i)).toBeVisible();
  });

  test('The same seed produces the same components, SCC and settlement.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        herds: context['herds'],
      });
    };
    const first = await createSession(page.request, { seed: 'ux-milk-scc' });
    const second = await createSession(page.request, { seed: 'ux-milk-scc' });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same milk components and SCC',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('The check preview and the statement show the same lines in the same order; a component with no test reads "not tested", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    test.fail(
      true,
      'gap: there is no check preview or statement, and a missing component reads "Not reported" rather than "not tested" with a provisional stamp and a per-line retest',
    );
    await expect(office.getByText(/not tested/i).first()).toBeVisible();
  });

  test("Volume and money fields are bounded, unit-labelled (°C, lb, cwt, $/cwt), and the volume defaults to the tank's actual contents.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    // Engine authority (stage 4, F-18-03): the grade table is the generic
    // price authority, so the three milk grade labels must be neutral in it.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const schedule = await submitTurn(page.request, sessionId, [
        { name: 'get_quality_schedule', args: { crop: 'corn' } },
      ]);
      const discounts = detailsOf(schedule)['gradeDiscounts'] as Record<
        string,
        number
      >;
      for (const label of ['premium', 'standard', 'utility']) {
        expect(
          discounts[label],
          `the milk grade label "${label}" takes no generic haircut`,
        ).toBe(0);
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      "gap: there is no bounded milk-volume stepper labelled in lb/cwt with a $/cwt price, and nothing defaults it to the tank's actual contents",
    );
    await expect(office.getByText(/cwt/i).first()).toBeVisible();
  });

  test('Sell, block and dump end in a receipt with the spoilage share (or "no spoilage") and the net; none closes on confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    test.fail(
      true,
      'gap: there is no milk sale, block or dump action in the catalog, so no receipt can name the spoilage share and the net - the dump share is only a fact on the desk',
    );
    await expect(office.getByText(/no spoilage/i)).toBeVisible();
  });

  test('At 360 px the statement stacks with no horizontal overflow, controls are 44 px, and axe is clean with the sell dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that a spoiled load cannot settle at full price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    test.fail(
      true,
      'gap: no statement line refuses full price for a spoiled load - the spoilage share never reaches settlement in the dashboard',
    );
    await expect(office.getByText(/full price/i)).toBeVisible();
  });
});
