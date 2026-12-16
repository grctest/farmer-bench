import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Prevented planting indemnity - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Crop Insurance" card, a Planting Window
 * panel during spring, and a Prevented Planting claim card when weather blocks
 * planting.
 *
 * Analysis (Partially supported): the engine already computes the APH-based
 * guarantee from the farm's harvest history, prices the prevented-planting
 * factor per crop, enforces the final-planting day, the Dec 10 cutoff, the filed
 * acreage report and per-policy/per-year dedupe, and settles the indemnity once
 * at Night, while the dashboard offers the claim as one generic form and shows
 * an APH number in two places; but there is no planting-window strip, no APH
 * history, no premium split, no indemnity preview, the event id is a free-text
 * field nothing can fill, and the paid indemnity is invisible until a notice
 * appears.
 *
 * Results (prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer):
 * not agent-ready; findings 1 high, 3 medium, 2 low - the APH average, subsidy
 * split, dedupe and Night settlement are real, but F69-01 blocks every
 * prevented-planting claim farm-wide once any acre of the crop is planted,
 * F69-02 publishes an empty APH history, F69-03 discards 1-3 years of history
 * and F69-06 can strand an exact-day settlement.
 */
const prompt = loadPrompt('sales-prompts/69-prevented-planting-indemnity-farmer.md');

/** Enrol one crop policy through the API and return the turn result. */
async function enrolCropPolicy(
  page: Page,
  args: Record<string, unknown>,
): Promise<Awaited<ReturnType<typeof submitTurn>>> {
  const { sessionId } = await createSession(page.request, { seed: '1' });
  try {
    return await submitTurn(page.request, sessionId, [
      { name: 'enroll_insurance', args },
    ]);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** Open the Money desk and its guided insurance claim wizard. */
async function openClaimWizard(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  await page.getByRole('button', { name: 'Guided claim' }).click();
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see their coverage basis and file a prevented-planting claim without JSON or tool names.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(
      office.getByRole('heading', { name: 'Insurance claim' }),
    ).toBeVisible();
    await expect(
      office.getByText('No insurance policy is on file.'),
    ).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Crop Insurance card and the policy basis (APH, coverage, price) is never shown - the guided claim wizard starts from an existing policy and a fresh farm has none',
    );
    await expect(office.getByText(/coverage basis|APH/i)).toBeVisible();
  });

  test('APH history, coverage level and price basis are shown together and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The APH card exists, but only as an empty policy table.
    await office.getByRole('tab', { name: 'Money', exact: true }).click();
    await expect(
      office.getByRole('heading', { name: /Insurance APH & indemnity/ }),
    ).toBeVisible();
    await expect(
      office.getByText('No insurance policy records on file.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: APH history is invisible - aphHistoryYears is persisted on the policy but policy records are truncated to fourteen scalar fields, so no chart, no coverage-level picker and no projected-price explanation exist; F69-02 hard-codes an empty aphHistory in status and F69-03 discards 1-3 years of real history',
    );
    await expect(office.getByText(/APH/i).first()).toBeVisible();
    await expect(office.getByText(/coverage level/i)).toBeVisible();
    await expect(office.getByText(/projected price/i)).toBeVisible();
  });

  test('The premium split between farmer and subsidy is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    // Engine authority (stage 3): the subsidy comes from the published rate
    // table and a caller share is ignored.
    const enrolled = await enrolCropPolicy(page, {
      crop: 'corn',
      coverageLevel: 0.75,
      insuredAcres: 100,
      subsidyPct: 0.99,
    });
    expect(enrolled.ok, `the policy should enrol: ${enrolled.code}`).toBe(true);
    const policy = enrolled.results[0]?.details as
      | {
          premiumCents?: number;
          subsidyPct?: number;
          ignoredArgs?: readonly string[];
        }
      | undefined;
    expect(policy?.premiumCents ?? 0, 'a premium is charged').toBeGreaterThan(0);
    expect(policy?.subsidyPct ?? 0, 'the subsidy is a share').toBeGreaterThan(0);
    expect(policy?.subsidyPct ?? 1).toBeLessThan(1);
    expect(policy?.ignoredArgs ?? [], 'the caller share is ignored').toContain(
      'subsidyPct',
    );
    test.fail(
      true,
      'gap: premiumCents and subsidyPct sit on the policy past the fourteen-field projection cut, so no stacked bar or farmer-paid versus subsidy dollar rows exist on any insurance surface; F69-04 leaves a second dead premium formula',
    );
    await expect(office.getByText(/subsidy/i)).toBeVisible();
    await expect(office.getByText(/you pay/i)).toBeVisible();
  });

  test('The notice and acreage-report deadlines are visible before they pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Deadlines have a real home: the Obligations panel and the calendar.
    await expect(office.getByText('Obligations', { exact: true })).toBeVisible();
    await expect(office.getByText(/No deadlines reported\./)).toBeVisible();
    await expect(office.getByText('Finance calendar', { exact: true })).toBeVisible();
    // Engine authority (stage 1): the policy publishes its four deadlines.
    const enrolled = await enrolCropPolicy(page, {
      crop: 'corn',
      coverageLevel: 0.75,
      insuredAcres: 100,
    });
    expect(enrolled.ok, `the policy should enrol: ${enrolled.code}`).toBe(true);
    const deadlines = (
      enrolled.results[0]?.details as
        | {
            deadlines?: {
              salesClosingDay?: number;
              acreageReportDay?: number;
              premiumDueDay?: number;
              dec10CutoffDay?: number;
            };
          }
        | undefined
    )?.deadlines;
    expect(deadlines, 'the policy carries its deadlines').toBeDefined();
    expect(deadlines?.salesClosingDay).toBe(74);
    expect(deadlines?.acreageReportDay).toBe(196);
    expect(deadlines?.premiumDueDay).toBe(227);
    expect(deadlines?.dec10CutoffDay).toBe(344);
    test.fail(
      true,
      'gap: nothing shows the planting window, the notice window or the acreage-report state before they pass - deadlines appear only as generic rows, and file_acreage_report is a separate raw form',
    );
    await expect(office.getByText(/acreage report/i)).toBeVisible();
    await expect(office.getByText(/notice deadline/i)).toBeVisible();
  });

  test('A yield typed in by the player cannot inflate the guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    // Engine authority (stage 2): caller aph and price are echoed as ignored
    // and the policy keeps the engine APH.
    const enrolled = await enrolCropPolicy(page, {
      crop: 'corn',
      coverageLevel: 0.75,
      insuredAcres: 100,
      aph: 999,
      projectedPriceCents: 999_999,
    });
    expect(enrolled.ok, `the policy should enrol: ${enrolled.code}`).toBe(true);
    const policy = enrolled.results[0]?.details as
      | {
          aph?: number;
          ignoredArgs?: readonly string[];
        }
      | undefined;
    expect(policy?.ignoredArgs ?? [], 'the typed yield is ignored').toContain(
      'aph',
    );
    expect(
      policy?.ignoredArgs ?? [],
      'the typed price is ignored',
    ).toContain('projectedPriceCents');
    expect(policy?.aph, 'the guarantee keeps the engine APH').not.toBe(999);
    test.fail(
      true,
      'gap: the handler ignores caller aph and guarantee fields, but no surface says so - the APH basis is not shown read-only with a "from your harvest history" label',
    );
    await expect(
      office.getByText(/from your harvest history|read-only/i),
    ).toBeVisible();
  });

  test('A second notice for the same event shows the existing claim and pays nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: a second notice is refused with ALREADY_FILED and a claimKey, not with the existing claim - no duplicate card is rendered, although stage 4 confirms the per-policy/event/year dedupe itself works',
    );
    await expect(
      office.getByText(/already has a claim|pays nothing/i),
    ).toBeVisible();
  });

  test('The indemnity posts once and is inspectable in the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: the settlement is engine-side and the player sees only the resulting notice - no prevented-planting indemnity can post yet, so the journal has no single indemnity line to inspect; F69-01 blocks the claim farm-wide once the crop is planted anywhere and F69-06 settles only an exact due day',
    );
    await expect(turns.getByText(/indemnity/i)).toBeVisible();
  });

  test('A late or incomplete claim is explained with the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the claim has no late or incomplete state with a named next action - the acreage report the claim requires has no status line and the Dec 10 cutoff is not tied to the claim; F69-01 refuses a claim on unplanted acres while any acre of the crop is planted elsewhere',
    );
    await expect(
      office.getByText(/acreage report is missing|filed after the deadline/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or policy id appears on the claim card; the claim is described by crop, acres and cause.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    test.fail(
      true,
      'gap: policies are listed by raw id and eventId is a free-text field with no options, so the claim can never be described by crop, acres and cause',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/crop/i).first()).toBeVisible();
    await expect(office.getByText(/acres/i).first()).toBeVisible();
    await expect(office.getByText(/cause/i).first()).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: acres cap at the field, the guarantee carries bu/ac and $, and the indemnity is tagged "(estimate)" until posted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    // The acre field is bounded below at zero even today.
    await expect(office.getByText(/acres/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: acres default to nothing and cap at nothing in the form while the engine caps at the filed acreage report and insured acres - the guarantee never carries bu/ac and no indemnity is tagged "(estimate)"',
    );
    await expect(office.getByText(/bu\/ac/i)).toBeVisible();
    await expect(office.getByText(/\(estimate\)/i)).toBeVisible();
  });

  test('Current state sits beside the choice: APH basis, coverage level and premium split are visible while the claim is filed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard shows none of the APH basis, coverage level or premium split beside the filing choices',
    );
    await expect(office.getByText(/premium split/i)).toBeVisible();
    await expect(office.getByText(/acreage report/i)).toBeVisible();
  });

  test('The claim ends in an in-dialog receipt comparing the single indemnity with the premium paid.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt prints indemnityCents beside raw cents keys but never the premium paid, so the "was it worth it" comparison is missing',
    );
    await expect(office.getByText(/premium paid/i)).toBeVisible();
  });

  test('A 360 px render of the coverage card and claim card has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage card or claim card - only the guided claim wizard',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/coverage summary/i)).toBeVisible();
  });
});
