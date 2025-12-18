/**
 * Script to inspect TestDataSummary sheet
 */

import XLSX from 'xlsx';
import path from 'path';

const testDataPath = path.join(process.cwd(), 'test-data', 'TestData.xlsx');

console.log('='.repeat(60));
console.log('TestDataSummary Inspector');
console.log('='.repeat(60));

try {
  const workbook = XLSX.readFile(testDataPath);
  
  if (workbook.SheetNames.includes('TestDataSummary')) {
    const worksheet = workbook.Sheets['TestDataSummary'];
    const data = XLSX.utils.sheet_to_json(worksheet);
    
    console.log(`Total test cases: ${data.length}\n`);
    
    // Find the test case
    const testCaseID = 'TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS';
    const testCase = data.find((row: any) => row.TestCaseID === testCaseID || row['Test Case ID'] === testCaseID || row.TestCaseName === testCaseID);
    
    if (testCase) {
      console.log(`Found test case:`);
      console.log(JSON.stringify(testCase, null, 2));
    } else {
      console.log(`Test case '${testCaseID}' not found.`);
      console.log('\nAll test cases:');
      data.forEach((row: any, index) => {
        console.log(`\n${index + 1}. Test Case:`);
        console.log(JSON.stringify(row, null, 2));
      });
    }
  } else {
    console.log('TestDataSummary sheet not found');
  }
  
} catch (error) {
  console.error('Error:', error);
}
