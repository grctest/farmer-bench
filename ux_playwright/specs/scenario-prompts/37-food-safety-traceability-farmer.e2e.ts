import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Food-safety and traceability farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Food safety desk, the Herd health card,
 * the Treatment log, the Withdrawal countdown, the Lot passport and the Sale
 * gate banner; suggestion cards ("Lot 14 is clear to sell tomorrow"); journal
 * and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/37-food-safety-traceability-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every blocked sale names the reason, the days remaining and the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale gate lists blocking checks with a status word and sometimes a remedy, but no lot-level refusal links the block to its treatment record',
    );
    const herd = office.getByRole('button', { name: /Open herd page for/ });
    if (await herd.first().isVisible().catch(() => false)) {
      await herd.first().click();
      const gate = office.getByRole('region', { name: 'Sale gate' });
      await expect(gate).toBeVisible();
      await expect(
        gate.getByText(/Blocked|Clear|Check|Not checked/).first(),
      ).toBeVisible();
      await expect(
        gate.getByRole('link', { name: /treatment/i }),
      ).toBeVisible();
    }
  });

  test('The lot passport shows source herd or field, processing steps and inherited withdrawal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot passport shows a source herd or field, processing steps and inherited withdrawal',
    );
    await expect(
      office.getByRole('region', { name: /^Lot passport$/ }),
    ).toBeVisible();
  });

  test('Every outlet enforces the same gates in the same order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no outlet view states the ordered gate checks each outlet enforces, so the same-order promise is not shown',
    );
    await expect(
      office.getByRole('region', { name: /^Outlet gates$/ }),
    ).toBeVisible();
  });

  test("The buyer's test is never previewed as a guaranteed outcome.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the buyer's test appears nowhere as a stable per-lot outcome with an explicit never-previewed rule",
    );
    await expect(
      office.getByRole('region', { name: /^Buyer test$/ }),
    ).toBeVisible();
  });

  test('Missing evidence is priced or surfaced with a rework path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no evidence drawer prices a missing record or offers a rework path',
    );
    await expect(
      office.getByRole('region', { name: /^Evidence drawer$/ }),
    ).toBeVisible();
  });

  test('A rejected lot stays visible with its quarantine state and the next step.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no quarantine state or next step is shown for a rejected lot',
    );
    await expect(
      office.getByRole('region', { name: /^Quarantine$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the safety board, passport or gate; herds, lots and outlets are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk prints raw herd and record ids in the open (mono ids), with no safety board or passport disclosure',
    );
    await noEngineIds(page);
  });

  test('Dose and quantity are bounded by the label and the lot, unit-labelled and defaulted; the scope choice states the head count it affects.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the treatment form is not rendered on the Animals desk with a bounded dose, a unit, a default and a scope toggle stating affected head',
    );
    await expect(
      office.getByRole('region', { name: /^Treatment form$/ }),
    ).toBeVisible();
  });

  test('The withdrawal countdown, quarantine and origin state sit beside every choice, and the seeded buyer test is never previewed as a number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no choice surface carries the withdrawal countdown, quarantine and origin state beside it, and the buyer test is never described as seeded and unpreviewable',
    );
    await expect(
      office.getByRole('region', { name: /^Context beside choice$/ }),
    ).toBeVisible();
  });

  test('A sale ends in an in-dialog receipt, and a test names it: a lot under withdrawal cannot pass the gate and the refusal links to its treatment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sale receipt exists, and a withdrawal refusal does not link to the treatment that caused it',
    );
    await expect(
      office.getByRole('region', { name: /^Sale receipt$/ }),
    ).toBeVisible();
  });
});
