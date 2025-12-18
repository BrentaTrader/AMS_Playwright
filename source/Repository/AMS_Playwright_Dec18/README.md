# AMS Playwright Test Project

TypeScript + Playwright test automation for AMS (Account Management System).

## Project Overview

This project contains a converted Playwright TypeScript test case: `TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS`

Originally converted from C# Selenium automation framework.

## Prerequisites

- Node.js (v18 or later)
- npm

## Installation

```bash
npm install
```

## Configuration

Create a `.env` file in the project root with the following variables:

```env
# AMS Configuration
AMS_URL=http://qa4.ams.dhltd.corp/#/login
AMS_USERNAME=your-username
AMS_PASSWORD=your-password

# Database Configuration (required for test data setup)
DB_LMS_SERVER=MRKREGDBVWQA12.DHLTD.CORP
DB_LMS_DATABASE=LMS_QA4
DB_LMS_USER=LMSQAUser
DB_LMS_PASSWORD=your-db-password
LMSDB=[LMS_QA4]

# Test Data
TEST_DATA_PATH=./test-data/TestData.xlsx
```

**Important:** The test requires database access to insert staging data before running. Ensure you have:
- Network access to the SQL Server
- Valid database credentials in `.env`
- Permissions to insert into staging tables

## Running Tests

```bash
# Verify database connectivity (recommended before running tests)
npm run test-db

# Verify test data loads correctly from Excel
npm run verify-data

# Run all tests
npx playwright test

# Run specific test
npx playwright test ams-confirmed-move

# Run in headed mode (see browser)
npx playwright test --headed

# Run in debug mode
npx playwright test --debug

# Run in UI mode
npx playwright test --ui
```

## Test Structure

```
tests/
  └── ams-confirmed-move.spec.ts  # Main test file for TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS
test-data/
  ├── test-data.interface.ts      # TypeScript interfaces for test data
  ├── test-data-manager.ts        # Excel file reader (if using Excel test data)
  └── test-data.fixtures.ts       # Sample test data fixtures
```

## Test Data Management

This project uses Excel test data files from the C# framework:

**Excel File Location:** `test-data/TestData.xlsx` (copied from AMS_Backup project)

**How it works:**

1. The test initializes TestDataManager with the Excel file and sheet name:
   ```typescript
   import { TestDataManager } from '../test-data/test-data-manager';
   
   const testCaseID = 'TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS';
   TestDataManager.initialize('./test-data/TestData.xlsx', testCaseID);
   const testData = TestDataManager.loadDataRow(1); // Load row 1
   ```

2. The sheet name matches the test case ID (same as C# framework)
3. Each test case has its own sheet in the Excel file
4. Row numbers correspond to different test scenarios

**Test Data Fields:**
- Account information: `accountNumber`, `vin`, `registrationNumber`
- Debtor details: `debtorFN`, `debtorLN_BusinessName`, `debtorAddress`
- Transaction data: `transactionID`, `serviceType`, `source`, `testScenario`
- Dates: `registrationDate`, `expiryDate`, `maturityDate`
- Vehicle: `make`, `model`, `year`, `collateralType`
- Location: `provinceJurisdiction`, `state`, `debtorCity`, `debtorProvince`

See [test-data/test-data.interface.ts](test-data/test-data.interface.ts) for complete field definitions.

**Note:** Excel test data files (*.xlsx) are excluded from git. Each developer should copy TestData.xlsx from the AMS_Backup project or use the provided sample fixtures in [test-data/test-data.fixtures.ts](test-data/test-data.fixtures.ts).

## Test Case: TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS

This test validates:
1. Database staging table update
2. AMS Dashboard login
3. Configuration updates (Auto Assign False, PPSA True)
4. Inbound file processing with Carfax, Cleanlist, and Locator
5. Account View business rules validation for Confirmed Moves
6. Account View business rules validation for DNS
7. Work Queue validations for MVR and Ebay scenarios

## Next Steps

1. **Add environment configuration**: Update `.env` with actual AMS URL and credentials
2. **Complete TODO items** in `tests/ams-confirmed-move.spec.ts`:
   - Database staging table update logic
   - Login selectors (verify with actual AMS login page)
   - Configuration update steps
   - File processing implementation
   - Account View validation logic
   - Work Queue search and validation logic
3. **Add helper functions** as needed for reusable logic
4. **Add test data** management if required

## Viewing Test Reports

After running tests:

```bash
npx playwright show-report
```

## Project Files

- `playwright.config.ts` - Playwright configuration
- `tests/` - Test files
- `package.json` - Node dependencies
- `.gitignore` - Git ignore rules

## Notes

- This is a minimal conversion focusing on one test case
- Additional utilities, helpers, and page objects can be added as needed
- Playwright auto-waits for elements, reducing need for explicit waits
- Use Playwright's codegen for generating selectors: `npx playwright codegen`
