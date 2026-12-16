import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flower field zones - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a flower field card with a "Cut board";
 * per-zone bloom chips; a cooler and grader card; bunch-lot cards in the inbox
 * after each cut.
 *
 * Analysis (Partially supported): the engine runs repeat-cut flowers per zone
 * (a cut-indexed lot id, a per-zone cut counter, a final-cut rule) and the
 * dashboard shows whole-field cut progress plus a capable florist bench with
 * grades, vase life, cooler facts and a sale gate; but there is no cut board,
 * no per-zone pips or parity rule, no bloom chips, no bunch-lot card after a
 * cut, and the flower cut status alert is not even listed in its own tool
 * description.
 *
 * Results (prompt_results/entity-readiness/land/field-zones): partially
 * ready; stages 1-12 audited, 10 functional, 1 partially functional (7) and
 * 1 not verifiable (12); findings 2 medium, 3 low - zone planting hardcodes a
 * soil-class multiplier of 1 (FZ-01) and zone soil writes never roll up into
 * the field soil or the NAV bucket (FZ-02).
 */
const prompt = loadPrompt('plan-prompt/land-09-flower-field-zones.md');

/** Open the Field desk, the closest surface for a flower field and its zones. */
async function fieldDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk' }),
  ).toBeVisible();
  return office;
}

/** Open the Processing desk, where the florist bench and flower lots live. */
async function processingDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Processing');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('region', { name: 'Florist bench' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can plant, cut, grade and sell flower zones without reading JSON or a tool name.', async ({
    page,
  }) => {
    await processingDesk(page);
    test.fail(
      true,
      'gap: the cut is a generic harvest - harvest_field carries the whole-field cut (crop-completion.ts:1413-1630) and zone cuts go through zones[] text args (field-work.ts:215-282); no flower-specific form shows the zone, cut number, stems or parity state',
    );
    await expect(
      page.getByRole('region', { name: /cut board/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Each zone shows its own cut counter and the parity rule is explained.', async ({
    page,
  }) => {
    await fieldDesk(page);
    // Engine authority (stages 1 and 10): zone rows and their bounded yield
    // potential are published even though the cut counter is not.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status', args: { include_zones: true } },
      ]);
      expect(status.ok, `get_field_status answers: ${status.code}`).toBe(true);
      const published = JSON.stringify(status.results[0]?.details);
      expect(published, 'zone rows are published').toMatch(/zones?/);
      for (const match of published.matchAll(/"yieldPotentialPct":\s*(\d+(?:\.\d+)?)/g)) {
        expect(Number(match[1])).toBeGreaterThanOrEqual(0);
        expect(Number(match[1])).toBeLessThanOrEqual(200);
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the cut counter is invisible - the engine keeps it per zone (crop-zones.ts:1445-1490) while the UI shows one whole-field number (field-stand-card.tsx:577-582), and nothing models the parity pause',
    );
    await expect(page.getByText(/cut \d of 4|parity/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Flower lots are counted in bunches and stems, never bushels.', async ({
    page,
  }) => {
    const office = await processingDesk(page);
    // The bench is the flower-lot surface, with a grade mix and lot rows.
    await expect(office.getByText('Florist bench', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the cut form still comes from the generic harvest inputs (action-catalog.ts:260-266) - the bushel cap and moisture test are not removed from a flower cut, even though FLOWER_BUNCH_ONLY explains the rule',
    );
    await expect(office.getByText(/bunch/i).first()).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/stems/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Every lot ID is unique and shows its zone and cut.', async ({
    page,
  }) => {
    await processingDesk(page);
    test.fail(
      true,
      'gap: the engine mints L-{field}-{zone}-{crop}-Y{year}-cutN (crop-zones.ts:1406-1410), but no lot card is tied to the cut that made it and the FLW-Z3-C2 receipt never appears in the inbox',
    );
    await expect(page.getByText(/FLW-Z\d-C\d/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("A cull from one zone cannot be sold as another zone's grade a.", async ({
    page,
  }) => {
    const office = await processingDesk(page);
    await expect(office.getByRole('region', { name: 'Florist bench' })).toBeVisible();
    test.fail(
      true,
      'gap: grade is engine-derived from the persisted flower-quality snapshot (storage.ts:1854), but there is no per-zone grade form and no cull relabel guard in the UI; FZ-01 also prices a zoned stand with a class multiplier of 1, so a zone grade is not class-honest',
    );
    await expect(office.getByText(/cull/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A lagging zone stays visible in the field view.', async ({ page }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: all flower rows are enterprises and lots (florist-bench.tsx:53-72) - no per-zone mini-cards exist, so a lagging zone cannot stay on screen, and FZ-02 keeps divergent zone soil out of the field rollup and NAV',
    );
    await expect(page.getByText(/lagging zone/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Rain, frost or heat refusal is specific and offers a next step.', async ({
    page,
  }) => {
    const harvest = await openAction(page, 'Harvest a field');
    await expect(harvest.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no weather-gated cut refusal names rain, frost or heat and offers the next valid action - refusals arrive as a bare result code',
    );
    await expect(
      harvest.getByRole('region', { name: /cut refused/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Four cuts per zone can be completed and the season summary reconciles.', async ({
    page,
  }) => {
    await processingDesk(page);
    test.fail(
      true,
      'gap: no four-cut counter exists and no season summary reconciles stems, grade mix, revenue and cost by zone and cut',
    );
    await expect(page.getByText(/season summary/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The cut board, grade form and sale form share one shell, and no lot id is typed by the player - it is generated and shown read-only.', async ({
    page,
  }) => {
    await processingDesk(page);
    test.fail(
      true,
      'gap: no cut board, grade form or sale form exists to share a shell; lot ids are never generated for flower cuts in the UI',
    );
    await expect(page.getByRole('region', { name: /grade form/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test("Stems and bunches are bounded whole numbers with units, and a lot's value is labelled `estimate` until grading mints it.", async ({
    page,
  }) => {
    const harvest = await openAction(page, 'Harvest a field');
    await expect(harvest.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no bounded stems or bunches input exists, and no lot value is labelled estimate pending grading',
    );
    await expect(harvest.getByText(/estimate/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test("Each cut and sale ends in a receipt, and a cull never carries another zone's grade.", async ({
    page,
  }) => {
    const harvest = await openAction(page, 'Harvest a field');
    await harvest.getByRole('button', { name: 'Review' }).click();
    await expect(
      harvest.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      "gap: no cut receipt names the zone, cut, stems, grade and minted lot, so the cull-vs-grade-a guarantee is not shown",
    );
    await expect(
      harvest.getByText(/cull.*grade a|grade a.*cull/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("360 px has no horizontal overflow, axe is clean for serious/critical, and a test names \"a zone's cull cannot be sold as another zone's grade a\".", async ({
    page,
  }) => {
    await processingDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no cut board or lot list to reflow, and the named cull scenario has no surface or test',
    );
    await expect(page.getByText(/cull/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });
});
