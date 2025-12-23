import { test, expect } from '@playwright/test';
import { TestDataManager } from '../test-data/test-data-manager.js';
import type { ParsedTestData } from '../test-data/test-data.interface.js';
import { DatabaseUtility } from '../utils/database-utility.js';
import { HangfireDashboard } from '../UIPages/hangfire-utility.js';
import { LoginPage } from '../UIPages/login-page.js';
import { LookupPage } from '../UIPages/lookup-page.js';
import { AccountViewPage } from '../UIPages/account-view-page.js';
import path from 'path';
import { WorkQueuePage } from '../UIPages/work-queue-page.js';

/**
 * Test: TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS
 * Converted from C# Selenium test
 * 
 * This test validates:
 * - Confirmed Move trigger with Carfax, Cleanlist, and Locator
 * - Business rules for Confirmed Moves and DNS
 * - Work Queue validations for MVR and Ebay
 */

test.describe('AMS Smoke Tests', () => {
  
  test('TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS', async ({ page }) => {
    // Initialize test data from Excel file
    const testCaseID = 'TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS';
    const testDataPath = process.env.TEST_DATA_PATH || path.join(process.cwd(), 'test-data', 'TestData.xlsx');
    
    TestDataManager.initialize(testDataPath, testCaseID);
    const testData: ParsedTestData = TestDataManager.loadDataRow(1); // Load first row
    
    // Configuration from environment variables (migrated from app.config)
    const config = {
      baseURL: process.env.AMS_URL!,
      username: process.env.AMS_USERNAME!,
      password: process.env.AMS_PASSWORD!,
      database: process.env.LMSDB!,
      apiEndpoint: process.env.API_NFS_ENDPOINT!,
      apiVersion: process.env.API_VERSION!,
    };
    
    try {
      // Step 1: Database setup - Insert test data into LMS staging tables
      // This creates:
      // - StagingVINContractDetails (VIN, account, registration info)
      // - StagingDebtorDetails (debtor personal information)
      // - StagingSecuredPartyDetails (lender information)
      console.log('Step 1: Update DB LMS Staging table');
      await DatabaseUtility.insertStagingData(testData);
      console.log('✓ Database staging table updated successfully');
      
      // Step 2: Login to AMS Dashboard (equivalent to AMSDashBoardLogin)
      console.log('Step 2: Login to AMS Dashboard');
      await LoginPage.login(page, config.baseURL, config.username, config.password);

      
      // Step 3: Update Auto Assign False PPSA True (equivalent to update_Auto_Assign_False_PPSA_True)
      console.log('Step 3: Update Auto Assign False, PPSA True');
      await DatabaseUtility.updateClientConfiguration(false, true, testData.corporationName);
      console.log('✓ Client configuration updated successfully');
      
      // Step 3a: Initialize source schedules for Hangfire jobs
      console.log('Step 3a: Initialize source schedules');
      await DatabaseUtility.updateSourceSchedule('initialize', 1, 1, 1);
      await DatabaseUtility.updateSourceSchedule('initialize_Reports', 1, 1, 1);
      await DatabaseUtility.updateSourceSchedule('initialize_WQReports', 1, 1, 1);
      
      // Step 3b: Trigger Hangfire job to insert staging active liens
      console.log('Step 3b: Trigger InsertStagingActiveLiensToLMS job');
      await HangfireDashboard.triggerInsertStagingActiveLiensJob(page);
      
      // Step 3c: Update source schedulers for Carfax, Cleanlist, Locator
      console.log('Step 3c: Update source schedulers (Carfax, Cleanlist, Locator)');
      await DatabaseUtility.updateSourceSchedule('sourceScheduler', -2, 4, 7); // Carfax
      await DatabaseUtility.updateSourceSchedule('sourceScheduler', -2, 5, 8); // Cleanlist
      await DatabaseUtility.updateSourceSchedule('sourceScheduler', -2, 6, 9); // Locator
      
      // Step 3d: Trigger Hangfire job to check schedules
      console.log('Step 3d: Trigger CheckSchedules job');
      await HangfireDashboard.triggerCheckSchedulesJob(page);
      console.log('✓ Source schedules initialized and jobs triggered');
      
      // Step 4: Process AMS Inbound Files 
      console.log('Step 4: Process AMS Inbound Files with Carfax, Cleanlist, Locator');
      const { FileDownloadUtility } = await import('../UIPages/file-download-utility.js');
      await FileDownloadUtility.downloadLatestFile(page, 'Carfax', 'Outbound');
      await FileDownloadUtility.downloadLatestFile(page, 'CleanList', 'Outbound');
      await FileDownloadUtility.downloadLatestFile(page, 'Locator', 'Outbound');
      console.log(`✓ Downloaded Outbound files for Carfax, CleanList, Locator`);
      
      // Create and upload Carfax Inbound file
      const { csvFileUtility } = await import('../utils/csv-file-utility.js');
      // Sync generated VINs to csvFileUtility.VinRepo for Carfax processing
      csvFileUtility.VinRepo = [...DatabaseUtility.vinRepo];
      await csvFileUtility.createAndUploadCarfaxInboundFile(page, 'MVR');
      console.log(`✓ Created and uploaded Carfax Inbound file`);
      // Create and upload CleanList Inbound file
      await csvFileUtility.createAndUploadCleanlistInboundFile(page, 'NO_NCOA_PCOA');
      console.log(`✓ Created and uploaded CleanList Inbound file`);
      
      // Create and upload Locator Inbound file
      await csvFileUtility.createAndUploadLocatorInboundFile(page, 'Ebay');
      console.log(`✓ Created and uploaded Locator Inbound file`);
      
      // Step 4a: Update source schedulers to process inbound files
      console.log('Step 4a: Update source schedulers to process inbound files');
      await DatabaseUtility.updateSourceSchedule('sourceScheduler', -2, 4, 1); // Carfax Inbound
            await DatabaseUtility.updateSourceSchedule('sourceScheduler', -2, 5, 3); // CleanList Inbound
      await DatabaseUtility.updateSourceSchedule('sourceScheduler', -2, 6, 4); // Locator Inbound
      
      // Step 4b: Trigger Hangfire job to check schedules
      console.log('Step 4b: Trigger CheckSchedules job to process inbound files');
      await HangfireDashboard.triggerCheckSchedulesJob(page);
      console.log('✓ Inbound files processing triggered');
      
      // Step 4c: Update report schedulers
      console.log('Step 4c: Update report schedulers');
      await DatabaseUtility.updateSourceSchedule('ReportScheduler', -2, 2, 1); // DNS Report
      await DatabaseUtility.updateSourceSchedule('ReportScheduler', -2, 1, 1); // Main Report
      
      // Step 4d: Trigger Hangfire job to check schedules for reports
      console.log('Step 4d: Trigger CheckSchedules job for reports');
      await HangfireDashboard.triggerCheckSchedulesJob(page);
      
      // Step 4e: Update work queue schedulers
      console.log('Step 4e: Update work queue schedulers');
      await DatabaseUtility.updateSourceSchedule('WQScheduler', -2, 1, 1); // WQ Scheduler 1
      await DatabaseUtility.updateSourceSchedule('WQScheduler', -2, 2, 1); // WQ Scheduler 2
      
      // Step 4f: Trigger Hangfire job to check schedules for work queues
      console.log('Step 4f: Trigger CheckSchedules job for work queues');
      await HangfireDashboard.triggerCheckSchedulesJob(page);
      
      // Step 4g: Update DNS work queue schedulers
      console.log('Step 4g: Update DNS work queue schedulers');
      await DatabaseUtility.updateSourceSchedule('WQDNSScheduler', -5, 1, 3); // DNS WQ Scheduler 1
      await DatabaseUtility.updateSourceSchedule('WQDNSScheduler', -5, 2, 3); // DNS WQ Scheduler 2
      
      // Step 4h: Trigger Hangfire job to check schedules for DNS queues
      console.log('Step 4h: Trigger CheckSchedules job for DNS work queues');
      await HangfireDashboard.triggerCheckSchedulesJob(page);
      console.log('✓ All schedules triggered and processed');
      
      // Step 5: Validate Account View Business Rules - Confirmed Move
      console.log('Step 5: Validate AV Business Rules - Confirmed Move');
      // Use the first VIN from csvFileUtility.VinRepo for lookup
      await LookupPage.lookupByVIN(page, csvFileUtility.VinRepo[0]);
      // Step 2: Validate Account View for Confirmed Move (MVR)
      await AccountViewPage.accountViewValidation(page, 'confirmed', 'MVR');
       await AccountViewPage.accountViewValidation(page, 'dns', 'EBAY');
      
      console.log(`  Account: ${testData.accountNumber}, VIN: ${testData.vin}`);
      
      // Step 6: Validate Account View Business Rules - DNS
      console.log('Step 6: Validate WQ Business Rules');
      await WorkQueuePage.validateAccountInWorkQueue(page,  DatabaseUtility.accountRepo[0]);
     
      
      // Step 7: Switch to Confirmed Moves Work Queue Tab
      console.log('Step 7: Switch to Confirmed Moves WQ Tab');
      await page.locator('//span[contains(text(),"Work Queues")]').click();
      await page.waitForLoadState('networkidle');
      await page.locator('//span[contains(text(),"Confirmed Moves")]').click();
      await page.waitForLoadState('networkidle');
      
      // Step 8: Search for Account Number in Work Queue
      console.log(`Step 8: Search for Account Number: ${testData.accountNumber}`);
      // TODO: Implement account number search
      // await page.locator('[placeholder="Search"]').fill(testData.accountNumber);
      // await page.locator('button:has-text("Search")').click();
      
      // Step 9: Validate Work Queue - MVR_TRUE
      console.log('Step 9: WQ Validation - MVR_TRUE');
      // TODO: Implement WQ validation
      // Verify account appears in Confirmed Moves queue
      // Verify VIN matches: testData.vin
      
      // Step 10: Switch to Daily Monitoring Work Queue Tab
      console.log('Step 10: Switch to Daily Monitoring WQ Tab');
      await page.locator('//span[contains(text(),"Daily Monitoring")]').click();
      await page.waitForLoadState('networkidle');
      
      // Step 11: Search for Account Number in Daily Monitoring
      console.log(`Step 11: WQ Account Number Search: ${testData.accountNumber}`);
      // TODO: Implement account number search (same as step 8)
      
      // Step 12: Validate Work Queue - Ebay_TRUE
      console.log('Step 12: WQ Validation - Ebay_TRUE');
      // TODO: Implement WQ validation
      // Verify account appears in Daily Monitoring queue
      // Debtor Info: ${testData.debtorFN} ${testData.debtorLN_BusinessName}
      
      console.log('Test completed successfully');
      console.log(`Test Data Used: VIN=${testData.vin}, Account=${testData.accountNumber}`);
      
    } catch (error) {
      console.error('Test failed:', error);
      throw error;
    }
  });
  test('WQ_Validation', async ({ page }) => {
    // Initialize test data from Excel file
    const testCaseID = 'TC_AMS_ConfirmedMoveTrigger_CQ_DNS_LVS';
    const testDataPath = process.env.TEST_DATA_PATH || path.join(process.cwd(), 'test-data', 'TestData.xlsx');
    
    TestDataManager.initialize(testDataPath, testCaseID);
    const testData: ParsedTestData = TestDataManager.loadDataRow(1); // Load first row
    
    // Configuration from environment variables (migrated from app.config)
    const config = {
      baseURL: process.env.AMS_URL!,
      username: process.env.AMS_USERNAME!,
      password: process.env.AMS_PASSWORD!,
      database: process.env.LMSDB!,
      apiEndpoint: process.env.API_NFS_ENDPOINT!,
      apiVersion: process.env.API_VERSION!,
    };
    
    try {
      // Step 1: Login to AMS Dashboard (equivalent to AMSDashBoardLogin)
      console.log('Step 1: Login to AMS Dashboard');
      await LoginPage.login(page, config.baseURL, config.username, config.password);
       await WorkQueuePage.validateAccountInWorkQueue(page,'ACC6498293922', 'confirmed');
       await WorkQueuePage.validateWQTriggers(page,'MVR');
      console.log('Test completed successfully');
      
    } catch (error) {
      console.error('Test failed:', error);
      throw error;
    }
  });
  
});

