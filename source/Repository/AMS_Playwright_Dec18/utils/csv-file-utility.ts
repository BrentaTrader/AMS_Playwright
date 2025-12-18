import type { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import Client from 'ssh2-sftp-client';

/**
 * Utility for creating and uploading CSV files (Carfax, CleanList, Locator).
 * Migrated from C# csvFileUtility
 */
export class csvFileUtility {
  private static carfaxInboundFileName: string;
  private static carfaxInboundcsvpath: string;
  private static carfaxOutboundcsvpath = './csvfiles/CarfaxOutbound/';
  private static carfaxOutboundFileName: string;
  
  private static cleanlistInboundFileName: string;
  private static cleanlistInboundcsvpath: string;
  private static cleanlistOutboundcsvpath = './csvfiles/CleanListOutbound/';
  private static cleanlistOutboundFileName: string;
  
  private static locatorInboundFileName: string;
  private static locatorInboundcsvpath: string;
  private static locatorOutboundcsvpath = './csvfiles/LocatorOutbound/';
  private static locatorOutboundFileName: string;

  /**
   * Create and upload Carfax Inbound file based on scenario
   * @param page Playwright Page object
   * @param scenario Test scenario name
   */
  static async createAndUploadCarfaxInboundFile(page: Page, scenario: string): Promise<void> {
    // Step 1: Generate Carfax Inbound filename
    this.generateCarfaxInboundcsvFileName();
    
    // Step 2: Create Carfax Inbound CSV file with headers
    this.generateCarfaxcsvInboundFile();
    
    // Step 3: Add all row details to Carfax Inbound file based on scenario
    this.addAllrowdetailstoCarfaxInboundfile(scenario);
    
    // Step 4: Upload Carfax Inbound file to SFTP
    await this.uploadCarfaxInboundfile();
  }
  
  /**
   * Generate Carfax Inbound CSV filename with timestamp
   */
  private static generateCarfaxInboundcsvFileName(): void {
    const now = new Date();
    const timestamp = now.getFullYear() + 
      (now.getMonth() + 1).toString().padStart(2, '0') + 
      now.getDate().toString().padStart(2, '0') + '_' +
      now.getHours().toString().padStart(2, '0') + 
      now.getMinutes().toString().padStart(2, '0') + 
      now.getSeconds().toString().padStart(2, '0');
    
    this.carfaxInboundFileName = "Carfax_I_" + timestamp + ".csv";
    this.carfaxInboundcsvpath = path.join('./csvfiles/CarfaxInbound', this.carfaxInboundFileName);
    
    console.log(`Generated Carfax Inbound filename: ${this.carfaxInboundFileName}`);
  }
  
  /**
   * Create Carfax Inbound CSV file with header row
   */
  private static generateCarfaxcsvInboundFile(): void {
    // Ensure directory exists
    const dir = path.dirname(this.carfaxInboundcsvpath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Delete existing file if present
    if (fs.existsSync(this.carfaxInboundcsvpath)) {
      fs.unlinkSync(this.carfaxInboundcsvpath);
    }
    
    // Create file with header row
    const headerRow = '"VIN","RefNum","STATUS","VehicleYear","VehicleMake","VehicleModel","VehicleTrim","VehicleDrivetrain","VehicleEngine","VehicleTransmission","VehicleBodyStyle","CurrentRegistrationJurisdiction","LatestRegistrationDate","CurrentOwnershipType","LatestOwnerRegistrationDate","LatestOwnerRegistrationCity","LatestOwnerRegistrationJurisdiction","LatestOwnerRegistrationCountry","LatestOdometerKm","HasPotentialOdometerProblem","PotentialVinClone","LatestOdometerReadingDate","LatestOdometerReadingCity","LatestOdometerReadingProvince","LatestOdometerReadingCountry","IsExportedVehicle","LatestExportDate","IsCanadianRegistered","LatestCanadianRegisteredDate","LatestCanadianRegisteredProvince","IsUsRegistered","LatestUsRegistrationDate","LatestUsRegistrationCity","LatestUsRegistrationState","HasInterprovincialHistory","HasUsaHistory","LatestDamageDate","HasPoliceReportedAccident","IsSalvage","FirstSalvageDate","HasFireOrFloodDamage","LatestFireDamageDate","LatestFloodDamageDate","HasFrameDamage","FirstFrameDamageDate","LatestFrameDamageDate","DamageOverThresholdSingle","DamageOverThresholdSingleDate","IsStolen","FirstStolenVehicleDate","LatestStolenDate"\n';
    
    fs.writeFileSync(this.carfaxInboundcsvpath, headerRow);
    console.log(`✓ Created Carfax Inbound file: ${this.carfaxInboundFileName}`);
  }
  
  /**
   * Add all row details to Carfax Inbound file based on scenario
   * @param scenario Test scenario name
   */
  private static addAllrowdetailstoCarfaxInboundfile(scenario: string): void {
    // Get latest Carfax Outbound file
    const outboundFiles = fs.readdirSync(this.carfaxOutboundcsvpath)
      .filter(f => f.endsWith('.csv'))
      .map(f => ({ name: f, time: fs.statSync(path.join(this.carfaxOutboundcsvpath, f)).mtime.getTime() }))
      .sort((a, b) => b.time - a.time);
    
    if (outboundFiles.length === 0) {
      throw new Error('No Carfax Outbound file found to process');
    }
    
    this.carfaxOutboundFileName = outboundFiles[0].name;
    const latestOutboundFile = path.join(this.carfaxOutboundcsvpath, this.carfaxOutboundFileName);
    
    // Read outbound file
    const outboundContent = fs.readFileSync(latestOutboundFile, 'utf-8');
    const lines = outboundContent.split('\n').filter(line => line.trim() !== '');
    
    // Process each line (skip header)
    const now = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000); // 2 days ago
    const carfaxDt = (now.getMonth() + 1).toString().padStart(2, '0') + '/' + 
      now.getDate().toString().padStart(2, '0') + '/' + 
      now.getFullYear();
    
    for (let i = 1; i < lines.length; i++) {
      const fields = this.parseCSVLine(lines[i]);
      if (fields.length < 2) continue;
      
      const vin = fields[0].replace(/"/g, '');
      const ref = fields[1].replace(/"/g, '');
      
      // Build Carfax Inbound row based on scenario
      let appendText = '';
      
      // Default scenario (can be expanded based on C# switch cases)
      appendText = `"${vin}","${ref}","","2000","Oldsmobile","Alero","","","","","","SK","${carfaxDt}","","","","","","5123","","","${carfaxDt}","Yorkton","AB","CAN","True","${carfaxDt}","True","${carfaxDt}","SK","False","01/23/2024","Detroit","MI","False","FALSE","","FALSE","False","","False","","","TRUE","${carfaxDt}","","True","","False","",""\n`;
      
      // Append to Carfax Inbound file
      fs.appendFileSync(this.carfaxInboundcsvpath, appendText);
    }
    
    // Verify file has rows
    const rowCount = fs.readFileSync(this.carfaxInboundcsvpath, 'utf-8').split('\n').filter(l => l.trim() !== '').length;
    if (rowCount < 2) {
      throw new Error('Carfax Inbound file has no data rows');
    }
    
    console.log(`✓ Added ${rowCount - 1} rows to Carfax Inbound file`);
  }
  
  /**
   * Generic SFTP upload method
   */
  private static async uploadInboundFileToSFTP(
    localFilePath: string,
    fileName: string,
    remotePath: string,
    fileType: string
  ): Promise<void> {
    const sftp = new Client();
    
    try {
      await sftp.connect({
        host: process.env.SFTP_HOST || 'uatcmsnonpci.trader.ca',
        port: 22,
        username: process.env.SFTP_USERNAME || 'cmslms_locator_uat',
        password: process.env.SFTP_PASSWORD || 'G8v!zKp3@Xq7#Tm9'
      });
      
      console.log('✓ Successfully connected to SFTP location');
      
      // Ensure directory exists
      if (!await sftp.exists(remotePath)) {
        await sftp.mkdir(remotePath, true);
      } else {
        // Delete all existing files in the directory
        const files = await sftp.list(remotePath);
        for (const file of files) {
          if (file.type !== 'd') { // Skip directories
            await sftp.delete(remotePath + file.name);
          }
        }
      }
      
      // Upload file
      const remoteFilePath = remotePath + fileName;
      await sftp.put(localFilePath, remoteFilePath);
      
      // Verify upload
      if (await sftp.exists(remoteFilePath)) {
        console.log(`✓ ${fileType} Inbound file uploaded to SFTP: ${fileName}`);
      } else {
        throw new Error(`${fileType} Inbound file upload verification failed`);
      }
      
    } catch (error) {
      console.error(`✗ ${fileType} SFTP upload failed:`, error);
      throw error;
    } finally {
      await sftp.end();
    }
  }
  
  /**
   * Upload Carfax Inbound file to SFTP server
   */
  private static async uploadCarfaxInboundfile(): Promise<void> {
    const remotePath = process.env.SFTP_CARFAX_IN_PATH || '/Carfax/in/';
    await this.uploadInboundFileToSFTP(
      this.carfaxInboundcsvpath,
      this.carfaxInboundFileName,
      remotePath,
      'Carfax'
    );
  }
  
  /**
   * Upload CleanList Inbound file to SFTP server
   */
  private static async uploadCleanlistInboundfile(): Promise<void> {
    const remotePath = process.env.SFTP_CLEANLIST_IN_PATH || '/Cleanlist/in/';
    await this.uploadInboundFileToSFTP(
      this.cleanlistInboundcsvpath,
      this.cleanlistInboundFileName,
      remotePath,
      'CleanList'
    );
  }
  
  /**
   * Upload Locator Inbound file to SFTP server
   */
  private static async uploadLocatorInboundfile(): Promise<void> {
    const remotePath = process.env.SFTP_LOCATOR_IN_PATH || '/Locator/in/';
    await this.uploadInboundFileToSFTP(
      this.locatorInboundcsvpath,
      this.locatorInboundFileName,
      remotePath,
      'Locator'
    );
  }
  
  
  
  /**
   * Parse CSV line handling quoted fields
   */
  private static parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
        current += char;
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    
    if (current) {
      result.push(current);
    }
    
    return result;
  }
}

