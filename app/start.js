import { start } from '../fwl/app.js';
start();
// Lets the app open in a gym with no signal.
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
