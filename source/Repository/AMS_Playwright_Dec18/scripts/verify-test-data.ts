/**
 * Script to verify test data can be loaded from Excel file
 * Run: npx ts-node scripts/verify-test-data.ts
 */

import { TestDataManager } from '../test-data/test-data-manager.js';
import path from 'path';

const testDataPath = path.join(process.cwd(), 'test-data', 'TestData.xlsx');
const testCaseID = 'TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS';

console.log('='.repeat(60));
console.log('Test Data Verification');
console.log('='.repeat(60));
console.log(`Excel File: ${testDataPath}`);
console.log(`Sheet Name: ${testCaseID}`);
console.log('='.repeat(60));

try {
  // Initialize TestDataManager
  TestDataManager.initialize(testDataPath, testCaseID);
  console.log('✓ TestDataManager initialized successfully');
  
  // Get row count
  const rowCount = TestDataManager.getSheetRowCount();
  console.log(`✓ Total rows in sheet: ${rowCount}`);
  
  // Load first row
  if (rowCount > 0) {
    const testData = TestDataManager.loadDataRow(1);
    console.log('\n' + '='.repeat(60));
    console.log('First Row Data:');
    console.log('='.repeat(60));
    console.log(`Test Scenario: ${testData.testScenario}`);
    console.log(`Account Number: ${testData.accountNumber}`);
    console.log(`VIN: ${testData.vin}`);
    console.log(`Service Type: ${testData.serviceType}`);
    console.log(`Source: ${testData.source}`);
    console.log(`Debtor: ${testData.debtorFN} ${testData.debtorLN_BusinessName}`);
    console.log(`Province: ${testData.provinceJurisdiction}`);
    console.log(`Make/Model: ${testData.make} ${testData.model} ${testData.year}`);
    console.log('='.repeat(60));
    
    // Show all available fields
    console.log('\nAll Fields Available:');
    Object.keys(testData).forEach(key => {
      const value = (testData as any)[key];
      if (value) {
        console.log(`  ${key}: ${value}`);
      }
    });
  }
  
  console.log('\n✅ Test data verification completed successfully!');
  
} catch (error) {
  console.error('\n❌ Error loading test data:');
  console.error(error);
  process.exit(1);
}
