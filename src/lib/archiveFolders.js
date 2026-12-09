// The folders a filed document can go in. `threads.archive_folder` in the
// database holds the key — these ids must match the CHECK constraint in
// supabase_archive_folders_update.sql exactly.
//
// ARCHIVE_FOLDER_ORDER is what residents can choose from (the filing dropdown
// and the folder chips). ARCHIVE_FOLDERS also keeps labels for folders that were
// retired, so any older document filed there still shows its folder name.
export const ARCHIVE_FOLDER_ORDER = [
  'budgets_financials',
  'special_assessments',
  'governing_documents',
  'owner_forms_letters',
];

export const ARCHIVE_FOLDERS = {
  budgets_financials: { label: 'Budgets & Financials' },
  special_assessments: { label: 'Special Assessments' },
  governing_documents: { label: 'Governing Documents' },
  owner_forms_letters: { label: 'Forms & Letters' },
  // Retired from the list; kept so existing documents still show a folder name.
  board_meetings: { label: 'Board Meetings' },
  inspections_safety: { label: 'Inspections & Safety' },
  contracts_vendors: { label: 'Contracts & Vendors' },
  building_budgeting: { label: 'Building Budgeting' },
  balance_sheets: { label: 'Balance Sheets' },
  code_related: { label: 'Code Related' },
};
