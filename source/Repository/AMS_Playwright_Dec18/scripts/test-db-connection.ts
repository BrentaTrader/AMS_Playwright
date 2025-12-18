/**
 * Test database connectivity
 * Run: npx tsx scripts/test-db-connection.ts
 */

import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const config: sql.config = {
  server: process.env.DB_LMS_SERVER || 'MRKREGDBVWQA12.DHLTD.CORP',
  database: process.env.DB_LMS_DATABASE || 'LMS_QA4',
  user: process.env.DB_LMS_USER || 'LMSQAUser',
  password: process.env.DB_LMS_PASSWORD || '',
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
  },
};

console.log('='.repeat(60));
console.log('Database Connection Test');
console.log('='.repeat(60));
console.log(`Server: ${config.server}`);
console.log(`Database: ${config.database}`);
console.log(`User: ${config.user}`);
console.log('='.repeat(60));

async function testConnection() {
  try {
    console.log('\nAttempting to connect...');
    const pool = await sql.connect(config);
    console.log('✓ Connected successfully!');

    // Test query
    console.log('\nTesting query execution...');
    const result = await pool.request().query('SELECT @@VERSION AS Version');
    console.log('✓ Query executed successfully!');
    console.log('\nSQL Server Version:');
    console.log(result.recordset[0].Version);

    // Check staging tables exist
    console.log('\nChecking staging tables...');
    const tables = await pool.request().query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME LIKE 'Staging%'
      ORDER BY TABLE_NAME
    `);
    
    console.log(`✓ Found ${tables.recordset.length} staging tables:`);
    tables.recordset.forEach((row: any) => {
      console.log(`  - ${row.TABLE_NAME}`);
    });

    await pool.close();
    console.log('\n' + '='.repeat(60));
    console.log('✅ Database connection test PASSED!');
    console.log('='.repeat(60));
  } catch (error) {
    console.error('\n' + '='.repeat(60));
    console.error('❌ Database connection test FAILED!');
    console.error('='.repeat(60));
    console.error('\nError details:');
    console.error(error);
    console.error('\nTroubleshooting:');
    console.error('1. Verify database credentials in .env file');
    console.error('2. Ensure network access to SQL Server');
    console.error('3. Check if SQL Server authentication is enabled');
    console.error('4. Verify user has permissions to access the database');
    process.exit(1);
  }
}

testConnection();
