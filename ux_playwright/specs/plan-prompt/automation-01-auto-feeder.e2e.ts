import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Auto feeder - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Machinery card in Holdings, an Automation
 * panel on the farm HUD, a nightly "Farm log" entry, and alerts for service
 * due, no power and no rule.
 *
 * Analysis (Partially supported): the Equipment desk now has an
 * installed-automation card with a condition gauge and 10% service marker, kW
 * badge, rule state and labour split, a rule catalogue with a plain-language
 * auto-feeder summary, a nightly farm log and a power panel; but the feeder has
 * no Guided Farm purchase or target-herd flow, no feed-inventory link, no
 * herd-labelled picker, and the asset card's last-run join misses rule-bound
 * nights.
 */
const prompt = loadPrompt('plan-prompt/automation-01-auto-feeder.md');

/** The rule catalogue's own words for the auto-feeder rule. */
const FEEDER_RULE =
  'Delivers daily feed to the bound herd from inventory. With no herd or no feed it does nothing and says why.';

/** Open the Equipment desk, where the Automation card and Power panel live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: /Nightly farm log/ }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, bind, target and service a feeder without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The rule catalogue already explains the feeder in plain words...
    await expect(office.getByText(FEEDER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no feeder asset and no Guided Farm purchase, target-herd or service flow - buy_automation has no catalog chore, so the only path is the Manual tool index',
    );
    await expect(
      office.getByRole('region', { name: /Auto feeder/ }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Buy (an )?auto feeder/ }),
    ).toBeVisible();
  });

  test('Purchasing and servicing show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(FEEDER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no feeder purchase or service dialog exists to preview the capital, annual upkeep, 3 kW load and the 1.5 h saved / 0.5 h kept labour trade before confirmation',
    );
    await expect(office.getByText(/annual upkeep/i)).toBeVisible();
    await expect(office.getByText(/3 kW/)).toBeVisible();
  });

  test('Nightly results and service events appear in the farm log and inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The log is present and honest about being empty...
    await expect(
      office.getByRole('heading', { name: /Nightly farm log \(0\)/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the nightly farm log is empty and no feeder event reaches the inbox - a bound, running feeder can even read "Last run: Not published" because the asset join looks for asset:<id> while rule nights record the rule id',
    );
    await expect(office.getByText(/Auto feeder/)).toBeVisible();
  });

  test('An unbound feeder visibly does nothing rather than feeding every herd.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The rule catalogue states the unbound behaviour in words...
    await expect(office.getByText(/With no herd or no feed it does nothing/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no feeder card with a "no target" state - the rule row prints a raw target id and no herd-labelled picker exists to bind one',
    );
    await expect(office.getByText('No target')).toBeVisible();
  });

  test('A no-op night is labelled as a no-op, not as applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The log's empty state promises a reason for a night that ran nothing...
    await expect(
      office.getByText(/A Night that ran nothing is logged here with its reason/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no no-op night is rendered - the asset card prints the engine reason verbatim instead of the no-op cause, so "applied" and a no-op cannot be told apart on the card',
    );
    await expect(office.getByText(/ran, delivered 0 kg/)).toBeVisible();
  });

  test('Power loss stops the machine and names the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no feeder asset there is no stopped-machine state and no named next action - the power card shows aggregate load only',
    );
    await expect(office.getByText(/Check power/)).toBeVisible();
  });

  test('Condition decay and the 10% service-due alert are visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByText('Automation', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no installed feeder to wear, so no condition gauge with the 10% marker and no service-due alert is rendered on the Guided Farm HUD',
    );
    await expect(
      office.getByRole('progressbar', { name: 'Condition' }),
    ).toBeVisible();
    await expect(office.getByText(/service due at 10%/i)).toBeVisible();
  });

  test('The 40-head minimum and the 20-asset cap are enforced with clear messages.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByText('Automation', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the 40-head gate and the 20-asset cap appear only after a refusal - the buy form shows neither the current head nor "N of 20"',
    );
    await expect(office.getByText(/40 head/)).toBeVisible();
    await expect(office.getByText(/of 20/)).toBeVisible();
  });

  test('The labour saved and still required are shown in the crew panel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    // The crew panel is real, but it carries no automation labour line.
    await expect(
      page.getByText(/employed · wages, skills, and standing duties/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the crew panel has no automation line - the 1.5 h saved and 0.5 h still required live only in the Equipment desk header, and only once an asset exists',
    );
    await expect(page.getByText(/h\/day saved/)).toBeVisible();
    await expect(page.getByText(/h still needed/)).toBeVisible();
  });

  test('Resale removes the asset from NAV and returns cash once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no feeder asset exists, so no resale line, single cash update or NAV removal is shown',
    );
    await expect(office.getByText(/resale/i).first()).toBeVisible();
    await expect(office.getByText(/NAV/).first()).toBeVisible();
  });

  test('The card shows condition, power, rule, target and last outcome as text, and a no-op is never labelled applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(FEEDER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no feeder card with condition, power, rule, target and last outcome as text - the Controllers list shows a bare id with a "No rule" badge while the installed slice can show the same asset bound',
    );
    await expect(
      office.getByRole('article', { name: /Automation asset/ }).first(),
    ).toBeVisible();
  });

  test('Buy, bind and service dialogs show cash before -> after and the labour trade (1.5 h saved, 0.5 h kept) before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(FEEDER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no buy, bind or service dialog carries a cash before -> after line or the labour trade; the bind form is the generic set_automation schema',
    );
    await expect(office.getByText(/cash before/i)).toBeVisible();
    await expect(office.getByText(/1\.5 h saved/)).toBeVisible();
  });

  test('Nightly outcomes end on an in-log receipt line and reach the inbox when something did not run.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: /Nightly farm log/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no nightly outcome line exists for the feeder and nothing reaches the inbox; the log is empty and the engine reason is not parsed into a receipt.',
    );
    await expect(office.getByText(/Day \d+ · Auto feeder/)).toBeVisible();
  });

  test('The herd picker shows human labels; no raw rule name or asset id appears on a player surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The plain-language summary is there...
    await expect(office.getByText(FEEDER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the rule row prints the raw engine kind (auto_feeder) in monospace and "target <id>"; there is no herd picker with head and pen labels',
    );
    await expect(
      office.getByRole('combobox', { name: /herd/i }),
    ).toBeVisible();
  });

  test('A test would fail if an unbound feeder fed any herd or if power loss stopped being reported.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no feeder and no unbound state to exercise, and power loss is only an aggregate line, so neither invariant can be proven.',
    );
    await expect(office.getByText(/did not run: no power/)).toBeVisible();
  });
});
