const fs=require('fs'),path=require('path');
const edition=process.env.KAY_TV==='1'?'TV':process.env.KAY_TABLET==='1'?'Tablet':'Phone',appTitle='KAY LIVE SPORT '+edition;
const source=path.join(__dirname,'../ui'),out=path.join(__dirname,'www');fs.mkdirSync(out,{recursive:true});
for(const name of fs.readdirSync(source))if(/\.(js|json|txt|css)$/.test(name))fs.copyFileSync(path.join(source,name),path.join(out,name));
fs.copyFileSync(path.join(__dirname,'assets/logo.svg'),path.join(out,'logo.svg'));
fs.copyFileSync(path.join(__dirname,'../assets/goal-notification.wav'),path.join(out,'goal-notification.wav'));
for(const name of ['mobile.css','mobile-bridge.js','mobile.js','phone.css','phone.js','phone-data.js','phone-notifications.js','phone-theme.js','tv.css','tv.js','tv-startup.js','tv-lazy.js','tv-simple.js','tv-simple.css','compat.js','compat.css'])fs.copyFileSync(path.join(__dirname,name),path.join(out,name));
fs.cpSync(path.join(__dirname,'assets/tv-channels'),path.join(out,'tv-channels'),{recursive:true});
let html=fs.readFileSync(path.join(source,'index.html'),'utf8').replaceAll('PC local time','Device local time').replaceAll('PC time','Device time').replace('This will clear all saved preferences, stop playback, and restore the default window size and position.','This will clear all saved preferences and stop playback.').replace('<script>/* HLS_BUNDLE */</script>','<script src="/hls.min.js"></script>');
html=html.replace('<title>KAY LIVE SPORT</title>','<title>'+appTitle+'</title>').replace('<h1>KAY LIVE <span>SPORT</span></h1>','<h1>KAY LIVE <span>SPORT</span> <small class="edition-label">'+edition+'</small></h1>');
// Keep the launcher and Android activity label consistent with the selected build.
fs.writeFileSync(path.join(__dirname,'src-tauri/gen/android/app/src/main/res/values/strings.xml'),'<resources>\n    <string name="app_name">'+appTitle+'</string>\n    <string name="main_activity_title">'+appTitle+'</string>\n</resources>\n');
html=html.replace('<head>','<head><script src="/compat.js"></script>');
html=html.replaceAll('window.ipc.postMessage','window.kayMobileIpc.postMessage');
html=html.replace('</head>','<link rel="stylesheet" href="/mobile.css"><script src="/mobile-bridge.js"></script></head>').replace('</body>','<nav id="mobile-tabs" aria-label="Navigation"><button id="mobile-matches" type="button" aria-label="Matches" title="Matches" class="active" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10L12 3 21 10V20H15V14H9V20H3Z"/></svg><span>Matches</span></button><button id="mobile-search" type="button" aria-label="Search" title="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 21L16.5 16.5 M19 10.5A8.5 8.5 0 1 1 2 10.5A8.5 8.5 0 1 1 19 10.5"/></svg><span>Search</span></button><button id="mobile-live" type="button" aria-label="Live" title="Live"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7L17 12 8 17Z M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12"/></svg><span>Live</span></button><button id="mobile-results" type="button" aria-label="Results" title="Results"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6V12L16 14 M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12"/></svg><span>Results</span></button><button id="mobile-watch" type="button" aria-label="Watch" title="Watch"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5H20V17H4Z M9 21H15 M12 17V21 M10 8L15 11 10 14Z"/></svg><span>Watch</span></button></nav><script src="/mobile.js"></script></body>');
if(process.env.KAY_TV!=='1')html=html.replace(/<button id="mobile-search"[\s\S]*?<\/button>/,'');
if(edition==='TV')html=html.replace('<head>','<head><script src="/tv-startup.js"></script><script src="/phone-theme.js"></script>').replace('</head>','<link rel="stylesheet" href="/phone.css"><link rel="stylesheet" href="/tv-simple.css"></head>').replace('</body>','<script src="/phone.js"></script><script src="/tv-simple.js"></script><script src="/tv-lazy.js"></script></body>');
const viewportUnits=text=>text.replaceAll('100dvh','var(--app-height,100vh)').replaceAll('100dvw','var(--app-width,100vw)');
html=viewportUnits(html).replace('</head>','<link rel="stylesheet" href="/compat.css"></head>');
if(edition==='Phone')html=html.replace('<head>','<head><script src="/phone-theme.js"></script>').replace('</head>','<link rel="stylesheet" href="/phone.css"></head>').replace('setMatchFilter(filter);if(filter!==\'results\')refresh();','filter=\'all\';setMatchFilter(filter);').replace('<script src="/lazy-loading.js"></script>','').replace('</body>','<script src="/phone.js"></script><script src="/phone-notifications.js"></script><script src="/phone-data.js"></script></body>');
for(const name of ['mobile.css','tv.css'])fs.writeFileSync(path.join(out,name),viewportUnits(fs.readFileSync(path.join(out,name),'utf8')));
if(edition==='Phone'){
 // Render the final Phone shell before any application scripts can execute.
 html=html.replace('<body>','<body class="phone-edition mobile-matches">');
 const tabs=html.match(/<nav id="mobile-tabs"[\s\S]*?<\/nav>/);
 if(!tabs)throw Error('Phone tabs were not generated');
 const phoneTabs=tabs[0].replace(/(<button id="mobile-live"[^>]*>)<svg[\s\S]*?<\/svg>/,'$1<strong class="nav-live-label" aria-hidden="true">● LIVE</strong>');
 html=html.replace(tabs[0],'').replace('<aside id="matches-sidebar">','<aside id="matches-sidebar">'+phoneTabs);
 // Keep the layout and saved theme ready even when WebView subresources are slow.
 html=html.replace('<script src="/phone-theme.js"></script>','<script>'+fs.readFileSync(path.join(out,'phone-theme.js'),'utf8')+'</script>');
 html=html.replace(/<link rel="stylesheet" href="\/([^"]+)">/g,(tag,name)=>{
  const file=path.join(out,name);
  return fs.existsSync(file)?'<style>'+fs.readFileSync(file,'utf8')+'</style>':tag;
 });
}
if(edition==='TV'){
 html=html.replace('<body>','<body class="phone-edition mobile-matches">');
 const tabs=html.match(/<nav id="mobile-tabs"[\s\S]*?<\/nav>/);
 if(!tabs)throw Error('TV header tabs were not generated');
 html=html.replace(tabs[0],'').replace('<button id="settings-menu-button"',tabs[0]+'<button id="settings-menu-button"');
 // Keep application startup independent of subresource loading on TV WebViews.
 html=html.replace(/<script src="\/([^"]+)"><\/script>/g,(tag,name)=>{
  if(['hls.min.js','mpegts.js'].includes(name))return tag;
  const file=path.join(out,name);
  return fs.existsSync(file)?'<script>'+fs.readFileSync(file,'utf8').replace(/<\/script/gi,'<\\/script')+'</script>':tag;
 });
 html=html.replace(/<link rel="stylesheet" href="\/([^"]+)">/g,(tag,name)=>{
  const file=path.join(out,name);
  return fs.existsSync(file)?'<style>'+fs.readFileSync(file,'utf8')+'</style>':tag;
 });
 html=html.replace('<head>','<head><script>'+fs.readFileSync(path.join(__dirname,'tv-boot.js'),'utf8')+'</script>');
}
if(edition==='TV'){
 const {transformSync}=require('esbuild');
 const compatible=code=>transformSync(code,{target:'chrome70',charset:'utf8',legalComments:'inline'}).code;
 // The active TV WebView can differ from the version shown by Android Settings.
 for(const name of fs.readdirSync(out))if(name.endsWith('.js')){
  const file=path.join(out,name);fs.writeFileSync(file,compatible(fs.readFileSync(file,'utf8')));
 }
 html=html.replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g,(_,attributes,code)=>'<script'+attributes+'>'+compatible(code).replace(/<\/script/gi,'<\\/script')+'</script>');
}
fs.writeFileSync(path.join(out,'index.html'),html);
