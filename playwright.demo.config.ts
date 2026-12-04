import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests/demo-browser', workers:1, timeout:60000,
  use:{baseURL:'http://127.0.0.1:5175',channel:process.platform==='win32'?'msedge':undefined,headless:true,viewport:{width:390,height:844},reducedMotion:'reduce'},
  webServer:{command:'npm run preview -- --port 5175 --strictPort',url:'http://127.0.0.1:5175',reuseExistingServer:false,timeout:30000},
});
