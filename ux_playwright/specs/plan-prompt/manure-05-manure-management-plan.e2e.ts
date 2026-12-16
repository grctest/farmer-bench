import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  noEngineIds,
  noOverflow360,
  noRawCodes,
} from '../../support/probes.ts';

/**
 * Manure management plan - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Compliance card in the Manure hub; a
 * milestone suggestion "Your herd is nearing the MMP threshold"; an inbox card
 * for filing and payment deadlines.
 *
 * Analysis (Partially supported): the Compliance tab is a real MMP card with a
 * filing chip, an AU meter against the 500 threshold, fee and penalty lines,
 * deadlines and a file action, and the hub adds notices, a pollution rider and
 * penalty history; but the AU count is the last filing's snapshot rather than
 * the current herd, the fee quote and construction-review notice are declared
 * unpublished, the vault is a count, and the meter's copy leaks the tool name
 * `get_mmp_status`.
 *
 * Results (prompt_results/entity-readiness/manure/management-plan): partially
 * functional; seed 42, realism_v1, 365 days, runtime not re-probed; 4 stages
 * fully functional and 5 partial (1, 4, 5, 8, 9); findings 2 medium, 3 low -
 * land return has no spreader capacity or cost (MMP-01), the late penalty is
 * priced from the last filed capacity (MMP-02), the 500-AU boundary disagrees
 * with the published wording (MMP-03) and NAV subtracts paid filing fees as a
 * liability (MMP-04).
 */
const prompt = loadPrompt('plan-prompt/manure-05-manure-management-plan.md');

/** Open the Manure hub on its Compliance section. */
async function complianceTab(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Manure');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Manure desk' }),
  ).toBeVisible();
  await office.getByRole('tab', { name: 'Compliance' }).click();
  await expect(
    office.getByRole('tabpanel', { name: 'Compliance' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see whether an MMP is required and why.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    // The filing chip is a real, worded status.
    await expect(
      office.getByText(/^MMP (not )?filed$/),
    ).toBeVisible();
    // Engine authority (stage 1): the status tool publishes the classification
    // and the AU it derives from facilities, storage and herds.
    const { sessionId } = await createSession(page.request);
    try {
      const mmp = await submitTurn(page.request, sessionId, [
        { name: 'get_mmp_status', args: {} },
      ]);
      expect(mmp.ok, `get_mmp_status answers: ${mmp.code}`).toBe(true);
      const published = JSON.stringify(mmp);
      expect(published, 'the classification is published').toMatch(
        /mmp_required|safo_exempt/,
      );
      expect(published, 'the animal units are published').toMatch(
        /animalUnits/i,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the card shows MMP filed / not filed and an AU figure, but never a required or exempt verdict with a sentence of why - with no filing the farm cannot be classified (manure-desk.tsx:737-740)',
    );
    await expect(office.getByText(/MMP required|SAFO exempt/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The AU meter shows progress toward the threshold before it is crossed.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    // The honest absence is the supported part.
    await expect(office.getByText(/AU not published/)).toBeVisible();
    test.fail(
      true,
      'gap: animal units are not published for a farm with no filing - AU is the last filing snapshot (manure-desk.tsx:737-740), not the current herds plus storage (manure-management.ts:48-59); MMP-02 shows the Night late penalty uses that same stale filed capacity',
    );
    await expect(
      office.getByRole('progressbar', { name: /Animal units/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The initial fee, annual fee range and late penalty are explained in plain language.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    await expect(office.getByText('Initial filing fee')).toBeVisible();
    await expect(office.getByText('Annual fee')).toBeVisible();
    await expect(office.getByText('Late penalty')).toBeVisible();
    test.fail(
      true,
      'gap: the late penalty is shown only as a charged amount and the fee quote is punted to a tool - the 10% rate and the annual fee minimum-to-cap range are never stated (manure-desk.tsx:774-798)',
    );
    await expect(office.getByText(/10%/)).toBeVisible({ timeout: 2_000 });
  });

  test('Filing and paying each post once and leave a receipt in the vault.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    await expect(
      office.getByRole('button', { name: 'Prepare / file MMP' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the vault counts application records and a retain-through year, but no receipt id or settlement line proves a filing or payment posted once, and there is no pay action; MMP-04 adds that NAV subtracts the already-paid filing fee as a liability for the five-year retention window',
    );
    await expect(office.getByText(/receipt/i)).toBeVisible({ timeout: 2_000 });
  });

  test('A missed deadline produces a specific penalty and a next action.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    await expect(office.getByText(/Annual update:/)).toBeVisible();
    await expect(office.getByText('Late penalty')).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Prepare / file MMP' }),
    ).toBeVisible();
  });

  test('Five-year record retention is visible per document.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    await expect(office.getByText(/retain through year/i)).toBeVisible();
    test.fail(
      true,
      'gap: the vault states one aggregate retain-through year; no per-document retention badge exists (manure-desk.tsx:837-847)',
    );
    await expect(office.getByRole('row', { name: /retain/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A construction-review notice has a filing action, not just a warning.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    await expect(office.getByText(/construction review/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: construction review is only a not-published note (manure-desk.tsx:843-846) - there is no notice card and no filing action for it, though the engine enforces 1,000 AU with a $250 penalty and file_report accepts construction_review',
    );
    await expect(
      office.getByRole('button', { name: /construction/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("No raw tool name, receipt id or storage id appears on the status card or the filing form; ids live only in the vault's detail.", async ({
    page,
  }) => {
    const office = await complianceTab(page);
    test.fail(
      true,
      'gap: a raw tool name is player copy - "Animal units are not published in this desk - get_mmp_status quotes effective AU, fees and classification" (manure-plan.ts:280-282)',
    );
    await noRawCodes(page);
    await noEngineIds(page);
    await expect(office.getByText(/get_mmp_status/)).toHaveCount(0);
  });

  test('The filing fee, its min-max range and the late penalty are shown before filing, and the annual fee is labelled an estimate until the receipt settles it.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    await office.getByRole('button', { name: 'Prepare / file MMP' }).click();
    const dialog = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(dialog.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the filing dialog shows no fee, min-max range or late penalty, and the annual fee is never labelled an estimate',
    );
    await expect(dialog.getByText(/10%/)).toBeVisible({ timeout: 2_000 });
    await expect(dialog.getByText(/estimate/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Filing and paying each end in an in-dialog receipt with the fee charged and the next deadline.', async ({
    page,
  }) => {
    const office = await complianceTab(page);
    await office.getByRole('button', { name: 'Prepare / file MMP' }).click();
    const dialog = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await dialog.getByRole('button', { name: 'Review' }).click();
    await expect(
      dialog.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic filing receipt has no fee charged or next-deadline line, and no payment receipt exists at all',
    );
    await expect(dialog.getByText(/next deadline/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The 360 px panel stacks with no horizontal overflow and the vault table stays inside its own scroll region.', async ({
    page,
  }) => {
    await complianceTab(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the vault is a single paragraph, not a table inside its own scroll region (manure-desk.tsx:837-847)',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('table', { name: /vault/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
