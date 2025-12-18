/**
 * Script to inspect Excel file structure
 */

import XLSX from 'xlsx';
import path from 'path';

const testDataPath = path.join(process.cwd(), 'test-data', 'TestData.xlsx');

console.log('='.repeat(60));
console.log('Excel File Inspector');
console.log('='.repeat(60));
console.log(`File: ${testDataPath}`);
console.log('='.repeat(60));

try {
  const workbook = XLSX.readFile(testDataPath);
  
  console.log('\nSheets in workbook:');
  workbook.SheetNames.forEach((name, index) => {
    console.log(`  ${index + 1}. ${name}`);
  });
  
  // Try to load the specific test sheet
  const testSheetName = 'TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS';
  
  if (workbook.SheetNames.includes(testSheetName)) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Sheet: ${testSheetName}`);
    console.log('='.repeat(60));
    
    const worksheet = workbook.Sheets[testSheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    
    console.log(`Total rows: ${data.length}`);
    
    if (data.length > 0) {
      console.log('\nFirst row columns:');
      const firstRow = data[0] as any;
      Object.keys(firstRow).forEach(key => {
        console.log(`  - ${key}: ${firstRow[key]}`);
      });
      
      console.log('\n' + '='.repeat(60));
      console.log('Full First Row Data:');
      console.log('='.repeat(60));
      console.log(JSON.stringify(firstRow, null, 2));
    }
  } else {
    console.log(`\n❌ Sheet '${testSheetName}' not found in workbook`);
  }
  
  console.log('\n✅ Inspection completed successfully!');
  
} catch (error) {
  console.error('\n❌ Error reading Excel file:');
  console.error(error);
  process.exit(1);
}
