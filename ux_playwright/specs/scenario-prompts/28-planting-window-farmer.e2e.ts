import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Planting-window farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Planting desk with Window, Fields, Damage,
 * Insurance and Season tabs; the weather strip; the field card's planting
 * window; suggestion cards ("Soil is 2°C below the corn gate - the forecast
 * warms in 3 days"); journal lines and inbox alerts.
 *
 * Analysis (Partially supported): planting already carries honest context (a
 * soil-temperature gate, catalog planting and optimum windows, the engine's
 * stand and replant verdict, an insurance claim wizard and acreage filing),
 * but there is no Planting desk or window chart, the insurance deadline is
 * explicitly "not published to this view", a queued order's seed state and a
 * replant verb are missing, and no frost gate protects grain planting.
 *
 * Results (prompt_results/agent-readiness-v6/planting-window-farmer):
 * partially functional; findings 0 high open, 0 medium open, 1 low -
 * get_replant_advice still lets a caller crop override the stand's crop
 * (F28-A); V28-01 (final-planting override) and V28-02 (caller planting
 * day/rain) are re-verified resolved. Verified: the planting yield slope and
 * soil-temperature gate are consumed at planting acceptance, frost is a
 * persisted-state gate, final-planting coverage derives from the published
 * date, March-based run days convert to January-based insurance dates,
 * prevented planting needs a policy, active event and filed acreage, and heat
 * at flowering reaches yield and grade.
 */
const prompt = loadPrompt('scenario-prompts/28-planting-window-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The window card shows soil temperature against the crop gate, GDD remaining, final planting date and insurance deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided season' }).click();
    await expect(office.getByText('Crop season').first()).toBeVisible();
    test.fail(
      true,
      'gap: the season wizard previews a planting window only after an operation is picked, and no card compares soil temperature to the crop gate or shows remaining GDD, the final planting date and the insurance deadline together; results stage 2 verifies the calibrated per-crop soil-temperature gate is enforced at planting acceptance, the calibrated planting yield slope is consumed at completion, the final-planting date drives coverage and the void factor, and the RMA sales-closing deadline is published in namedDeadlines',
    );
    await expect(
      office.getByRole('region', { name: /^Planting window$/ }),
    ).toBeVisible();
    await expect(office.getByText(/final planting/i).first()).toBeVisible();
  });

  test('March-based run days and January-based insurance dates are both labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/^Day \d+ ·/)).toBeVisible();
    test.fail(
      true,
      'gap: the run day is printed once, March-based only; no January-based insurance date or basis label appears anywhere',
    );
    await expect(office.getByText(/January-based/).first()).toBeVisible();
  });

  test('A queued planting order consumes no seed until it activates, and activation consumes it once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: work orders live in the Crew tray with no seed-consumption chip that flips from "seed not consumed" to consumed on activation, and no reconciliation against the seed inventory',
    );
    await expect(page.getByText(/seed not consumed/i).first()).toBeVisible();
  });

  test('Replant advice is computed from the persisted stand, not from typed planting day or rainfall.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Stand & replant').first()).toBeVisible();
    test.fail(
      true,
      'gap: the stand card gives the engine replant verdict from persisted stand values but shows no replant cost or expected gain, and no side-by-side economics; results F28-A verifies get_replant_advice reads plantingDay, crustRain48hMm and emergedPlantsPerAcre from the stand (caller plantingDay/rain are echoed ignored) but still lets a caller crop override the stand crop id for the trigger table',
    );
    await expect(office.getByText(/replant cost/i).first()).toBeVisible();
    await expect(office.getByText(/from the stand|stand data/i).first()).toBeVisible();
  });

  test('Frost-tender crops show the frost gate before planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop catalog').first()).toBeVisible();
    test.fail(
      true,
      'gap: no crop catalog entry or plant dialog shows a frost gate or frost-tender override before planting; results stage 2 verifies frostPlantingGate reads persisted field/crop/frost state, blocks or overrides a FROST_TENDER_CROPS crop with a consequence, and is wired into the planting work-order path',
    );
    await expect(office.getByText(/frost-tender/).first()).toBeVisible();
    await expect(office.getByText(/override/i).first()).toBeVisible();
  });

  test('Insurance enrollment and acreage filing show their deadlines and coverage state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Money desk has no insurance enrollment or acreage-filing card showing deadlines and coverage state; policies appear only as records',
    );
    await expect(
      office.getByRole('region', { name: /^Insurance$/ }),
    ).toBeVisible();
  });

  test('Prevented planting requires a policy, an active event and filed acreage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no prevented-planting eligibility panel; the claim tool exists with no visible policy, active-event or filed-acreage preconditions',
    );
    await expect(
      office.getByRole('region', { name: /^Prevented planting$/ }),
    ).toBeVisible();
  });

  test('Heat at flowering shows predicted and actual flowering and the yield effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no flowering panel shows the predicted date, the heat risk, the actual result or the yield effect',
    );
    await expect(
      office.getByRole('region', { name: /^Flowering$/ }),
    ).toBeVisible();
  });

  test('The season separates on-time and late fields with their costs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no season view separates on-time from late-planted fields, so their yield and replant costs cannot be compared',
    );
    await expect(
      office.getByRole('region', { name: /^Season comparison$/ }),
    ).toBeVisible();
  });

  test('No raw field, order or tool id is shown on the Planting desk; ids live only in the queue disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByLabel('Search field records')).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists raw record ids in the open (mono ids in the field records list), with no queue disclosure to hide them',
    );
    await noEngineIds(page);
  });

  test('Seed units, intended day and policy fields are bounded, unit-labelled and defaulted where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop catalog').first()).toBeVisible();
    test.fail(
      true,
      'gap: the desk has no seed-units stepper, intended-planting-day field or policy picker; those inputs exist only inside the plant form',
    );
    await expect(office.getByText(/seed units/i).first()).toBeVisible();
  });

  test('The plant and insurance dialogs show the window and coverage state next to the choice, and end on an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the plant dialog shows no planting-window position or insurance/coverage state beside the choice, and it has no in-dialog receipt stage with a repeat action',
    );
    const plant = office.getByRole('button', { name: /^Plant / }).first();
    if (await plant.isEnabled().catch(() => false)) {
      await plant.click();
      const action = page
        .getByRole('dialog')
        .filter({ has: page.getByRole('button', { name: 'Review' }) });
      await expect(action.getByText(/planting window/i).first()).toBeVisible();
    } else {
      await expect(office.getByText(/planting window/i).first()).toBeVisible();
    }
  });

  test('A test names the behaviour: a queued order consumes no seed until activation, and activation consumes it exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no seed-consumption accounting is exposed - the queue shows order states but never seed not yet consumed versus consumed exactly once; results stage 3 verifies seed is consumed at planting completion from inventory, not at proposal, and requireSeedInventoryForPlantOrder resolves the seed lot from state, so a queued order that never activates cannot consume twice',
    );
    await expect(page.getByText(/seed not consumed/i).first()).toBeVisible();
  });

  test('The Planting desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Planting desk and no field card to return focus to; axe and 360 px are checked on the Field desk dialog instead',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /^Planting window$/ }),
    ).toBeVisible();
  });
});
