const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=[],sent=[];let sheetExists=false,quota=100,failSend=false;
const sheet={appendRow(row){data.push(row.slice());},setFrozenRows(){},getLastRow(){return data.length;},getRange(y,x,n=1,m=1){return {
 getValues:()=>data.slice(y-1,y-1+n).map(row=>row.slice(x-1,x-1+m)),
 setValues(values){values.forEach((row,i)=>row.forEach((v,j)=>{data[y-1+i][x-1+j]=v;}));},
 setValue(v){data[y-1][x-1]=v;}
};}};
const key='long-admin-test-password',inv='family-test-invite';
const c={SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheetExists?sheet:null,insertSheet(){sheetExists=true;return sheet;}}),flush(){}},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>({SHEET_ID:'test',INVITE_CODE:inv,ADMIN_PASSWORD:key})[k]})},MailApp:{getRemainingDailyQuota:()=>quota,sendEmail:m=>{if(failSend)throw Error('Mock transport');sent.push(m);}},Map,Math};
let active = 'owner@example.com';
c.Session = {getActiveUser:()=>({getEmail:()=>active})};
c.DriveApp = {getFileById:()=>({getOwner:()=>({getEmail:()=> 'owner@example.com'})})};
vm.createContext(c);vm.runInContext(fs.readFileSync('Code.gs','utf8'),c);
for (active of ['', 'guest@example.com']) {
  for (const method of ['adminList','draw','approve','sendResults']) {
    assert.throws(()=>c[method](key),/propietario/);
  }
}
active='owner@example.com';
assert.throws(()=>c.openInvitation('invalid'));
assert.equal(c.openInvitation(inv),'');
const ideas=i=>[{description:'Idea exclusiva '+i+' A',link:'https://example.com/idea-'+i},{description:'Idea exclusiva '+i+' B'},{description:'Idea exclusiva '+i+' C'}];
assert.throws(()=>c.register('Persona 0','p0@example.com',inv,[]),/tres ideas/);
assert.throws(()=>c.register('Persona 0','p0@example.com',inv,[{description:'Una idea',link:'javascript:alert(1)'},...ideas(0).slice(1)]),/HTTPS/);
assert.equal(c.familyPhoto('wrong'),'');
assert.throws(()=>c.register('Persona 0','p0@example.com','fake'));
assert.throws(()=>c.adminList('fake'));
for(let i=0;i<31;i++) c.register('Persona '+i,'p'+i+'@example.com',inv,ideas(i));
assert.throws(()=>c.register('Persona duplicada','P0@example.com',inv,ideas(0)));
assert.throws(()=>c.draw(key),/al menos/);
for(let i=0;i<30;i++) c.approve(key,'p'+i+'@example.com',true);
const state=c.draw(key);assert.equal(state.approved,30);assert.equal(state.drawn,true);assert(!JSON.stringify(state).includes('Recibe'));
const selected=data.slice(1,31);
assert.equal(new Set(selected.map(row=>row[3])).size,30);
assert(selected.every(row=>row[1]!==row[3]&&selected.find(x=>x[1]===row[3])[3]!==row[1]));
assert.equal(data[31][3],'');
assert.throws(()=>c.draw(key));assert.throws(()=>c.approve(key,'p30@example.com',true));assert.throws(()=>c.register('Persona 32','p32@example.com',inv,ideas(32)));
assert.equal(sent.length,0);assert.throws(()=>c.sendResults('invalid'));assert.equal(sent.length,0);
quota=5;assert.equal(c.sendResults(key).sent,5);assert.equal(sent.length,5);
failSend=true;assert.equal(c.sendResults(key).people.filter(p=>p.mail==='Revisar envío').length,1);
failSend=false;quota=100;assert.equal(c.sendResults(key).sent,29);assert.equal(c.sendResults(key).sent,29);
assert.equal(new Set(sent.map(m=>m.to)).size,29);
for(const m of sent){const target=selected.find(x=>x[1]===selected.find(x=>x[1]===m.to)[3]);assert(m.body.includes('regalo a '+target[0]+'.')); const k=target[1].match(/p(\d+)/)[1];assert(m.body.includes('Idea exclusiva '+k+' A'));assert(m.body.includes('https://example.com/idea-'+k));assert(!m.body.includes(target[1]));assert.equal((m.body.match(/Idea exclusiva/g)||[]).length,3);}
const adminScript=fs.readFileSync('Admin.html','utf8').match(/<script>([\s\S]*)<\/script>/)[1];
new vm.Script(adminScript);
const script=fs.readFileSync('Index.html','utf8').match(/<script>([\s\S]*)<\/script>/)[1];new vm.Script(script);
console.log('OK: controles de acceso, inscripciones y duplicados, 30 asignaciones únicas, cierre, envío simulado, cuota y reanudación sin repetir.');
