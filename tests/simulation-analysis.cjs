// Population analysis of the real game engine. No network, no browser saves.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {runCore}=require('./regression.cjs');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const opts={worlds:'250',difficulty:'1',steps:'2000',horizon:'10000000000',seed:'sc-analysis-v1',settings:'public'};
for(const arg of process.argv.slice(2)){
 if(arg==='--help'){console.log('node tests/simulation-analysis.cjs --worlds=250 --difficulty=0..3 --steps=2000 --horizon=10000000000 --seed=sc-analysis-v1 --settings=public|defaults');process.exit(0)}
 const m=arg.match(/^--([a-z]+)=(.+)$/);
 if(!m||!Object.hasOwn(opts,m[1]))throw Error('Invalid argument: '+arg);
 opts[m[1]]=m[2];
}
const int=(k,min,max)=>{const n=Number(opts[k]);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(k+' must be '+min+'..'+max);return n};
const config={worlds:int('worlds',1,10000),diff:int('difficulty',0,3),limit:int('steps',1,20000),horizon:int('horizon',1,100000000000),seedPrefix:opts.seed};
if(!/^[a-zA-Z0-9_.-]{1,80}$/.test(config.seedPrefix))throw Error('Invalid seed prefix');
if(!['public','defaults'].includes(opts.settings))throw Error('Invalid settings profile');
const html=read('index.html'),editor=read('probability-editor.html'),bytes=Buffer.from(html,'utf8');
const sha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const catalog=JSON.parse(editor.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1]);
if(catalog.sourceSha!==sha)throw Error('Editor source SHA differs');
const profile=opts.settings==='public'?JSON.parse(read('public-settings.json')):null;
if(profile&&(profile.format!=='sc-public-settings-v1'||!profile.data||!Number.isSafeInteger(profile.revision)))throw Error('Invalid public profile');
const report=runCore(html,editor,{analysis:config,settings:profile?.data||null});
const data=report.scenarios[0]?.analysis;
if(!data)throw Error('Analysis did not return a report');
console.log(JSON.stringify({format:'sc-population-analysis-v1',gameVersion:catalog.version,gameSourceSha:sha,settings:opts.settings,publicRevision:profile?.revision??null,theme:'색상',choicePolicy:'ok > balanced > first listed',config,...data},null,2));
if(data.failed)process.exitCode=1;
