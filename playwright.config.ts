import {defineConfig} from '@playwright/test'
import {join} from 'node:path'
export default defineConfig({
 testDir:'./tests',outputDir:process.env.PI_SCRATCH_DIR?join(process.env.PI_SCRATCH_DIR,'mechanism-playwright'):'./test-results',timeout:45000,expect:{timeout:10000},fullyParallel:false,workers:1,
 reporter:[['list'],['html',{open:'never',outputFolder:'reports/browser'}]],
 use:{baseURL:'http://127.0.0.1:4173',viewport:{width:1440,height:1000},trace:'retain-on-failure',screenshot:'only-on-failure',channel:'msedge'},
 webServer:{command:'npm start',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI,timeout:30000}
})
